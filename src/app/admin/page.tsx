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
    _count: {
        responses: number
        questions: number
    }
}

interface User {
    id: string
    email: string
    name: string
    role: string
}

export default function AdminPage() {
    const [surveys, setSurveys] = useState<Survey[]>([])
    const [user, setUser] = useState<User | null>(null)
    const [loading, setLoading] = useState(true)
    const [showDeleteConfirmation, setShowDeleteConfirmation] = useState(false)
    const [surveyToDelete, setSurveyToDelete] = useState<Survey | null>(null)
    const router = useRouter()

    useEffect(() => {
        const token = localStorage.getItem('token')
        const userData = localStorage.getItem('user')

        if (!token || !userData) {
            router.push('/auth/login')
            return
        }

        const parsedUser = JSON.parse(userData)
        if (parsedUser.role !== 'ADMIN') {
            router.push('/dashboard')
            return
        }

        setUser(parsedUser)
        fetchSurveys(token)
    }, [router])

    const fetchSurveys = async (token: string) => {
        try {
            const response = await fetch('/api/admin/surveys', {
                headers: {
                    'Authorization': `Bearer ${token}`,
                },
            })

            if (response.ok) {
                const data = await response.json()
                setSurveys(data.surveys)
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

    const toggleSurveyStatus = async (surveyId: string, isActive: boolean) => {
        const token = localStorage.getItem('token')
        if (!token) return

        try {
            const response = await fetch(`/api/admin/surveys/${surveyId}`, {
                method: 'PATCH',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ isActive: !isActive }),
            })

            if (response.ok) {
                setSurveys(surveys.map(survey =>
                    survey.id === surveyId
                        ? { ...survey, isActive: !isActive }
                        : survey
                ))
            }
        } catch (error) {
            console.error('Error updating survey:', error)
        }
    }

    const handleDeleteClick = (survey: Survey) => {
        setSurveyToDelete(survey)
        setShowDeleteConfirmation(true)
    }

    const confirmDelete = async () => {
        if (!surveyToDelete) return

        const token = localStorage.getItem('token')
        if (!token) return

        try {
            const response = await fetch(`/api/admin/surveys/${surveyToDelete.id}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${token}`,
                },
            })

            if (response.ok) {
                setSurveys(surveys.filter(survey => survey.id !== surveyToDelete.id))
                setShowDeleteConfirmation(false)
                setSurveyToDelete(null)
            }
        } catch (error) {
            console.error('Error deleting survey:', error)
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
                        <div className="flex items-center">
                            <h1 className="text-xl font-semibold text-gray-900">Admin Dashboard</h1>
                        </div>
                        <div className="flex items-center space-x-4">
                            <span className="text-sm text-gray-700">Welcome, {user?.name || user?.email}</span>
                            <Link
                                href="/dashboard"
                                className="text-gray-500 hover:text-gray-700 text-sm font-medium"
                            >
                                User View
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
                    <div className="flex justify-between items-center mb-6">
                        <div>
                            <h2 className="text-2xl font-bold text-gray-900">Survey Management</h2>
                            <p className="mt-1 text-sm text-gray-600">
                                Create, edit, and manage surveys for your users.
                            </p>
                        </div>
                        <div className="flex space-x-3">
                            <Link
                                href="/admin/surveys/create"
                                className="bg-indigo-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-indigo-700"
                            >
                                Create Survey
                            </Link>
                            <Link
                                href="/admin/users"
                                className="bg-gray-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-gray-700"
                            >
                                Manage Users
                            </Link>
                        </div>
                    </div>

                    {surveys.length === 0 ? (
                        <div className="text-center py-12">
                            <div className="mx-auto h-12 w-12 text-gray-400">
                                <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                </svg>
                            </div>
                            <h3 className="mt-2 text-sm font-medium text-gray-900">No surveys created</h3>
                            <p className="mt-1 text-sm text-gray-500">
                                Get started by creating your first survey.
                            </p>
                            <div className="mt-6">
                                <Link
                                    href="/admin/surveys/create"
                                    className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700"
                                >
                                    Create Survey
                                </Link>
                            </div>
                        </div>
                    ) : (
                        <div className="bg-white shadow overflow-hidden sm:rounded-md">
                            <ul className="divide-y divide-gray-200">
                                {surveys.map((survey) => (
                                    <li key={survey.id}>
                                        <div className="px-4 py-4 sm:px-6">
                                            <div className="flex items-center justify-between">
                                                <div className="flex-1 min-w-0">
                                                    <div className="flex items-center space-x-3">
                                                        <h3 className="text-lg font-medium text-gray-900 truncate">
                                                            {survey.title}
                                                        </h3>
                                                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${survey.isActive
                                                            ? 'bg-green-100 text-green-800'
                                                            : 'bg-gray-100 text-gray-800'
                                                            }`}>
                                                            {survey.isActive ? 'Active' : 'Inactive'}
                                                        </span>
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

                                                    <p className="mt-1 text-sm text-gray-600">
                                                        {survey.description || 'No description'}
                                                    </p>

                                                    <div className="mt-2 flex items-center text-sm text-gray-500 space-x-4">
                                                        <span>{survey._count.questions} questions</span>
                                                        <span>{survey._count.responses} responses</span>
                                                        <span>Created: {new Date(survey.createdAt).toLocaleDateString()}</span>
                                                    </div>
                                                </div>

                                                <div className="flex items-center space-x-2">
                                                    <Link
                                                        href={`/admin/surveys/${survey.id}/edit`}
                                                        className="text-indigo-600 hover:text-indigo-900 text-sm font-medium"
                                                    >
                                                        Edit
                                                    </Link>

                                                    <Link
                                                        href={`/admin/surveys/${survey.id}/responses`}
                                                        className="text-indigo-600 hover:text-indigo-900 text-sm font-medium"
                                                    >
                                                        Responses
                                                    </Link>

                                                    <button
                                                        onClick={() => toggleSurveyStatus(survey.id, survey.isActive)}
                                                        className={`text-sm font-medium ${survey.isActive
                                                            ? 'text-red-600 hover:text-red-900'
                                                            : 'text-green-600 hover:text-green-900'
                                                            }`}
                                                    >
                                                        {survey.isActive ? 'Deactivate' : 'Activate'}
                                                    </button>

                                                    <button
                                                        onClick={() => handleDeleteClick(survey)}
                                                        className="text-red-600 hover:text-red-900 text-sm font-medium"
                                                    >
                                                        Delete
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}
                </div>
            </main>

            {/* Delete Confirmation Modal */}
            {showDeleteConfirmation && surveyToDelete && (
                <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
                    <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
                        <div className="mt-3">
                            <div className="flex items-center justify-center w-12 h-12 mx-auto bg-red-100 rounded-full">
                                <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z"></path>
                                </svg>
                            </div>
                            <h3 className="text-lg font-medium text-gray-900 text-center mt-4">
                                Delete Survey
                            </h3>
                            <div className="mt-4 px-7 py-3">
                                <p className="text-sm text-gray-600 text-center mb-4">
                                    Are you sure you want to delete "{surveyToDelete.title}"?
                                </p>
                                <p className="text-sm text-red-600 text-center font-medium">
                                    This action cannot be undone. All survey data, questions, and responses will be permanently deleted.
                                </p>

                                <div className="flex justify-center space-x-3 mt-6">
                                    <button
                                        onClick={() => {
                                            setShowDeleteConfirmation(false)
                                            setSurveyToDelete(null)
                                        }}
                                        className="px-4 py-2 border border-gray-300 text-gray-700 text-sm font-medium rounded-md hover:bg-gray-50"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        onClick={confirmDelete}
                                        className="px-4 py-2 bg-red-600 text-white text-sm font-medium rounded-md hover:bg-red-700"
                                    >
                                        Delete Survey
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
