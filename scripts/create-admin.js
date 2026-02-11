const { PrismaClient } = require('@prisma/client')
const bcrypt = require('bcryptjs')

const prisma = new PrismaClient()

async function createAdmin() {
    try {
        // Check if admin already exists
        const existingAdmin = await prisma.user.findUnique({
            where: { email: 'gamblingsurveyadmin@gmail.com' }
        })

        if (existingAdmin) {
            console.log('Admin user already exists!')
            return
        }

        // Hash the password
        const hashedPassword = await bcrypt.hash('kBC6ZbP!?GL4%w!', 12)

        // Create admin user
        const adminUser = await prisma.user.create({
            data: {
                email: 'gamblingsurveyadmin@gmail.com',
                password: hashedPassword,
                firstName: 'Gambling',
                lastName: 'Survey Admin',
                phone: '555-0000',
                dateOfBirth: new Date('1990-01-01'),
                street: '123 Admin Street',
                city: 'Admin City',
                state: 'CA',
                zipcode: '90210',
                role: 'ADMIN'
            }
        })

        console.log('Admin user created successfully!')
        console.log('Email: gamblingsurveyadmin@gmail.com')
        console.log('Password: kBC6ZbP!?GL4%w!')
        console.log('Role: ADMIN')

    } catch (error) {
        console.error('Error creating admin user:', error)
    } finally {
        await prisma.$disconnect()
    }
}

createAdmin()
