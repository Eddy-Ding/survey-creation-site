import { verifyToken } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { NextRequest, NextResponse } from 'next/server'

export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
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

        // Verify user is admin
        const user = await prisma.user.findUnique({
            where: { id: decoded.userId },
            select: { role: true },
        })

        if (!user || user.role !== 'ADMIN') {
            return NextResponse.json(
                { error: 'Admin access required' },
                { status: 403 }
            )
        }

        const surveyId = params.id
        const { questions } = await request.json()

        // Check if survey exists
        const survey = await prisma.survey.findUnique({
            where: { id: surveyId },
        })

        if (!survey) {
            return NextResponse.json(
                { error: 'Survey not found' },
                { status: 404 }
            )
        }

        // Delete existing questions
        await prisma.question.deleteMany({
            where: { surveyId: surveyId }
        })

        // Create new questions
        if (questions && questions.length > 0) {
            await prisma.question.createMany({
                data: questions.map((question: any, index: number) => ({
                    surveyId: surveyId,
                    text: question.text,
                    type: question.type,
                    options: question.options || [],
                    required: question.required || false,
                    order: index
                }))
            })
        }

        return NextResponse.json({
            message: 'Survey questions updated successfully',
        })
    } catch (error) {
        console.error('Error updating survey questions:', error)
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        )
    }
}
