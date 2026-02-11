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

        // Get all surveys with counts
        const surveys = await prisma.survey.findMany({
            select: {
                id: true,
                title: true,
                description: true,
                isActive: true,
                isPublic: true,
                rewardAmount: true,
                createdAt: true,
                _count: {
                    select: {
                        questions: true,
                        responses: true,
                    },
                },
            },
            orderBy: {
                createdAt: 'desc',
            },
        })

        return NextResponse.json({
            surveys,
        })
    } catch (error) {
        console.error('Error fetching admin surveys:', error)
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        )
    }
}

export async function POST(request: NextRequest) {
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

        const { title, description, rewardAmount, isPublic, questions } = await request.json()

        console.log('Survey creation data:', { title, description, rewardAmount, isPublic, questions })

        if (!title || !questions || questions.length === 0) {
            return NextResponse.json(
                { error: 'Title and at least one question are required' },
                { status: 400 }
            )
        }

        // Create survey with questions
        const survey = await prisma.survey.create({
            data: {
                title,
                description,
                rewardAmount: rewardAmount || 0,
                isPublic: isPublic !== undefined ? isPublic : false,
                questions: {
                    create: questions.map((q: any, index: number) => ({
                        text: q.text,
                        type: q.type,
                        options: q.options || [],
                        required: q.required || false,
                        order: index,
                    })),
                },
            },
            include: {
                questions: true,
            },
        })

        return NextResponse.json({
            survey,
        })
    } catch (error) {
        console.error('Error creating survey:', error)
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        )
    }
}
