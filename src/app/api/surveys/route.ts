import { verifyToken } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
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

        // Get surveys that the user has access to
        const surveys = await prisma.survey.findMany({
            where: {
                AND: [
                    { isActive: true },
                    {
                        OR: [
                            { isPublic: true },
                            {
                                allowedUserIds: {
                                    has: decoded.userId,
                                },
                            },
                        ],
                    },
                ],
            },
            select: {
                id: true,
                title: true,
                description: true,
                isActive: true,
                isPublic: true,
                rewardAmount: true,
                createdAt: true,
                responses: {
                    where: {
                        userId: decoded.userId,
                    },
                    select: {
                        id: true,
                    },
                },
            },
            orderBy: {
                createdAt: 'desc',
            },
        })

        // Add hasResponded flag
        const surveysWithStatus = surveys.map(survey => ({
            ...survey,
            hasResponded: survey.responses.length > 0,
            responses: undefined, // Remove responses from output
        }))

        return NextResponse.json({
            surveys: surveysWithStatus,
        })
    } catch (error) {
        console.error('Error fetching surveys:', error)
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        )
    }
}
