import { verifyToken } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { NextRequest, NextResponse } from 'next/server'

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

        const { amount, method, details } = await request.json()

        if (!amount || amount <= 0) {
            return NextResponse.json(
                { error: 'Valid amount is required' },
                { status: 400 }
            )
        }

        if (!method) {
            return NextResponse.json(
                { error: 'Redemption method is required' },
                { status: 400 }
            )
        }

        // Get user's current balance
        const user = await prisma.user.findUnique({
            where: { id: decoded.userId },
            select: {
                availableBalance: true,
            },
        })

        if (!user) {
            return NextResponse.json(
                { error: 'User not found' },
                { status: 404 }
            )
        }

        // Check if user has sufficient balance
        if (user.availableBalance < amount) {
            return NextResponse.json(
                { error: 'Insufficient balance' },
                { status: 400 }
            )
        }

        // Create redemption request and update user balance in a transaction
        const result = await prisma.$transaction(async (tx) => {
            // Create redemption record
            const redemption = await tx.redemption.create({
                data: {
                    userId: decoded.userId,
                    amount: amount,
                    method: method,
                    details: details || null,
                },
            })

            // Update user balance
            await tx.user.update({
                where: { id: decoded.userId },
                data: {
                    availableBalance: {
                        decrement: amount,
                    },
                    totalRedeemed: {
                        increment: amount,
                    },
                },
            })

            return redemption
        })

        return NextResponse.json({
            message: 'Redemption request submitted successfully',
            redemption: {
                id: result.id,
                amount: result.amount,
                method: result.method,
                status: result.status,
                requestedAt: result.requestedAt,
            },
        })
    } catch (error) {
        console.error('Error processing redemption:', error)
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        )
    }
}
