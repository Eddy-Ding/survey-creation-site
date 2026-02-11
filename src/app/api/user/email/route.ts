import { verifyToken } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import bcrypt from 'bcryptjs'
import { NextRequest, NextResponse } from 'next/server'

export async function PATCH(request: NextRequest) {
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

        const { newEmail, currentPassword } = await request.json()

        if (!newEmail || !currentPassword) {
            return NextResponse.json(
                { error: 'New email and current password are required' },
                { status: 400 }
            )
        }

        // Get current user
        const user = await prisma.user.findUnique({
            where: { id: decoded.userId },
        })

        if (!user) {
            return NextResponse.json(
                { error: 'User not found' },
                { status: 404 }
            )
        }

        // Verify current password
        const isValidPassword = await bcrypt.compare(currentPassword, user.password)
        if (!isValidPassword) {
            return NextResponse.json(
                { error: 'Current password is incorrect' },
                { status: 400 }
            )
        }

        // Check if new email is already in use
        const existingUser = await prisma.user.findUnique({
            where: { email: newEmail },
        })

        if (existingUser && existingUser.id !== user.id) {
            return NextResponse.json(
                { error: 'Email address is already in use' },
                { status: 400 }
            )
        }

        // Update email
        const updatedUser = await prisma.user.update({
            where: { id: decoded.userId },
            data: { email: newEmail },
        })

        return NextResponse.json({
            user: {
                id: updatedUser.id,
                email: updatedUser.email,
                firstName: updatedUser.firstName,
                lastName: updatedUser.lastName,
                phone: updatedUser.phone,
                dateOfBirth: updatedUser.dateOfBirth,
                street: updatedUser.street,
                city: updatedUser.city,
                state: updatedUser.state,
                zipcode: updatedUser.zipcode,
                name: `${updatedUser.firstName} ${updatedUser.lastName}`,
                role: updatedUser.role,
            },
        })
    } catch (error) {
        console.error('Error updating email:', error)
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        )
    }
}
