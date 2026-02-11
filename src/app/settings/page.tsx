'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'

interface User {
    id: string
    email: string
    firstName: string
    lastName: string
    phone: string
    dateOfBirth: string
    street: string
    city: string
    state: string
    zipcode: string
    role: string
}

export default function SettingsPage() {
    const [user, setUser] = useState<User | null>(null)
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState('')
    const [success, setSuccess] = useState('')
    const [activeTab, setActiveTab] = useState('profile')
    const [isEditingProfile, setIsEditingProfile] = useState(false)

    // Profile form state
    const [profileForm, setProfileForm] = useState({
        firstName: '',
        lastName: '',
        phone: '',
        dateOfBirth: '',
        street: '',
        city: '',
        state: '',
        zipcode: ''
    })

    // Email change form state
    const [emailForm, setEmailForm] = useState({
        newEmail: '',
        confirmEmail: '',
        currentPassword: ''
    })

    // Password change form state
    const [passwordForm, setPasswordForm] = useState({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
    })

    const router = useRouter()

    useEffect(() => {
        const fetchUserProfile = async () => {
            const token = localStorage.getItem('token')

            if (!token) {
                router.push('/auth/login')
                return
            }

            try {
                const response = await fetch('/api/user/profile', {
                    method: 'GET',
                    headers: {
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'application/json',
                    },
                })

                if (response.ok) {
                    const data = await response.json()
                    const userData = data.user
                    setUser(userData)

                    // Initialize profile form with fresh database data
                    setProfileForm({
                        firstName: userData.firstName || '',
                        lastName: userData.lastName || '',
                        phone: userData.phone || '',
                        dateOfBirth: userData.dateOfBirth ? userData.dateOfBirth.split('T')[0] : '',
                        street: userData.street || '',
                        city: userData.city || '',
                        state: userData.state || '',
                        zipcode: userData.zipcode || ''
                    })
                } else {
                    // If API fails, redirect to login
                    router.push('/auth/login')
                    return
                }
            } catch (error) {
                console.error('Error fetching user profile:', error)
                router.push('/auth/login')
                return
            }

            setLoading(false)
        }

        fetchUserProfile()
    }, [router])

    const handleCancelEdit = () => {
        if (user) {
            setProfileForm({
                firstName: user.firstName || '',
                lastName: user.lastName || '',
                phone: user.phone || '',
                dateOfBirth: user.dateOfBirth ? user.dateOfBirth.split('T')[0] : '',
                street: user.street || '',
                city: user.city || '',
                state: user.state || '',
                zipcode: user.zipcode || ''
            })
        }
        setIsEditingProfile(false)
        setError('')
    }

    const handleProfileUpdate = async (e: React.FormEvent) => {
        e.preventDefault()
        setSaving(true)
        setError('')
        setSuccess('')

        const token = localStorage.getItem('token')
        try {
            const response = await fetch('/api/user/profile', {
                method: 'PATCH',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(profileForm),
            })

            if (response.ok) {
                const data = await response.json()
                setUser(data.user)
                localStorage.setItem('user', JSON.stringify(data.user))
                setSuccess('Profile updated successfully!')
                setIsEditingProfile(false)
                setTimeout(() => setSuccess(''), 3000)
            } else {
                const data = await response.json()
                setError(data.error || 'Failed to update profile')
            }
        } catch (err) {
            setError('An error occurred. Please try again.')
        } finally {
            setSaving(false)
        }
    }

    const handleEmailChange = async (e: React.FormEvent) => {
        e.preventDefault()
        setSaving(true)
        setError('')
        setSuccess('')

        if (emailForm.newEmail !== emailForm.confirmEmail) {
            setError('New email addresses do not match')
            setSaving(false)
            return
        }

        const token = localStorage.getItem('token')
        try {
            const response = await fetch('/api/user/email', {
                method: 'PATCH',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    newEmail: emailForm.newEmail,
                    currentPassword: emailForm.currentPassword
                }),
            })

            if (response.ok) {
                const data = await response.json()
                setUser(data.user)
                localStorage.setItem('user', JSON.stringify(data.user))
                setSuccess('Email updated successfully!')
                setEmailForm({ newEmail: '', confirmEmail: '', currentPassword: '' })
                setTimeout(() => setSuccess(''), 3000)
            } else {
                const data = await response.json()
                setError(data.error || 'Failed to update email')
            }
        } catch (err) {
            setError('An error occurred. Please try again.')
        } finally {
            setSaving(false)
        }
    }

    const handlePasswordChange = async (e: React.FormEvent) => {
        e.preventDefault()
        setSaving(true)
        setError('')
        setSuccess('')

        if (passwordForm.newPassword !== passwordForm.confirmPassword) {
            setError('New passwords do not match')
            setSaving(false)
            return
        }

        if (passwordForm.newPassword.length < 6) {
            setError('New password must be at least 6 characters long')
            setSaving(false)
            return
        }

        const token = localStorage.getItem('token')
        try {
            const response = await fetch('/api/user/password', {
                method: 'PATCH',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    currentPassword: passwordForm.currentPassword,
                    newPassword: passwordForm.newPassword
                }),
            })

            if (response.ok) {
                setSuccess('Password updated successfully!')
                setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' })
                setTimeout(() => setSuccess(''), 3000)
            } else {
                const data = await response.json()
                setError(data.error || 'Failed to update password')
            }
        } catch (err) {
            setError('An error occurred. Please try again.')
        } finally {
            setSaving(false)
        }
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
                        <div className="flex items-center">
                            <Link href="/dashboard" className="text-indigo-600 hover:text-indigo-500 mr-4">
                                ← Back to Dashboard
                            </Link>
                            <h1 className="text-xl font-semibold text-gray-900">Account Settings</h1>
                        </div>
                    </div>
                </div>
            </nav>

            <main className="max-w-4xl mx-auto py-6 sm:px-6 lg:px-8">
                <div className="px-4 py-6 sm:px-0">
                    {error && (
                        <div className="mb-4 bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-md">
                            {error}
                        </div>
                    )}

                    {success && (
                        <div className="mb-4 bg-green-50 border border-green-200 text-green-600 px-4 py-3 rounded-md">
                            {success}
                        </div>
                    )}

                    {/* Tab Navigation */}
                    <div className="mb-6">
                        <nav className="flex space-x-8">
                            <button
                                onClick={() => setActiveTab('profile')}
                                className={`py-2 px-1 border-b-2 font-medium text-sm ${activeTab === 'profile'
                                    ? 'border-indigo-500 text-indigo-600'
                                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                                    }`}
                            >
                                Profile Information
                            </button>
                            <button
                                onClick={() => setActiveTab('email')}
                                className={`py-2 px-1 border-b-2 font-medium text-sm ${activeTab === 'email'
                                    ? 'border-indigo-500 text-indigo-600'
                                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                                    }`}
                            >
                                Change Email
                            </button>
                            <button
                                onClick={() => setActiveTab('password')}
                                className={`py-2 px-1 border-b-2 font-medium text-sm ${activeTab === 'password'
                                    ? 'border-indigo-500 text-indigo-600'
                                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                                    }`}
                            >
                                Change Password
                            </button>
                        </nav>
                    </div>

                    {/* Profile Information Tab */}
                    {activeTab === 'profile' && (
                        <div className="bg-white shadow rounded-lg p-6">
                            <div className="flex justify-between items-center mb-4">
                                <h2 className="text-lg font-medium text-gray-900">Profile Information</h2>
                                {!isEditingProfile && (
                                    <button
                                        onClick={() => setIsEditingProfile(true)}
                                        className="bg-indigo-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-indigo-700"
                                    >
                                        Edit Profile
                                    </button>
                                )}
                            </div>

                            {!isEditingProfile ? (
                                // Display Mode
                                <div className="space-y-4">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">First Name</label>
                                            <p className="text-gray-900 bg-gray-50 px-3 py-2 rounded-md border">{user?.firstName || 'Not provided'}</p>
                                        </div>
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">Last Name</label>
                                            <p className="text-gray-900 bg-gray-50 px-3 py-2 rounded-md border">{user?.lastName || 'Not provided'}</p>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number</label>
                                            <p className="text-gray-900 bg-gray-50 px-3 py-2 rounded-md border">{user?.phone || 'Not provided'}</p>
                                        </div>
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">Date of Birth</label>
                                            <p className="text-gray-900 bg-gray-50 px-3 py-2 rounded-md border">
                                                {user?.dateOfBirth ? new Date(user.dateOfBirth).toLocaleDateString() : 'Not provided'}
                                            </p>
                                        </div>
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Street Address</label>
                                        <p className="text-gray-900 bg-gray-50 px-3 py-2 rounded-md border">{user?.street || 'Not provided'}</p>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">City</label>
                                            <p className="text-gray-900 bg-gray-50 px-3 py-2 rounded-md border">{user?.city || 'Not provided'}</p>
                                        </div>
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">State</label>
                                            <p className="text-gray-900 bg-gray-50 px-3 py-2 rounded-md border">{user?.state || 'Not provided'}</p>
                                        </div>
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">ZIP Code</label>
                                            <p className="text-gray-900 bg-gray-50 px-3 py-2 rounded-md border">{user?.zipcode || 'Not provided'}</p>
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                // Edit Mode
                                <form onSubmit={handleProfileUpdate} className="space-y-4">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div>
                                            <label htmlFor="firstName" className="block text-sm font-medium text-gray-700">
                                                First Name
                                            </label>
                                            <input
                                                type="text"
                                                id="firstName"
                                                value={profileForm.firstName}
                                                onChange={(e) => setProfileForm({ ...profileForm, firstName: e.target.value })}
                                                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 text-gray-900 bg-white"
                                            />
                                        </div>
                                        <div>
                                            <label htmlFor="lastName" className="block text-sm font-medium text-gray-700">
                                                Last Name
                                            </label>
                                            <input
                                                type="text"
                                                id="lastName"
                                                value={profileForm.lastName}
                                                onChange={(e) => setProfileForm({ ...profileForm, lastName: e.target.value })}
                                                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 text-gray-900 bg-white"
                                            />
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div>
                                            <label htmlFor="phone" className="block text-sm font-medium text-gray-700">
                                                Phone Number
                                            </label>
                                            <input
                                                type="tel"
                                                id="phone"
                                                value={profileForm.phone}
                                                onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                                                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 text-gray-900 bg-white"
                                            />
                                        </div>
                                        <div>
                                            <label htmlFor="dateOfBirth" className="block text-sm font-medium text-gray-700">
                                                Date of Birth
                                            </label>
                                            <input
                                                type="date"
                                                id="dateOfBirth"
                                                value={profileForm.dateOfBirth}
                                                onChange={(e) => setProfileForm({ ...profileForm, dateOfBirth: e.target.value })}
                                                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 text-gray-900 bg-white"
                                            />
                                        </div>
                                    </div>

                                    <div>
                                        <label htmlFor="street" className="block text-sm font-medium text-gray-700">
                                            Street Address
                                        </label>
                                        <input
                                            type="text"
                                            id="street"
                                            value={profileForm.street}
                                            onChange={(e) => setProfileForm({ ...profileForm, street: e.target.value })}
                                            className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 text-gray-900 bg-white"
                                        />
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                        <div>
                                            <label htmlFor="city" className="block text-sm font-medium text-gray-700">
                                                City
                                            </label>
                                            <input
                                                type="text"
                                                id="city"
                                                value={profileForm.city}
                                                onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })}
                                                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 text-gray-900 bg-white"
                                            />
                                        </div>
                                        <div>
                                            <label htmlFor="state" className="block text-sm font-medium text-gray-700">
                                                State
                                            </label>
                                            <input
                                                type="text"
                                                id="state"
                                                value={profileForm.state}
                                                onChange={(e) => setProfileForm({ ...profileForm, state: e.target.value })}
                                                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 text-gray-900 bg-white"
                                            />
                                        </div>
                                        <div>
                                            <label htmlFor="zipcode" className="block text-sm font-medium text-gray-700">
                                                ZIP Code
                                            </label>
                                            <input
                                                type="text"
                                                id="zipcode"
                                                value={profileForm.zipcode}
                                                onChange={(e) => setProfileForm({ ...profileForm, zipcode: e.target.value })}
                                                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 text-gray-900 bg-white"
                                            />
                                        </div>
                                    </div>

                                    <div className="flex justify-end space-x-3">
                                        <button
                                            type="button"
                                            onClick={handleCancelEdit}
                                            className="bg-gray-300 text-gray-700 px-4 py-2 rounded-md text-sm font-medium hover:bg-gray-400"
                                        >
                                            Cancel
                                        </button>
                                        <button
                                            type="submit"
                                            disabled={saving}
                                            className="bg-indigo-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed"
                                        >
                                            {saving ? 'Saving...' : 'Save Changes'}
                                        </button>
                                    </div>
                                </form>
                            )}
                        </div>
                    )}

                    {/* Change Email Tab */}
                    {activeTab === 'email' && (
                        <div className="bg-white shadow rounded-lg p-6">
                            <h2 className="text-lg font-medium text-gray-900 mb-4">Change Email Address</h2>
                            <p className="text-sm text-gray-600 mb-4">Current email: {user?.email}</p>
                            <form onSubmit={handleEmailChange} className="space-y-4">
                                <div>
                                    <label htmlFor="newEmail" className="block text-sm font-medium text-gray-700">
                                        New Email Address
                                    </label>
                                    <input
                                        type="email"
                                        id="newEmail"
                                        value={emailForm.newEmail}
                                        onChange={(e) => setEmailForm({ ...emailForm, newEmail: e.target.value })}
                                        className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 text-gray-900 bg-white"
                                        required
                                    />
                                </div>
                                <div>
                                    <label htmlFor="confirmEmail" className="block text-sm font-medium text-gray-700">
                                        Confirm New Email
                                    </label>
                                    <input
                                        type="email"
                                        id="confirmEmail"
                                        value={emailForm.confirmEmail}
                                        onChange={(e) => setEmailForm({ ...emailForm, confirmEmail: e.target.value })}
                                        className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 text-gray-900 bg-white"
                                        required
                                    />
                                </div>
                                <div>
                                    <label htmlFor="currentPasswordEmail" className="block text-sm font-medium text-gray-700">
                                        Current Password
                                    </label>
                                    <input
                                        type="password"
                                        id="currentPasswordEmail"
                                        value={emailForm.currentPassword}
                                        onChange={(e) => setEmailForm({ ...emailForm, currentPassword: e.target.value })}
                                        className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 text-gray-900 bg-white"
                                        required
                                    />
                                </div>
                                <div className="flex justify-end">
                                    <button
                                        type="submit"
                                        disabled={saving}
                                        className="bg-indigo-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        {saving ? 'Updating...' : 'Update Email'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    )}

                    {/* Change Password Tab */}
                    {activeTab === 'password' && (
                        <div className="bg-white shadow rounded-lg p-6">
                            <h2 className="text-lg font-medium text-gray-900 mb-4">Change Password</h2>
                            <form onSubmit={handlePasswordChange} className="space-y-4">
                                <div>
                                    <label htmlFor="currentPassword" className="block text-sm font-medium text-gray-700">
                                        Current Password
                                    </label>
                                    <input
                                        type="password"
                                        id="currentPassword"
                                        value={passwordForm.currentPassword}
                                        onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
                                        className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 text-gray-900 bg-white"
                                        required
                                    />
                                </div>
                                <div>
                                    <label htmlFor="newPassword" className="block text-sm font-medium text-gray-700">
                                        New Password
                                    </label>
                                    <input
                                        type="password"
                                        id="newPassword"
                                        value={passwordForm.newPassword}
                                        onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                                        className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 text-gray-900 bg-white"
                                        required
                                    />
                                </div>
                                <div>
                                    <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700">
                                        Confirm New Password
                                    </label>
                                    <input
                                        type="password"
                                        id="confirmPassword"
                                        value={passwordForm.confirmPassword}
                                        onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                                        className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 text-gray-900 bg-white"
                                        required
                                    />
                                </div>
                                <div className="flex justify-end">
                                    <button
                                        type="submit"
                                        disabled={saving}
                                        className="bg-indigo-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        {saving ? 'Updating...' : 'Update Password'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    )}
                </div>
            </main>
        </div>
    )
}
