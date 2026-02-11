'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'

interface Survey {
    id: string
    title: string
    description: string
    isActive: boolean
    rewardAmount: number
    createdAt: string
    hasResponded: boolean
}

interface User {
    id: string
    email: string
    name: string
    phone?: string
    dateOfBirth?: string
    address?: string
    role: string
    requiresAdditionalInfo?: boolean
}

export default function DashboardPage() {
    const [surveys, setSurveys] = useState<Survey[]>([])
    const [user, setUser] = useState<User | null>(null)
    const [loading, setLoading] = useState(true)
    const [showQRCode, setShowQRCode] = useState(false)
    const [balance, setBalance] = useState({ availableBalance: 0, totalEarned: 0, totalRedeemed: 0 })
    const [showRedeemModal, setShowRedeemModal] = useState(false)
    const [redeemForm, setRedeemForm] = useState({ amount: '', method: 'PayPal', details: '' })
    const [redeemLoading, setRedeemLoading] = useState(false)
    const [notifications, setNotifications] = useState<Array<{
        id: string
        type: 'welcome' | 'info' | 'survey' | 'reward' | 'warning'
        title: string
        message: string
        dismissible: boolean
        action?: { text: string; onClick: () => void }
    }>>([])
    const [previousBalance, setPreviousBalance] = useState(0)
    const [showNotificationsPanel, setShowNotificationsPanel] = useState(false)
    const [notificationsPanelRef, setNotificationsPanelRef] = useState<HTMLDivElement | null>(null)
    const router = useRouter()

    useEffect(() => {
        const token = localStorage.getItem('token')
        const userData = localStorage.getItem('user')

        if (!token || !userData) {
            router.push('/auth/login')
            return
        }

        const parsedUser = JSON.parse(userData)
        setUser(parsedUser)
        fetchSurveys(token)
        fetchBalance(token)

        // Check for welcome notification (new users)
        checkForNotifications(parsedUser)
        // Skip profile fetch for now due to API issues
    }, [router])

    // Click outside to close notifications panel
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (notificationsPanelRef && !notificationsPanelRef.contains(event.target as Node)) {
                setShowNotificationsPanel(false)
            }
        }

        if (showNotificationsPanel) {
            document.addEventListener('mousedown', handleClickOutside)
        }

        return () => {
            document.removeEventListener('mousedown', handleClickOutside)
        }
    }, [showNotificationsPanel, notificationsPanelRef])

    const checkForNotifications = (userData: User) => {
        const newNotifications = []

        // Welcome notification - show if user hasn't dismissed it before
        const welcomeDismissed = localStorage.getItem('welcomeNotificationDismissed')
        if (!welcomeDismissed) {
            newNotifications.push({
                id: 'welcome',
                type: 'welcome' as const,
                title: 'Welcome to Survey Platform!',
                message: 'Complete surveys to earn rewards and share your valuable feedback.',
                dismissible: true
            })
        }

        // Additional info needed notification
        if (userData.requiresAdditionalInfo) {
            newNotifications.push({
                id: 'additional-info',
                type: 'warning' as const,
                title: 'Profile Update Required',
                message: 'Please complete your profile to access more survey opportunities.',
                dismissible: false,
                action: {
                    text: 'Update Profile',
                    onClick: () => setShowQRCode(true)
                }
            })
        }

        // Add mock notifications for testing
        const mockNotifications = [
            {
                id: 'survey-complete',
                type: 'reward' as const,
                title: 'Survey Completed!',
                message: 'You earned $5.00 for completing the "Customer Satisfaction Survey".',
                dismissible: true
            },
            {
                id: 'new-survey-alert',
                type: 'survey' as const,
                title: 'New Survey Available',
                message: 'A new "Product Feedback Survey" is now available. Complete it to earn up to $3.50.',
                dismissible: true
            },
            {
                id: 'profile-reminder',
                type: 'info' as const,
                title: 'Profile Incomplete',
                message: 'Complete your profile to unlock premium surveys with higher rewards.',
                dismissible: true,
                action: {
                    text: 'Complete Profile',
                    onClick: () => router.push('/settings')
                }
            },
            {
                id: 'balance-milestone',
                type: 'reward' as const,
                title: 'Milestone Reached!',
                message: 'Congratulations! You\'ve earned over $50 in total rewards. Keep up the great work!',
                dismissible: true
            }
        ]

        setNotifications([...newNotifications, ...mockNotifications])
    }

    const dismissNotification = (id: string) => {
        setNotifications(prev => prev.filter(n => n.id !== id))

        // Remember if welcome notification was dismissed
        if (id === 'welcome') {
            localStorage.setItem('welcomeNotificationDismissed', 'true')
        }
    }

    const fetchBalance = async (token: string) => {
        try {
            const response = await fetch('/api/user/balance', {
                headers: {
                    'Authorization': `Bearer ${token}`,
                },
            })

            if (response.ok) {
                const data = await response.json()
                const newBalance = {
                    availableBalance: Number(data.availableBalance) || 0,
                    totalEarned: Number(data.totalEarned) || 0,
                    totalRedeemed: Number(data.totalRedeemed) || 0
                }

                // Check for balance changes to show reward notifications
                if (previousBalance > 0 && newBalance.availableBalance > previousBalance) {
                    const increase = newBalance.availableBalance - previousBalance
                    setNotifications(prev => [...prev, {
                        id: `reward-${Date.now()}`,
                        type: 'reward',
                        title: 'Rewards Updated!',
                        message: `You've earned $${increase.toFixed(2)} from completing surveys!`,
                        dismissible: true
                    }])
                }

                setPreviousBalance(newBalance.availableBalance)
                setBalance(newBalance)
            }
        } catch (error) {
            console.error('Error fetching balance:', error)
        }
    }

    const handleRedeem = async (e: React.FormEvent) => {
        e.preventDefault()
        setRedeemLoading(true)

        const token = localStorage.getItem('token')
        try {
            const response = await fetch('/api/user/redeem', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    amount: parseFloat(redeemForm.amount),
                    method: redeemForm.method,
                    details: redeemForm.details
                }),
            })

            if (response.ok) {
                const data = await response.json()
                alert('Redemption request submitted successfully!')
                setShowRedeemModal(false)
                setRedeemForm({ amount: '', method: 'PayPal', details: '' })
                // Refresh balance
                if (token) fetchBalance(token)
            } else {
                const data = await response.json()
                alert(data.error || 'Failed to submit redemption request')
            }
        } catch (error) {
            console.error('Error submitting redemption:', error)
            alert('An error occurred. Please try again.')
        } finally {
            setRedeemLoading(false)
        }
    }

    const fetchUserProfile = async (token: string) => {
        try {
            const response = await fetch('/api/user/profile', {
                headers: {
                    'Authorization': `Bearer ${token}`,
                },
            })

            if (response.ok) {
                const data = await response.json()
                setUser(data.user)
                // Update localStorage with fresh user data
                localStorage.setItem('user', JSON.stringify(data.user))
            }
        } catch (error) {
            console.error('Error fetching user profile:', error)
        }
    }

    const fetchSurveys = async (token: string) => {
        try {
            const response = await fetch('/api/surveys', {
                headers: {
                    'Authorization': `Bearer ${token}`,
                },
            })

            if (response.ok) {
                const data = await response.json()
                const newSurveys = data.surveys

                // Check for new surveys to show notification
                if (surveys.length > 0 && newSurveys.length > surveys.length) {
                    const newSurveyCount = newSurveys.length - surveys.length
                    setNotifications(prev => [...prev, {
                        id: `new-surveys-${Date.now()}`,
                        type: 'survey',
                        title: 'New Surveys Available!',
                        message: `${newSurveyCount} new survey${newSurveyCount > 1 ? 's' : ''} available for you to complete.`,
                        dismissible: true
                    }])
                }

                setSurveys(newSurveys)
            } else if (response.status === 401) {
                localStorage.removeItem('token')
                localStorage.removeItem('user')
                router.push('/auth/login')
            }
        } catch (error) {
            console.error('Error fetching surveys:', error)
        } finally {
            setLoading(false)
        }
    }

    const handleLogout = () => {
        localStorage.removeItem('token')
        localStorage.removeItem('user')
        router.push('/')
    }

    if (loading) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
                    <p className="mt-4 text-gray-600">Loading...</p>
                </div>
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-gray-50">
            <nav className="bg-white shadow-sm border-b">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex justify-between h-16">
                        <div className="flex items-center space-x-4">
                            <h1 className="text-xl font-semibold text-gray-900">Survey Dashboard</h1>
                            {user?.role === 'ADMIN' && (
                                <Link
                                    href="/admin"
                                    className="bg-indigo-600 text-white px-3 py-2 rounded-md text-sm font-medium hover:bg-indigo-700"
                                >
                                    Admin Panel
                                </Link>
                            )}
                        </div>
                        <div className="flex items-center space-x-4">
                            <span className="text-sm text-gray-700">Welcome, {user?.name || user?.email}</span>

                            {/* Notifications Bell */}
                            <div className="relative">
                                <button
                                    onClick={() => setShowNotificationsPanel(!showNotificationsPanel)}
                                    className="relative text-gray-500 hover:text-gray-700 p-2"
                                >
                                    <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                                    </svg>
                                    {notifications.length > 0 && (
                                        <span className="absolute -top-1 -right-1 h-5 w-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
                                            {notifications.length}
                                        </span>
                                    )}
                                </button>

                                {/* Notifications Dropdown Panel */}
                                {showNotificationsPanel && (
                                    <div
                                        ref={setNotificationsPanelRef}
                                        className="absolute right-0 mt-2 w-80 bg-white rounded-md shadow-lg ring-1 ring-black ring-opacity-5 z-50"
                                    >
                                        <div className="p-4">
                                            <div className="flex items-center justify-between mb-3">
                                                <h3 className="text-lg font-medium text-gray-900">Notifications</h3>
                                                <button
                                                    onClick={() => setShowNotificationsPanel(false)}
                                                    className="text-gray-400 hover:text-gray-600"
                                                >
                                                    <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                                                        <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                                                    </svg>
                                                </button>
                                            </div>

                                            {notifications.length === 0 ? (
                                                <div className="text-center py-6">
                                                    <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                                                    </svg>
                                                    <p className="mt-2 text-sm text-gray-500">No notifications</p>
                                                </div>
                                            ) : (
                                                <div className="space-y-3 max-h-80 overflow-y-auto scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-gray-100">
                                                    {notifications.map((notification) => (
                                                        <div
                                                            key={notification.id}
                                                            className={`p-3 rounded-lg ${notification.type === 'welcome' ? 'bg-blue-50 border border-blue-200' :
                                                                notification.type === 'info' ? 'bg-blue-50 border border-blue-200' :
                                                                    notification.type === 'survey' ? 'bg-green-50 border border-green-200' :
                                                                        notification.type === 'reward' ? 'bg-yellow-50 border border-yellow-200' :
                                                                            notification.type === 'warning' ? 'bg-red-50 border border-red-200' :
                                                                                'bg-gray-50 border border-gray-200'
                                                                }`}
                                                        >
                                                            <div className="flex items-start">
                                                                <div className="flex-shrink-0">
                                                                    {notification.type === 'welcome' && (
                                                                        <svg className="h-4 w-4 text-blue-400" viewBox="0 0 20 20" fill="currentColor">
                                                                            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                                                                        </svg>
                                                                    )}
                                                                    {notification.type === 'info' && (
                                                                        <svg className="h-4 w-4 text-blue-400" viewBox="0 0 20 20" fill="currentColor">
                                                                            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                                                                        </svg>
                                                                    )}
                                                                    {notification.type === 'survey' && (
                                                                        <svg className="h-4 w-4 text-green-400" viewBox="0 0 20 20" fill="currentColor">
                                                                            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                                                                        </svg>
                                                                    )}
                                                                    {notification.type === 'reward' && (
                                                                        <svg className="h-4 w-4 text-yellow-400" viewBox="0 0 20 20" fill="currentColor">
                                                                            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                                                                        </svg>
                                                                    )}
                                                                    {notification.type === 'warning' && (
                                                                        <svg className="h-4 w-4 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                                                                            <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                                                                        </svg>
                                                                    )}
                                                                </div>
                                                                <div className="ml-2 flex-1">
                                                                    <h4 className={`text-sm font-medium ${notification.type === 'welcome' ? 'text-blue-800' :
                                                                        notification.type === 'info' ? 'text-blue-800' :
                                                                            notification.type === 'survey' ? 'text-green-800' :
                                                                                notification.type === 'reward' ? 'text-yellow-800' :
                                                                                    notification.type === 'warning' ? 'text-red-800' :
                                                                                        'text-gray-800'
                                                                        }`}>
                                                                        {notification.title}
                                                                    </h4>
                                                                    <p className={`text-xs ${notification.type === 'welcome' ? 'text-blue-700' :
                                                                        notification.type === 'info' ? 'text-blue-700' :
                                                                            notification.type === 'survey' ? 'text-green-700' :
                                                                                notification.type === 'reward' ? 'text-yellow-700' :
                                                                                    notification.type === 'warning' ? 'text-red-700' :
                                                                                        'text-gray-700'
                                                                        }`}>
                                                                        {notification.message}
                                                                    </p>
                                                                    {notification.action && (
                                                                        <button
                                                                            onClick={() => {
                                                                                notification.action?.onClick()
                                                                                setShowNotificationsPanel(false)
                                                                            }}
                                                                            className={`mt-2 text-xs font-medium ${notification.type === 'welcome' ? 'text-blue-600 hover:text-blue-500' :
                                                                                notification.type === 'info' ? 'text-blue-600 hover:text-blue-500' :
                                                                                    notification.type === 'survey' ? 'text-green-600 hover:text-green-500' :
                                                                                        notification.type === 'reward' ? 'text-yellow-600 hover:text-yellow-500' :
                                                                                            notification.type === 'warning' ? 'text-red-600 hover:text-red-500' :
                                                                                                'text-gray-600 hover:text-gray-500'
                                                                                }`}
                                                                        >
                                                                            {notification.action.text} →
                                                                        </button>
                                                                    )}
                                                                </div>
                                                                {notification.dismissible && (
                                                                    <button
                                                                        onClick={() => dismissNotification(notification.id)}
                                                                        className={`ml-2 ${notification.type === 'welcome' ? 'text-blue-400 hover:text-blue-600' :
                                                                            notification.type === 'info' ? 'text-blue-400 hover:text-blue-600' :
                                                                                notification.type === 'survey' ? 'text-green-400 hover:text-green-600' :
                                                                                    notification.type === 'reward' ? 'text-yellow-400 hover:text-yellow-600' :
                                                                                        notification.type === 'warning' ? 'text-red-400 hover:text-red-600' :
                                                                                            'text-gray-400 hover:text-gray-600'
                                                                            }`}
                                                                    >
                                                                        <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                                                                            <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                                                                        </svg>
                                                                    </button>
                                                                )}
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>

                            <Link
                                href="/settings"
                                className="text-gray-500 hover:text-gray-700 text-sm font-medium"
                            >
                                Settings
                            </Link>
                            <button
                                onClick={handleLogout}
                                className="text-gray-500 hover:text-gray-700 text-sm font-medium"
                            >
                                Logout
                            </button>
                        </div>
                    </div>
                </div>
            </nav>

            <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
                <div className="px-4 py-6 sm:px-0">
                    {/* Additional Information Needed Section - Only show if admin has flagged this user */}
                    {user?.requiresAdditionalInfo && (
                        <div className="mb-8 bg-amber-50 border border-amber-200 rounded-lg p-6">
                            <div className="flex items-start">
                                <div className="flex-shrink-0">
                                    <svg className="h-5 w-5 text-amber-400" viewBox="0 0 20 20" fill="currentColor">
                                        <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                                    </svg>
                                </div>
                                <div className="ml-3 flex-1">
                                    <h3 className="text-sm font-medium text-amber-800">
                                        Additional Information Needed for Survey Qualification
                                    </h3>

                                    {!showQRCode ? (
                                        <div className="mt-4">
                                            <button
                                                onClick={() => setShowQRCode(true)}
                                                className="bg-amber-100 hover:bg-amber-200 text-amber-800 px-4 py-2 rounded-md text-sm font-medium transition-colors"
                                            >
                                                Update Profile Information
                                            </button>
                                        </div>
                                    ) : (
                                        <div className="mt-4">
                                            <p className="text-sm text-amber-700 mb-4">
                                                Please complete identity verification to access additional survey opportunities.
                                                Scan the QR code below with your mobile device to begin the verification process.
                                            </p>
                                            <div className="flex justify-center bg-white p-4 rounded-lg border-2 border-amber-200">
                                                <div className="w-32 h-32 bg-gray-200 flex items-center justify-center rounded-lg">
                                                    <svg className="w-24 h-24 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 16h4.01M12 8h4.01M8 12h.01M16 8h.01M8 16h.01m.01-3.01h.01m0 0V12m0 0V9m0 0h4.01M8 4h.01M16 4h.01M4 8h.01M4 12h.01M4 16h.01" />
                                                    </svg>
                                                </div>
                                            </div>
                                            <div className="mt-3 text-center">
                                                <button
                                                    onClick={() => setShowQRCode(false)}
                                                    className="text-amber-600 hover:text-amber-800 text-sm font-medium"
                                                >
                                                    Cancel
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Balance and Redeem Section */}
                    <div className="mb-8 bg-white shadow rounded-lg p-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <h3 className="text-lg font-medium text-gray-900">Your Rewards</h3>
                                <div className="mt-2 flex items-baseline space-x-4">
                                    <div className="text-3xl font-bold text-green-600">
                                        ${balance.availableBalance.toFixed(2)}
                                    </div>
                                    <div className="text-sm text-gray-500">
                                        Available Balance
                                    </div>
                                </div>
                                <div className="mt-2 flex space-x-6 text-sm text-gray-600">
                                    <div>Total Earned: ${balance.totalEarned.toFixed(2)}</div>
                                    <div>Total Redeemed: ${balance.totalRedeemed.toFixed(2)}</div>
                                </div>
                            </div>
                            <div>
                                <button
                                    onClick={() => setShowRedeemModal(true)}
                                    className="bg-green-600 text-white px-6 py-2 rounded-md text-sm font-medium hover:bg-green-700"
                                >
                                    Redeem
                                </button>
                            </div>
                        </div>
                    </div>

                    <div className="bg-white shadow rounded-lg p-6">
                        <div className="mb-6">
                            <h2 className="text-2xl font-bold text-gray-900">Available Surveys</h2>
                            <p className="mt-1 text-sm text-gray-600">
                                Complete surveys to share your feedback and opinions.
                            </p>
                        </div>

                        {surveys.length === 0 ? (
                            <div className="text-center py-12">
                                <div className="mx-auto h-12 w-12 text-gray-400">
                                    <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                    </svg>
                                </div>
                                <h3 className="mt-2 text-sm font-medium text-gray-900">No surveys available</h3>
                                <p className="mt-1 text-sm text-gray-500">
                                    Check back later for new surveys to complete.
                                </p>
                            </div>
                        ) : (
                            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                                {surveys.map((survey) => (
                                    <div
                                        key={survey.id}
                                        className="bg-gray-50 border border-gray-200 overflow-hidden rounded-lg hover:shadow-sm transition-shadow"
                                    >
                                        <div className="p-6">
                                            <div className="flex items-center justify-between">
                                                <h3 className="text-lg font-medium text-gray-900 truncate">
                                                    {survey.title}
                                                </h3>
                                                {survey.hasResponded && (
                                                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                                                        Completed
                                                    </span>
                                                )}
                                            </div>

                                            <p className="mt-2 text-sm text-gray-600 line-clamp-3">
                                                {survey.description || 'No description available'}
                                            </p>

                                            <div className="mt-4 flex items-center justify-between">
                                                <p className="text-xs text-gray-500">
                                                    Created: {new Date(survey.createdAt).toLocaleDateString()}
                                                </p>
                                                <div className={`flex items-center px-2 py-1 rounded-full ${Number(survey.rewardAmount) > 0
                                                        ? 'bg-green-100 text-green-800'
                                                        : 'bg-gray-100 text-gray-600'
                                                    }`}>
                                                    <svg className="h-3 w-3 mr-1" fill="currentColor" viewBox="0 0 20 20">
                                                        <path d="M8.433 7.418c.155-.103.346-.196.567-.267v1.698a2.305 2.305 0 01-.567-.267C8.07 8.34 8 8.114 8 8c0-.114.07-.34.433-.582zM11 12.849v-1.698c.22.071.412.164.567.267.364.243.433.468.433.582 0 .114-.07.34-.433.582a2.305 2.305 0 01-.567.267z" />
                                                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-13a1 1 0 10-2 0v.092a4.535 4.535 0 00-1.676.662C6.602 6.234 6 7.009 6 8c0 .99.602 1.765 1.324 2.246.48.32 1.054.545 1.676.662v1.941c-.391-.127-.68-.317-.843-.504a1 1 0 10-1.51 1.31c.562.649 1.413 1.076 2.353 1.253V15a1 1 0 102 0v-.092a4.535 4.535 0 001.676-.662C13.398 13.766 14 12.991 14 12c0-.99-.602-1.765-1.324-2.246A4.535 4.535 0 0011 9.092V7.151c.391.127.68.317.843.504a1 1 0 101.511-1.31c-.563-.649-1.413-1.076-2.354-1.253V5z" clipRule="evenodd" />
                                                    </svg>
                                                    <span className="text-xs font-medium">${Number(survey.rewardAmount).toFixed(2)}</span>
                                                </div>
                                            </div>

                                            <div className="mt-4">
                                                {survey.hasResponded ? (
                                                    <span className="inline-flex items-center px-3 py-2 border border-gray-300 shadow-sm text-sm leading-4 font-medium rounded-md text-gray-700 bg-gray-100 cursor-not-allowed">
                                                        Already Completed
                                                    </span>
                                                ) : (
                                                    <Link
                                                        href={`/surveys/${survey.id}`}
                                                        className="inline-flex items-center px-3 py-2 border border-transparent text-sm leading-4 font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                                                    >
                                                        Take Survey
                                                    </Link>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Redemption Modal */}
                    {showRedeemModal && (
                        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
                            <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
                                <div className="mt-3">
                                    <h3 className="text-lg font-medium text-gray-900 text-center">
                                        Redeem Money
                                    </h3>
                                    <div className="mt-2 px-7 py-3">
                                        <p className="text-sm text-gray-500 text-center mb-4">
                                            Available Balance: ${balance.availableBalance.toFixed(2)}
                                        </p>
                                        <form onSubmit={handleRedeem} className="space-y-4">
                                            <div>
                                                <label htmlFor="amount" className="block text-sm font-medium text-gray-700">
                                                    Amount to Redeem
                                                </label>
                                                <input
                                                    type="number"
                                                    id="amount"
                                                    step="0.01"
                                                    min="0.01"
                                                    max={balance.availableBalance}
                                                    value={redeemForm.amount}
                                                    onChange={(e) => setRedeemForm({ ...redeemForm, amount: e.target.value })}
                                                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                                                    required
                                                />
                                            </div>
                                            <div>
                                                <label htmlFor="method" className="block text-sm font-medium text-gray-700">
                                                    Redemption Method
                                                </label>
                                                <select
                                                    id="method"
                                                    value={redeemForm.method}
                                                    onChange={(e) => setRedeemForm({ ...redeemForm, method: e.target.value })}
                                                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                                                >
                                                    <option value="PayPal">PayPal</option>
                                                    <option value="Bank Transfer">Bank Transfer</option>
                                                    <option value="Gift Card">Gift Card</option>
                                                </select>
                                            </div>
                                            <div>
                                                <label htmlFor="details" className="block text-sm font-medium text-gray-700">
                                                    Payment Details
                                                </label>
                                                <input
                                                    type="text"
                                                    id="details"
                                                    placeholder="Email, account number, etc."
                                                    value={redeemForm.details}
                                                    onChange={(e) => setRedeemForm({ ...redeemForm, details: e.target.value })}
                                                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                                                    required
                                                />
                                            </div>
                                            <div className="flex space-x-3 pt-4">
                                                <button
                                                    type="button"
                                                    onClick={() => setShowRedeemModal(false)}
                                                    className="flex-1 bg-gray-300 text-gray-700 px-4 py-2 rounded-md text-sm font-medium hover:bg-gray-400"
                                                >
                                                    Cancel
                                                </button>
                                                <button
                                                    type="submit"
                                                    disabled={redeemLoading}
                                                    className="flex-1 bg-green-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-green-700 disabled:opacity-50"
                                                >
                                                    {redeemLoading ? 'Processing...' : 'Submit Request'}
                                                </button>
                                            </div>
                                        </form>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </main>
        </div>
    )
}
