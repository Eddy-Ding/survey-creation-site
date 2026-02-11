import { prisma } from '@/lib/prisma'
import crypto from 'crypto'
import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
    try {
        const { email } = await request.json()

        if (!email) {
            return NextResponse.json(
                { error: 'Email is required' },
                { status: 400 }
            )
        }

        // Check if user exists
        const user = await prisma.user.findUnique({
            where: { email },
        })

        // Always return success message for security (don't reveal if email exists)
        if (!user) {
            return NextResponse.json({
                message: 'If an account with that email exists, we have sent password reset instructions.',
            })
        }

        // Generate reset token
        const resetToken = crypto.randomBytes(32).toString('hex')
        const resetTokenExpiry = new Date(Date.now() + 3600000) // 1 hour from now

        // Save reset token to database (you'll need to add these fields to your User model)
        await prisma.user.update({
            where: { email },
            data: {
                resetToken,
                resetTokenExpiry,
            },
        })

        // In a real application, you would send an email here
        // For now, we'll just log the reset link
        const resetUrl = `${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/auth/reset-password?token=${resetToken}`

        console.log('Password reset link for', email, ':', resetUrl)

        // TODO: Send email with reset link
        // await sendPasswordResetEmail(email, resetUrl)

        return NextResponse.json({
            message: 'If an account with that email exists, we have sent password reset instructions.',
        })
    } catch (error) {
        console.error('Error in forgot password:', error)
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        )
    }
}
