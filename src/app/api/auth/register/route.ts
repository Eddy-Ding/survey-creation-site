import { createUser, generateToken } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
    try {
        const { firstName, lastName, email, phone, dateOfBirth, street, city, state, zipcode, password } = await request.json()

        if (!firstName || !lastName || !email || !phone || !dateOfBirth || !street || !city || !state || !zipcode || !password) {
            return NextResponse.json(
                { error: 'All fields are required' },
                { status: 400 }
            )
        }

        if (password.length < 6) {
            return NextResponse.json(
                { error: 'Password must be at least 6 characters long' },
                { status: 400 }
            )
        }

        // Check if user already exists
        const existingUser = await prisma.user.findUnique({
            where: { email },
        })

        if (existingUser) {
            return NextResponse.json(
                { error: 'User with this email already exists' },
                { status: 409 }
            )
        }

        const user = await createUser(email, password, firstName, lastName, phone, dateOfBirth, street, city, state, zipcode)
        const token = generateToken(user.id)

        return NextResponse.json({
            token,
            user: {
                id: user.id,
                email: user.email,
                firstName: user.firstName,
                lastName: user.lastName,
                phone: user.phone,
                dateOfBirth: user.dateOfBirth,
                street: user.street,
                city: user.city,
                state: user.state,
                zipcode: user.zipcode,
                role: user.role,
            },
        })
    } catch (error) {
        console.error('Registration error:', error)
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        )
    }
}
