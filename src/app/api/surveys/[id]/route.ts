import { verifyToken } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(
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

        // Get survey with questions
        const survey = await prisma.survey.findUnique({
            where: {
                id: params.id,
                isActive: true,
            },
            include: {
                questions: {
                    orderBy: {
                        order: 'asc',
                    },
                },
            },
        })

        if (!survey) {
            return NextResponse.json(
                { error: 'Survey not found or not active' },
                { status: 404 }
            )
        }

        return NextResponse.json({
            survey,
        })
    } catch (error) {
        console.error('Error fetching survey:', error)
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        )
    }
}
