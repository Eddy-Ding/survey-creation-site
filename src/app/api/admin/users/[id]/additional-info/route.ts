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

        const userId = params.id
        const { requiresAdditionalInfo } = await request.json()

        // Update user's additional info requirement
        const updatedUser = await prisma.user.update({
            where: { id: userId },
            data: { requiresAdditionalInfo },
            select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
                requiresAdditionalInfo: true,
            },
        })

        return NextResponse.json({
            message: 'User additional info requirement updated successfully',
            user: updatedUser,
        })
    } catch (error) {
        console.error('Error updating user additional info requirement:', error)
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        )
    }
}
