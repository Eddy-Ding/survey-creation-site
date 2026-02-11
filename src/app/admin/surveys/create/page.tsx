'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'

interface Question {
    text: string
    type: 'TEXT' | 'MULTIPLE_CHOICE' | 'CHECKBOX' | 'RATING'
    options: string[]
    required: boolean
}

export default function CreateSurveyPage() {
    const [title, setTitle] = useState('')
    const [description, setDescription] = useState('')
    const [rewardAmount, setRewardAmount] = useState('')
    const [isPublic, setIsPublic] = useState(false) // Default to private
    const [questions, setQuestions] = useState<Question[]>([
        { text: '', type: 'TEXT', options: [], required: false }
    ])
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')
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
    }, [router])

    const addQuestion = () => {
        setQuestions([...questions, {
            text: '',
            type: 'TEXT',
            options: [],
            required: false
        }])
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

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)
        setError('')

        if (!title.trim()) {
            setError('Survey title is required')
            setLoading(false)
            return
        }

        if (questions.length === 0) {
            setError('At least one question is required')
            setLoading(false)
            return
        }

        for (let i = 0; i < questions.length; i++) {
            const question = questions[i]
            if (!question.text.trim()) {
                setError(`Question ${i + 1} text is required`)
                setLoading(false)
                return
            }

            if ((question.type === 'MULTIPLE_CHOICE' || question.type === 'CHECKBOX') && question.options.length < 2) {
                setError(`Question ${i + 1} must have at least 2 options`)
                setLoading(false)
                return
            }
        }

        const token = localStorage.getItem('token')
        if (!token) {
            router.push('/auth/login')
            return
        }

        try {
            const response = await fetch('/api/admin/surveys', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    title,
                    description,
                    rewardAmount: parseFloat(rewardAmount) || 0,
                    isPublic,
                    questions,
                }),
            })

            if (response.ok) {
                router.push('/admin')
            } else {
                const data = await response.json()
                setError(data.error || 'Failed to create survey')
            }
        } catch (err) {
            setError('An error occurred. Please try again.')
        } finally {
            setLoading(false)
        }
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
                            <h1 className="text-xl font-semibold text-gray-900">Create Survey</h1>
                        </div>
                    </div>
                </div>
            </nav>

            <main className="max-w-4xl mx-auto py-6 sm:px-6 lg:px-8">
                <div className="px-4 py-6 sm:px-0">
                    <form onSubmit={handleSubmit} className="space-y-8">
                        {error && (
                            <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-md">
                                {error}
                            </div>
                        )}

                        <div className="bg-white shadow rounded-lg p-6">
                            <h2 className="text-lg font-medium text-gray-900 mb-4">Survey Details</h2>

                            <div className="space-y-4">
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
                                    <label className="block text-sm font-medium text-gray-700 mb-3">
                                        Survey Visibility
                                    </label>
                                    <div className="space-y-3">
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
                                                Private - Only selected users can see this survey (Recommended)
                                            </label>
                                        </div>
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
                                    </div>
                                </div>

                            </div>
                        </div>

                        <div className="bg-white shadow rounded-lg p-6">
                            <div className="flex justify-between items-center mb-4">
                                <h2 className="text-lg font-medium text-gray-900">Questions</h2>
                                <button
                                    type="button"
                                    onClick={addQuestion}
                                    className="bg-indigo-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-indigo-700"
                                >
                                    Add Question
                                </button>
                            </div>

                            {questions.length === 0 ? (
                                <p className="text-gray-500 text-center py-8">
                                    No questions added yet. Click "Add Question" to get started.
                                </p>
                            ) : (
                                <div className="space-y-6">
                                    {questions.map((question, questionIndex) => (
                                        <div key={questionIndex} className="border border-gray-200 rounded-lg p-4">
                                            <div className="flex justify-between items-start mb-4">
                                                <h3 className="text-md font-medium text-gray-900">
                                                    Question {questionIndex + 1}
                                                </h3>
                                                <button
                                                    type="button"
                                                    onClick={() => removeQuestion(questionIndex)}
                                                    className="text-red-600 hover:text-red-800 text-sm"
                                                >
                                                    Remove
                                                </button>
                                            </div>

                                            <div className="space-y-4">
                                                <div>
                                                    <label className="block text-sm font-medium text-gray-700">
                                                        Question Text *
                                                    </label>
                                                    <input
                                                        type="text"
                                                        value={question.text}
                                                        onChange={(e) => updateQuestion(questionIndex, 'text', e.target.value)}
                                                        className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 text-gray-900 bg-white"
                                                        placeholder="Enter question text"
                                                    />
                                                </div>

                                                <div className="grid grid-cols-2 gap-4">
                                                    <div>
                                                        <label className="block text-sm font-medium text-gray-700">
                                                            Question Type
                                                        </label>
                                                        <select
                                                            value={question.type}
                                                            onChange={(e) => updateQuestion(questionIndex, 'type', e.target.value)}
                                                            className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 text-gray-900 bg-white"
                                                        >
                                                            <option value="TEXT">Text Input</option>
                                                            <option value="MULTIPLE_CHOICE">Multiple Choice</option>
                                                            <option value="CHECKBOX">Checkbox</option>
                                                            <option value="RATING">Rating (1-5)</option>
                                                        </select>
                                                    </div>

                                                    <div className="flex items-center">
                                                        <input
                                                            type="checkbox"
                                                            id={`required-${questionIndex}`}
                                                            checked={question.required}
                                                            onChange={(e) => updateQuestion(questionIndex, 'required', e.target.checked)}
                                                            className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                                                        />
                                                        <label htmlFor={`required-${questionIndex}`} className="ml-2 block text-sm text-gray-900">
                                                            Required
                                                        </label>
                                                    </div>
                                                </div>

                                                {(question.type === 'MULTIPLE_CHOICE' || question.type === 'CHECKBOX') && (
                                                    <div>
                                                        <div className="flex justify-between items-center mb-2">
                                                            <label className="block text-sm font-medium text-gray-700">
                                                                Options
                                                            </label>
                                                            <button
                                                                type="button"
                                                                onClick={() => addOption(questionIndex)}
                                                                className="text-indigo-600 hover:text-indigo-500 text-sm font-medium"
                                                            >
                                                                Add Option
                                                            </button>
                                                        </div>

                                                        <div className="space-y-2">
                                                            {question.options.map((option, optionIndex) => (
                                                                <div key={optionIndex} className="flex items-center space-x-2">
                                                                    <input
                                                                        type="text"
                                                                        value={option}
                                                                        onChange={(e) => updateOption(questionIndex, optionIndex, e.target.value)}
                                                                        className="flex-1 px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 text-gray-900 bg-white"
                                                                        placeholder={`Option ${optionIndex + 1}`}
                                                                    />
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => removeOption(questionIndex, optionIndex)}
                                                                        className="text-red-600 hover:text-red-800 text-sm"
                                                                    >
                                                                        Remove
                                                                    </button>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        <div className="flex justify-end space-x-4">
                            <Link
                                href="/admin"
                                className="px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
                            >
                                Cancel
                            </Link>
                            <button
                                type="submit"
                                disabled={loading}
                                className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {loading ? 'Creating...' : 'Create Survey'}
                            </button>
                        </div>
                    </form>
                </div>
            </main>
        </div>
    )
}
