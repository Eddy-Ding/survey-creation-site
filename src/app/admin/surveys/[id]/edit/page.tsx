'use client'

import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'

interface User {
    id: string
    firstName: string
    lastName: string
    email: string
}

interface Question {
    id?: string
    text: string
    type: 'TEXT' | 'MULTIPLE_CHOICE' | 'CHECKBOX' | 'RATING'
    options: string[]
    required: boolean
    order: number
}

export default function EditSurveyPage() {
    const [survey, setSurvey] = useState<any>(null)
    const [isPublic, setIsPublic] = useState(true)
    const [selectedUsers, setSelectedUsers] = useState<string[]>([])
    const [allUsers, setAllUsers] = useState<User[]>([])
    const [filteredUsers, setFilteredUsers] = useState<User[]>([])
    const [userSearchQuery, setUserSearchQuery] = useState('')
    const [rewardAmount, setRewardAmount] = useState('')
    const [title, setTitle] = useState('')
    const [description, setDescription] = useState('')
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState('')
    const [success, setSuccess] = useState('')
    const [showConfirmation, setShowConfirmation] = useState(false)
    const [showDeleteConfirmation, setShowDeleteConfirmation] = useState(false)
    const [showQuestionsModal, setShowQuestionsModal] = useState(false)
    const [questions, setQuestions] = useState<Question[]>([])
    const [changesSummary, setChangesSummary] = useState({ added: [] as User[], removed: [] as User[] })
    const [originalSelectedUsers, setOriginalSelectedUsers] = useState<string[]>([])
    const router = useRouter()
    const params = useParams()
    const surveyId = params.id as string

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

        fetchSurvey()
        fetchUsers()
    }, [router, surveyId])

    const fetchSurvey = async () => {
        const token = localStorage.getItem('token')
        try {
            const response = await fetch(`/api/admin/surveys/${surveyId}`, {
                headers: {
                    'Authorization': `Bearer ${token}`,
                },
            })

            if (response.ok) {
                const data = await response.json()
                setSurvey(data.survey)
                setIsPublic(data.survey.isPublic ?? true)
                const initialSelectedUsers = data.survey.allowedUsers?.map((u: any) => u.userId) || []
                setSelectedUsers(initialSelectedUsers)
                setOriginalSelectedUsers(initialSelectedUsers)
                setRewardAmount(Number(data.survey.rewardAmount || 0).toString())
                setTitle(data.survey.title || '')
                setDescription(data.survey.description || '')
                setQuestions(data.survey.questions || [])
            } else {
                setError('Failed to fetch survey details')
            }
        } catch (err) {
            setError('An error occurred while fetching survey')
        } finally {
            setLoading(false)
        }
    }

    const fetchUsers = async () => {
        const token = localStorage.getItem('token')
        try {
            const response = await fetch('/api/admin/users', {
                headers: {
                    'Authorization': `Bearer ${token}`,
                },
            })

            if (response.ok) {
                const data = await response.json()
                setAllUsers(data.users)
                setFilteredUsers(data.users)
            }
        } catch (err) {
            console.error('Failed to fetch users:', err)
        }
    }

    const handleUserToggle = (userId: string) => {
        setSelectedUsers(prev =>
            prev.includes(userId)
                ? prev.filter(id => id !== userId)
                : [...prev, userId]
        )
    }

    // Filter users based on search query
    useEffect(() => {
        if (userSearchQuery.trim() === '') {
            setFilteredUsers(allUsers)
        } else {
            const filtered = allUsers.filter(user =>
                `${user.firstName} ${user.lastName}`.toLowerCase().includes(userSearchQuery.toLowerCase()) ||
                user.email.toLowerCase().includes(userSearchQuery.toLowerCase())
            )
            setFilteredUsers(filtered)
        }
    }, [userSearchQuery, allUsers])

    const calculateChanges = () => {
        const addedUserIds = selectedUsers.filter(id => !originalSelectedUsers.includes(id))
        const removedUserIds = originalSelectedUsers.filter(id => !selectedUsers.includes(id))

        const addedUsers = allUsers.filter(user => addedUserIds.includes(user.id))
        const removedUsers = allUsers.filter(user => removedUserIds.includes(user.id))

        return { added: addedUsers, removed: removedUsers }
    }

    // Question management functions
    const addQuestion = () => {
        const newQuestion: Question = {
            text: '',
            type: 'TEXT',
            options: [],
            required: false,
            order: questions.length
        }
        setQuestions([...questions, newQuestion])
    }

    const updateQuestion = (index: number, field: keyof Question, value: any) => {
        const updatedQuestions = [...questions]
        updatedQuestions[index] = { ...updatedQuestions[index], [field]: value }
        setQuestions(updatedQuestions)
    }

    const removeQuestion = (index: number) => {
        setQuestions(questions.filter((_, i) => i !== index))
    }

    const addOption = (questionIndex: number) => {
        const updatedQuestions = [...questions]
        updatedQuestions[questionIndex].options.push('')
        setQuestions(updatedQuestions)
    }

    const updateOption = (questionIndex: number, optionIndex: number, value: string) => {
        const updatedQuestions = [...questions]
        updatedQuestions[questionIndex].options[optionIndex] = value
        setQuestions(updatedQuestions)
    }

    const removeOption = (questionIndex: number, optionIndex: number) => {
        const updatedQuestions = [...questions]
        updatedQuestions[questionIndex].options.splice(optionIndex, 1)
        setQuestions(updatedQuestions)
    }

    const handleSave = async () => {
        // Calculate changes and show confirmation dialog first
        const changes = calculateChanges()
        setChangesSummary(changes)
        setShowConfirmation(true)
    }

    const handleConfirmSave = async () => {
        setSaving(true)
        setError('')
        setSuccess('')

        const token = localStorage.getItem('token')
        try {
            // Save survey details (title, description, visibility, reward)
            const surveyResponse = await fetch(`/api/admin/surveys/${surveyId}/visibility`, {
                method: 'PATCH',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    isPublic,
                    selectedUsers: !isPublic ? selectedUsers : [],
                    rewardAmount: parseFloat(rewardAmount) || 0,
                    title: title.trim(),
                    description: description.trim(),
                }),
            })

            if (!surveyResponse.ok) {
                const data = await surveyResponse.json()
                setError(data.error || 'Failed to update survey details')
                setShowConfirmation(false)
                setSaving(false)
                return
            }

            // Save questions
            const questionsResponse = await fetch(`/api/admin/surveys/${surveyId}/questions`, {
                method: 'PATCH',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    questions: questions.map((q, index) => ({
                        text: q.text,
                        type: q.type,
                        options: q.options,
                        required: q.required,
                        order: index
                    }))
                }),
            })

            if (!questionsResponse.ok) {
                const data = await questionsResponse.json()
                setError(data.error || 'Failed to update survey questions')
                setShowConfirmation(false)
                setSaving(false)
                return
            }

            setOriginalSelectedUsers([...selectedUsers]) // Update original for future comparisons
            setShowConfirmation(false)
            router.push('/admin')
        } catch (err) {
            setError('An error occurred. Please try again.')
            setShowConfirmation(false)
        } finally {
            setSaving(false)
        }
    }

    if (loading) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
                    <p className="mt-4 text-gray-600">Loading survey...</p>
                </div>
            </div>
        )
    }

    if (!survey) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center">
                <div className="text-center">
                    <p className="text-red-600">Survey not found</p>
                    <Link href="/admin" className="text-indigo-600 hover:text-indigo-500 mt-2 inline-block">
                        Back to Admin Dashboard
                    </Link>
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
                            <Link href="/admin" className="text-indigo-600 hover:text-indigo-500 mr-4">
                                ← Back to Admin
                            </Link>
                            <h1 className="text-xl font-semibold text-gray-900">Edit Survey Visibility</h1>
                        </div>
                    </div>
                </div>
            </nav>

            <main className="max-w-4xl mx-auto py-6 sm:px-6 lg:px-8">
                <div className="px-4 py-6 sm:px-0">
                    <div className="bg-white shadow rounded-lg p-6">
                        <div className="mb-6">
                            <div className="flex items-center justify-between">
                                <h2 className="text-lg font-medium text-gray-900">Survey Details</h2>
                                <div className={`flex items-center px-3 py-1 rounded-full ${Number(survey.rewardAmount || 0) > 0
                                    ? 'bg-green-100 text-green-800'
                                    : 'bg-gray-100 text-gray-600'
                                    }`}>
                                    <svg className="h-4 w-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                                        <path d="M8.433 7.418c.155-.103.346-.196.567-.267v1.698a2.305 2.305 0 01-.567-.267C8.07 8.34 8 8.114 8 8c0-.114.07-.34.433-.582zM11 12.849v-1.698c.22.071.412.164.567.267.364.243.433.468.433.582 0 .114-.07.34-.433.582a2.305 2.305 0 01-.567.267z" />
                                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-13a1 1 0 10-2 0v.092a4.535 4.535 0 00-1.676.662C6.602 6.234 6 7.009 6 8c0 .99.602 1.765 1.324 2.246.48.32 1.054.545 1.676.662v1.941c-.391-.127-.68-.317-.843-.504a1 1 0 10-1.51 1.31c.562.649 1.413 1.076 2.353 1.253V15a1 1 0 102 0v-.092a4.535 4.535 0 001.676-.662C13.398 13.766 14 12.991 14 12c0-.99-.602-1.765-1.324-2.246A4.535 4.535 0 0011 9.092V7.151c.391.127.68.317.843.504a1 1 0 101.511-1.31c-.563-.649-1.413-1.076-2.354-1.253V5z" clipRule="evenodd" />
                                    </svg>
                                    <span className="text-sm font-medium">Reward: ${Number(survey.rewardAmount || 0).toFixed(2)}</span>
                                </div>
                            </div>
                            <p className="mt-1 text-sm text-gray-500">
                                Created: {new Date(survey.createdAt).toLocaleDateString()}
                            </p>
                        </div>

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

                        <div className="space-y-6">
                            <div>
                                <label htmlFor="title" className="block text-sm font-medium text-gray-700">
                                    Survey Title *
                                </label>
                                <input
                                    type="text"
                                    id="title"
                                    value={title}
                                    onChange={(e) => setTitle(e.target.value)}
                                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 text-gray-900 bg-white"
                                    placeholder="Enter survey title"
                                    required
                                />
                            </div>

                            <div>
                                <label htmlFor="description" className="block text-sm font-medium text-gray-700">
                                    Description
                                </label>
                                <textarea
                                    id="description"
                                    rows={3}
                                    value={description}
                                    onChange={(e) => setDescription(e.target.value)}
                                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 text-gray-900 bg-white"
                                    placeholder="Enter survey description"
                                />
                            </div>

                            <div>
                                <label htmlFor="rewardAmount" className="block text-sm font-medium text-gray-700">
                                    Reward Amount ($)
                                </label>
                                <input
                                    type="number"
                                    id="rewardAmount"
                                    step="0.01"
                                    min="0"
                                    value={rewardAmount}
                                    onChange={(e) => {
                                        const value = e.target.value
                                        // Prevent negative values
                                        if (value === '' || parseFloat(value) >= 0) {
                                            setRewardAmount(value)
                                        }
                                    }}
                                    onKeyDown={(e) => {
                                        // Prevent typing minus sign
                                        if (e.key === '-') {
                                            e.preventDefault()
                                        }
                                    }}
                                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 text-gray-900 bg-white"
                                    placeholder="0.00"
                                />
                                <p className="mt-1 text-sm text-gray-500">
                                    Amount users will earn for completing this survey
                                </p>
                            </div>

                            <div>
                                <div className="flex items-center justify-between mb-3">
                                    <label className="block text-sm font-medium text-gray-700">
                                        Survey Questions
                                    </label>
                                    <button
                                        type="button"
                                        onClick={() => setShowQuestionsModal(true)}
                                        className="inline-flex items-center px-3 py-2 border border-transparent text-sm leading-4 font-medium rounded-md text-indigo-700 bg-indigo-100 hover:bg-indigo-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                                    >
                                        <svg className="h-4 w-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                        </svg>
                                        Edit Questions ({questions.length})
                                    </button>
                                </div>
                                <div className="bg-gray-50 rounded-md p-4">
                                    {questions.length === 0 ? (
                                        <p className="text-sm text-gray-500 italic">No questions added yet. Click "Edit Questions" to add some.</p>
                                    ) : (
                                        <div className="space-y-2">
                                            {questions.slice(0, 3).map((question, index) => (
                                                <div key={index} className="text-sm text-gray-700">
                                                    <span className="font-medium">{index + 1}.</span> {question.text || 'Untitled Question'}
                                                    <span className="text-gray-500 ml-2">({question.type})</span>
                                                </div>
                                            ))}
                                            {questions.length > 3 && (
                                                <p className="text-sm text-gray-500">...and {questions.length - 3} more questions</p>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-3">
                                    Survey Visibility
                                </label>
                                <div className="space-y-3">
                                    <div className="flex items-center">
                                        <input
                                            id="public"
                                            name="visibility"
                                            type="radio"
                                            checked={isPublic}
                                            onChange={() => setIsPublic(true)}
                                            className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300"
                                        />
                                        <label htmlFor="public" className="ml-3 block text-sm font-medium text-gray-700">
                                            Public - All users can see this survey
                                        </label>
                                    </div>
                                    <div className="flex items-center">
                                        <input
                                            id="private"
                                            name="visibility"
                                            type="radio"
                                            checked={!isPublic}
                                            onChange={() => setIsPublic(false)}
                                            className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300"
                                        />
                                        <label htmlFor="private" className="ml-3 block text-sm font-medium text-gray-700">
                                            Private - Only selected users can see this survey
                                        </label>
                                    </div>
                                </div>
                            </div>

                            {!isPublic && (
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-3">
                                        Select Users (Private Survey)
                                    </label>

                                    {/* Search Input */}
                                    <div className="mb-3">
                                        <input
                                            type="text"
                                            placeholder="Search users by name or email..."
                                            value={userSearchQuery}
                                            onChange={(e) => setUserSearchQuery(e.target.value)}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 text-sm text-gray-900 bg-white placeholder-gray-500"
                                        />
                                    </div>

                                    <div className="border border-gray-300 rounded-md bg-white">
                                        {filteredUsers.length === 0 ? (
                                            <div className="p-4">
                                                <p className="text-sm text-gray-500 italic">
                                                    {userSearchQuery ? 'No users found matching your search' : 'No users found'}
                                                </p>
                                            </div>
                                        ) : (
                                            <div className="max-h-80 overflow-y-auto">
                                                <div className="space-y-0">
                                                    {filteredUsers.slice(0, 10).map((user, index) => (
                                                        <div
                                                            key={user.id}
                                                            className={`flex items-center p-3 hover:bg-gray-50 ${index !== filteredUsers.slice(0, 10).length - 1 ? 'border-b border-gray-200' : ''
                                                                }`}
                                                        >
                                                            <input
                                                                id={`user-${user.id}`}
                                                                type="checkbox"
                                                                checked={selectedUsers.includes(user.id)}
                                                                onChange={() => handleUserToggle(user.id)}
                                                                className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                                                            />
                                                            <label htmlFor={`user-${user.id}`} className="ml-3 block text-sm text-gray-700 cursor-pointer flex-1">
                                                                <div className="font-medium">{user.firstName} {user.lastName}</div>
                                                                <div className="text-gray-500 text-xs">{user.email}</div>
                                                            </label>
                                                        </div>
                                                    ))}
                                                </div>
                                                {filteredUsers.length > 10 && (
                                                    <div className="p-3 bg-gray-50 border-t border-gray-200 text-center">
                                                        <p className="text-sm text-gray-600">
                                                            Showing 10 of {filteredUsers.length} users. Use search to find specific users.
                                                        </p>
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </div>

                                    {!isPublic && selectedUsers.length === 0 && (
                                        <p className="mt-2 text-sm text-amber-600">
                                            ⚠️ No users selected. This survey will not be visible to anyone.
                                        </p>
                                    )}

                                    {selectedUsers.length > 0 && (
                                        <p className="mt-2 text-sm text-gray-600">
                                            {selectedUsers.length} user{selectedUsers.length !== 1 ? 's' : ''} selected
                                        </p>
                                    )}
                                </div>
                            )}

                            <div className="flex justify-end space-x-4">
                                <Link
                                    href="/admin"
                                    className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
                                >
                                    Cancel
                                </Link>
                                <button
                                    onClick={handleSave}
                                    disabled={saving}
                                    className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    {saving ? 'Saving...' : 'Save Changes'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </main>

            {/* Confirmation Modal */}
            {showConfirmation && (
                <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
                    <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
                        <div className="mt-3">
                            <div className="flex items-center justify-center w-12 h-12 mx-auto bg-green-100 rounded-full">
                                <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path>
                                </svg>
                            </div>
                            <h3 className="text-lg font-medium text-gray-900 text-center mt-4">
                                Confirm Changes
                            </h3>
                            <div className="mt-4 px-7 py-3">
                                {changesSummary.added.length > 0 && (
                                    <div className="mb-4">
                                        <h4 className="text-sm font-medium text-green-800 mb-2">
                                            Users to be Added ({changesSummary.added.length}):
                                        </h4>
                                        <div className="space-y-1">
                                            {changesSummary.added.map((user) => (
                                                <div key={user.id} className="text-sm text-gray-700 bg-green-50 px-2 py-1 rounded">
                                                    {user.firstName} {user.lastName} ({user.email})
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {changesSummary.removed.length > 0 && (
                                    <div className="mb-4">
                                        <h4 className="text-sm font-medium text-red-800 mb-2">
                                            Users to be Removed ({changesSummary.removed.length}):
                                        </h4>
                                        <div className="space-y-1">
                                            {changesSummary.removed.map((user) => (
                                                <div key={user.id} className="text-sm text-gray-700 bg-red-50 px-2 py-1 rounded">
                                                    {user.firstName} {user.lastName} ({user.email})
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {changesSummary.added.length === 0 && changesSummary.removed.length === 0 && (
                                    <p className="text-sm text-gray-600 text-center">
                                        No user access changes will be made.
                                    </p>
                                )}

                                <div className="flex justify-center space-x-3 mt-6">
                                    <button
                                        onClick={() => setShowConfirmation(false)}
                                        className="px-4 py-2 border border-gray-300 text-gray-700 text-sm font-medium rounded-md hover:bg-gray-50"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        onClick={handleConfirmSave}
                                        disabled={saving}
                                        className="px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-md hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        {saving ? 'Saving...' : 'Confirm'}
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Questions Modal */}
            {showQuestionsModal && (
                <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
                    <div className="relative top-10 mx-auto p-5 border w-full max-w-4xl shadow-lg rounded-md bg-white">
                        <div className="mt-3">
                            <div className="flex items-center justify-between mb-6">
                                <h3 className="text-lg font-medium text-gray-900">
                                    Edit Survey Questions
                                </h3>
                                <button
                                    onClick={() => setShowQuestionsModal(false)}
                                    className="text-gray-400 hover:text-gray-600"
                                >
                                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                                    </svg>
                                </button>
                            </div>

                            <div className="max-h-96 overflow-y-auto">
                                {questions.length === 0 ? (
                                    <div className="text-center py-8">
                                        <p className="text-gray-500 mb-4">No questions yet. Add your first question!</p>
                                        <button
                                            onClick={addQuestion}
                                            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700"
                                        >
                                            Add Question
                                        </button>
                                    </div>
                                ) : (
                                    <div className="space-y-6">
                                        {questions.map((question, index) => (
                                            <div key={index} className="border border-gray-200 rounded-lg p-4">
                                                <div className="flex items-center justify-between mb-4">
                                                    <h4 className="text-md font-medium text-gray-900">Question {index + 1}</h4>
                                                    <button
                                                        onClick={() => removeQuestion(index)}
                                                        className="text-red-600 hover:text-red-800"
                                                    >
                                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                        </svg>
                                                    </button>
                                                </div>

                                                <div className="space-y-4">
                                                    <div>
                                                        <label className="block text-sm font-medium text-gray-700 mb-1">
                                                            Question Text *
                                                        </label>
                                                        <input
                                                            type="text"
                                                            value={question.text}
                                                            onChange={(e) => updateQuestion(index, 'text', e.target.value)}
                                                            className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 text-gray-900 bg-white"
                                                            placeholder="Enter your question"
                                                        />
                                                    </div>

                                                    <div>
                                                        <label className="block text-sm font-medium text-gray-700 mb-1">
                                                            Question Type
                                                        </label>
                                                        <select
                                                            value={question.type}
                                                            onChange={(e) => updateQuestion(index, 'type', e.target.value)}
                                                            className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 text-gray-900 bg-white"
                                                        >
                                                            <option value="TEXT">Text</option>
                                                            <option value="MULTIPLE_CHOICE">Multiple Choice</option>
                                                            <option value="CHECKBOX">Checkbox</option>
                                                            <option value="RATING">Rating</option>
                                                        </select>
                                                    </div>

                                                    {(question.type === 'MULTIPLE_CHOICE' || question.type === 'CHECKBOX') && (
                                                        <div>
                                                            <div className="flex items-center justify-between mb-2">
                                                                <label className="block text-sm font-medium text-gray-700">
                                                                    Options
                                                                </label>
                                                                <button
                                                                    onClick={() => addOption(index)}
                                                                    className="text-indigo-600 hover:text-indigo-800 text-sm"
                                                                >
                                                                    + Add Option
                                                                </button>
                                                            </div>
                                                            <div className="space-y-2">
                                                                {question.options.map((option, optionIndex) => (
                                                                    <div key={optionIndex} className="flex items-center space-x-2">
                                                                        <input
                                                                            type="text"
                                                                            value={option}
                                                                            onChange={(e) => updateOption(index, optionIndex, e.target.value)}
                                                                            className="flex-1 px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 text-gray-900 bg-white"
                                                                            placeholder={`Option ${optionIndex + 1}`}
                                                                        />
                                                                        <button
                                                                            onClick={() => removeOption(index, optionIndex)}
                                                                            className="text-red-600 hover:text-red-800"
                                                                        >
                                                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                                                                            </svg>
                                                                        </button>
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        </div>
                                                    )}

                                                    <div className="flex items-center">
                                                        <input
                                                            type="checkbox"
                                                            id={`required-${index}`}
                                                            checked={question.required}
                                                            onChange={(e) => updateQuestion(index, 'required', e.target.checked)}
                                                            className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                                                        />
                                                        <label htmlFor={`required-${index}`} className="ml-2 block text-sm text-gray-700">
                                                            Required question
                                                        </label>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}

                                        <div className="text-center">
                                            <button
                                                onClick={addQuestion}
                                                className="inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
                                            >
                                                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                                                </svg>
                                                Add Another Question
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>

                            <div className="flex justify-end space-x-3 mt-6 pt-4 border-t border-gray-200">
                                <button
                                    onClick={() => setShowQuestionsModal(false)}
                                    className="px-4 py-2 border border-gray-300 text-gray-700 text-sm font-medium rounded-md hover:bg-gray-50"
                                >
                                    Close
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
