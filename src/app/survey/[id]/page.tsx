'use client'

import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'

interface Question {
    id: string
    text: string
    type: 'TEXT' | 'MULTIPLE_CHOICE' | 'CHECKBOX' | 'RATING'
    options: string[]
    required: boolean
    order: number
}

interface Survey {
    id: string
    title: string
    description: string
    questions: Question[]
}

interface Answer {
    questionId: string
    value: string
}

export default function SurveyPage() {
    const [survey, setSurvey] = useState<Survey | null>(null)
    const [answers, setAnswers] = useState<Answer[]>([])
    const [loading, setLoading] = useState(true)
    const [submitting, setSubmitting] = useState(false)
    const [error, setError] = useState('')
    const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0)
    const router = useRouter()
    const params = useParams()

    useEffect(() => {
        const token = localStorage.getItem('token')
        if (!token) {
            router.push('/auth/login')
            return
        }

        fetchSurvey(token)
    }, [router, params.id])

    const fetchSurvey = async (token: string) => {
        try {
            const response = await fetch(`/api/surveys/${params.id}`, {
                headers: {
                    'Authorization': `Bearer ${token}`,
                },
            })

            if (response.ok) {
                const data = await response.json()
                setSurvey(data.survey)
                // Initialize answers array
                const initialAnswers = data.survey.questions.map((q: Question) => ({
                    questionId: q.id,
                    value: q.type === 'CHECKBOX' ? '[]' : ''
                }))
                setAnswers(initialAnswers)
            } else if (response.status === 401) {
                router.push('/auth/login')
            } else if (response.status === 404) {
                setError('Survey not found')
            } else {
                setError('Failed to load survey')
            }
        } catch (error) {
            console.error('Error fetching survey:', error)
            setError('Failed to load survey')
        } finally {
            setLoading(false)
        }
    }

    const updateAnswer = (questionId: string, value: string) => {
        setAnswers(answers.map(answer =>
            answer.questionId === questionId
                ? { ...answer, value }
                : answer
        ))
    }

    const updateCheckboxAnswer = (questionId: string, option: string, checked: boolean) => {
        const currentAnswer = answers.find(a => a.questionId === questionId)
        let currentValues: string[] = []

        try {
            currentValues = JSON.parse(currentAnswer?.value || '[]')
        } catch {
            currentValues = []
        }

        if (checked) {
            if (!currentValues.includes(option)) {
                currentValues.push(option)
            }
        } else {
            currentValues = currentValues.filter(v => v !== option)
        }

        updateAnswer(questionId, JSON.stringify(currentValues))
    }

    const validateCurrentQuestion = () => {
        if (!survey) return true

        const question = survey.questions[currentQuestionIndex]
        if (!question.required) return true

        const answer = answers.find(a => a.questionId === question.id)
        if (!answer) return false

        if (question.type === 'CHECKBOX') {
            try {
                const values = JSON.parse(answer.value)
                return values.length > 0
            } catch {
                return false
            }
        }

        return answer.value.trim() !== ''
    }

    const nextQuestion = () => {
        if (!validateCurrentQuestion()) {
            setError('Please answer this required question before continuing')
            return
        }

        setError('')
        if (survey && currentQuestionIndex < survey.questions.length - 1) {
            setCurrentQuestionIndex(currentQuestionIndex + 1)
        }
    }

    const previousQuestion = () => {
        setError('')
        if (currentQuestionIndex > 0) {
            setCurrentQuestionIndex(currentQuestionIndex - 1)
        }
    }

    const handleSubmit = async () => {
        if (!validateCurrentQuestion()) {
            setError('Please answer this required question before submitting')
            return
        }

        // Validate all required questions
        if (survey) {
            for (const question of survey.questions) {
                if (question.required) {
                    const answer = answers.find(a => a.questionId === question.id)
                    if (!answer || (question.type === 'CHECKBOX' ? JSON.parse(answer.value || '[]').length === 0 : !answer.value.trim())) {
                        setError(`Please answer all required questions`)
                        return
                    }
                }
            }
        }

        setSubmitting(true)
        setError('')

        const token = localStorage.getItem('token')
        if (!token) {
            router.push('/auth/login')
            return
        }

        try {
            const response = await fetch(`/api/surveys/${params.id}/submit`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ answers }),
            })

            if (response.ok) {
                router.push('/dashboard?submitted=true')
            } else {
                const data = await response.json()
                setError(data.error || 'Failed to submit survey')
            }
        } catch (err) {
            setError('An error occurred. Please try again.')
        } finally {
            setSubmitting(false)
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

    if (error && !survey) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center">
                <div className="text-center">
                    <div className="mx-auto h-12 w-12 text-red-400">
                        <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.5 0L4.268 18.5c-.77.833.192 2.5 1.732 2.5z" />
                        </svg>
                    </div>
                    <h3 className="mt-2 text-sm font-medium text-gray-900">{error}</h3>
                    <div className="mt-6">
                        <Link
                            href="/dashboard"
                            className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700"
                        >
                            Back to Dashboard
                        </Link>
                    </div>
                </div>
            </div>
        )
    }

    if (!survey) return null

    const currentQuestion = survey.questions[currentQuestionIndex]
    const currentAnswer = answers.find(a => a.questionId === currentQuestion.id)
    const progress = ((currentQuestionIndex + 1) / survey.questions.length) * 100

    return (
        <div className="min-h-screen bg-gray-50">
            <nav className="bg-white shadow-sm border-b">
                <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex justify-between h-16">
                        <div className="flex items-center">
                            <Link href="/dashboard" className="text-indigo-600 hover:text-indigo-500 mr-4">
                                ← Back to Dashboard
                            </Link>
                            <h1 className="text-xl font-semibold text-gray-900">{survey.title}</h1>
                        </div>
                        <div className="flex items-center">
                            <span className="text-sm text-gray-500">
                                Question {currentQuestionIndex + 1} of {survey.questions.length}
                            </span>
                        </div>
                    </div>
                </div>
            </nav>

            <div className="max-w-4xl mx-auto py-6 sm:px-6 lg:px-8">
                <div className="px-4 py-6 sm:px-0">
                    {/* Progress bar */}
                    <div className="mb-8">
                        <div className="bg-gray-200 rounded-full h-2">
                            <div
                                className="bg-indigo-600 h-2 rounded-full transition-all duration-300"
                                style={{ width: `${progress}%` }}
                            ></div>
                        </div>
                    </div>

                    <div className="bg-white shadow rounded-lg p-8">
                        {error && (
                            <div className="mb-6 bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-md">
                                {error}
                            </div>
                        )}

                        <div className="mb-8">
                            <h2 className="text-2xl font-bold text-gray-900 mb-4">
                                {currentQuestion.text}
                                {currentQuestion.required && <span className="text-red-500 ml-1">*</span>}
                            </h2>

                            {currentQuestion.type === 'TEXT' && (
                                <textarea
                                    rows={4}
                                    value={currentAnswer?.value || ''}
                                    onChange={(e) => updateAnswer(currentQuestion.id, e.target.value)}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 text-gray-900 bg-white"
                                    placeholder="Enter your answer..."
                                />
                            )}

                            {currentQuestion.type === 'MULTIPLE_CHOICE' && (
                                <div className="space-y-3">
                                    {currentQuestion.options.map((option, index) => (
                                        <label key={index} className="flex items-center">
                                            <input
                                                type="radio"
                                                name={currentQuestion.id}
                                                value={option}
                                                checked={currentAnswer?.value === option}
                                                onChange={(e) => updateAnswer(currentQuestion.id, e.target.value)}
                                                className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300"
                                            />
                                            <span className="ml-3 text-gray-700">{option}</span>
                                        </label>
                                    ))}
                                </div>
                            )}

                            {currentQuestion.type === 'CHECKBOX' && (
                                <div className="space-y-3">
                                    {currentQuestion.options.map((option, index) => {
                                        const selectedValues = JSON.parse(currentAnswer?.value || '[]')
                                        return (
                                            <label key={index} className="flex items-center">
                                                <input
                                                    type="checkbox"
                                                    checked={selectedValues.includes(option)}
                                                    onChange={(e) => updateCheckboxAnswer(currentQuestion.id, option, e.target.checked)}
                                                    className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                                                />
                                                <span className="ml-3 text-gray-700">{option}</span>
                                            </label>
                                        )
                                    })}
                                </div>
                            )}

                            {currentQuestion.type === 'RATING' && (
                                <div className="flex space-x-4">
                                    {[1, 2, 3, 4, 5].map((rating) => (
                                        <label key={rating} className="flex flex-col items-center">
                                            <input
                                                type="radio"
                                                name={currentQuestion.id}
                                                value={rating.toString()}
                                                checked={currentAnswer?.value === rating.toString()}
                                                onChange={(e) => updateAnswer(currentQuestion.id, e.target.value)}
                                                className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300"
                                            />
                                            <span className="mt-2 text-sm text-gray-700">{rating}</span>
                                        </label>
                                    ))}
                                </div>
                            )}
                        </div>

                        <div className="flex justify-between">
                            <button
                                onClick={previousQuestion}
                                disabled={currentQuestionIndex === 0}
                                className="px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                Previous
                            </button>

                            {currentQuestionIndex === survey.questions.length - 1 ? (
                                <button
                                    onClick={handleSubmit}
                                    disabled={submitting}
                                    className="px-6 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-green-600 hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    {submitting ? 'Submitting...' : 'Submit Survey'}
                                </button>
                            ) : (
                                <button
                                    onClick={nextQuestion}
                                    className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700"
                                >
                                    Next
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}
