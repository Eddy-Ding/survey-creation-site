import { verifyToken } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { NextRequest, NextResponse } from 'next/server'

export async function POST(
    request: NextRequest,
    { params }: { params: { id: string } }
) {
    try {
        const authHeader = request.headers.get('authorization')
        const token = authHeader?.replace('Bearer ', '')

        if (!token) {
            return NextResponse.json(
                { error: 'Authorization token required' },
                { status: 401 }
            )
        }

        const decoded = verifyToken(token)
        if (!decoded) {
            return NextResponse.json(
                { error: 'Invalid token' },
                { status: 401 }
            )
        }

        const { answers } = await request.json()

        if (!answers || !Array.isArray(answers)) {
            return NextResponse.json(
                { error: 'Answers are required' },
                { status: 400 }
            )
        }

        // Check if user already responded to this survey
        const existingResponse = await prisma.surveyResponse.findUnique({
            where: {
                userId_surveyId: {
                    userId: decoded.userId,
                    surveyId: params.id,
                },
            },
        })

        if (existingResponse) {
            return NextResponse.json(
                { error: 'You have already completed this survey' },
                { status: 409 }
            )
        }

        // Verify survey exists and is active
        const survey = await prisma.survey.findUnique({
            where: {
                id: params.id,
                isActive: true,
            },
            include: {
                questions: true,
            },
        })

        if (!survey) {
            return NextResponse.json(
                { error: 'Survey not found or not active' },
                { status: 404 }
            )
        }

        // Validate answers
        const questionIds = survey.questions.map(q => q.id)
        const answerQuestionIds = answers.map((a: any) => a.questionId)

        // Check if all required questions are answered
        for (const question of survey.questions) {
            if (question.required) {
                const answer = answers.find((a: any) => a.questionId === question.id)
                if (!answer || !answer.value || answer.value.trim() === '') {
                    return NextResponse.json(
                        { error: `Question "${question.text}" is required` },
                        { status: 400 }
                    )
                }
            }
        }

        // Create survey response with answers
        const surveyResponse = await prisma.surveyResponse.create({
            data: {
                userId: decoded.userId,
                surveyId: params.id,
                answers: {
                    create: answers
                        .filter((answer: any) => questionIds.includes(answer.questionId))
                        .map((answer: any) => ({
                            questionId: answer.questionId,
                            value: answer.value,
                        })),
                },
            },
            include: {
                answers: true,
            },
        })

        return NextResponse.json({
            success: true,
            response: surveyResponse,
        })
    } catch (error) {
        console.error('Error submitting survey response:', error)
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        )
    }
}
