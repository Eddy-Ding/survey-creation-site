import { NextRequest, NextResponse } from 'next/server'
import { verifyToken } from './auth'

export async function authMiddleware(request: NextRequest) {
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

    return decoded
}

export async function adminMiddleware(request: NextRequest, prisma: any) {
    const authResult = await authMiddleware(request)

    if (authResult instanceof NextResponse) {
        return authResult
    }

    const user = await prisma.user.findUnique({
        where: { id: authResult.userId },
        select: { role: true },
    })

    if (!user || user.role !== 'ADMIN') {
        return NextResponse.json(
            { error: 'Admin access required' },
            { status: 403 }
        )
    }

    return authResult
}
