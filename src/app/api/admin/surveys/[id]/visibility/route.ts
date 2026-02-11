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
        const { isPublic, selectedUsers = [], rewardAmount, title, description } = await request.json()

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

        // First, delete existing user access records
        await prisma.surveyUserAccess.deleteMany({
            where: { surveyId: surveyId }
        })

        // Update survey visibility, reward amount, title, and description
        await prisma.survey.update({
            where: { id: surveyId },
            data: {
                isPublic,
                allowedUserIds: !isPublic ? selectedUsers : [],
                rewardAmount: rewardAmount !== undefined ? rewardAmount : survey.rewardAmount,
                title: title !== undefined ? title : survey.title,
                description: description !== undefined ? description : survey.description
            },
        })

        // Create new user access records if survey is private and has selected users
        if (!isPublic && selectedUsers.length > 0) {
            await prisma.surveyUserAccess.createMany({
                data: selectedUsers.map((userId: string) => ({
                    surveyId: surveyId,
                    userId: userId
                }))
            })
        }

        return NextResponse.json({
            message: 'Survey visibility updated successfully',
        })
    } catch (error) {
        console.error('Error updating survey visibility:', error)
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        )
    }
}
