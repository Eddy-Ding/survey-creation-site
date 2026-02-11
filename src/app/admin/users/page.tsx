'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'

interface User {
    id: string
    firstName: string
    lastName: string
    email: string
    role: string
    requiresAdditionalInfo: boolean
    createdAt: string
}

export default function AdminUsersPage() {
    const [users, setUsers] = useState<User[]>([])
    const [filteredUsers, setFilteredUsers] = useState<User[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [searchTerm, setSearchTerm] = useState('')
    const [roleFilter, setRoleFilter] = useState('ALL')
    const [additionalInfoFilter, setAdditionalInfoFilter] = useState('ALL')
    const [currentPage, setCurrentPage] = useState(1)
    const [usersPerPage] = useState(10)
    const router = useRouter()

    useEffect(() => {
        const token = localStorage.getItem('token')
        const userData = localStorage.getItem('user')

        if (!token || !userData) {
            router.push('/auth/login')
            return
        }

        const parsedUser = JSON.parse(userData)
        if (parsedUser.role !== 'ADMIN') {
            router.push('/dashboard')
            return
        }

        fetchUsers()
    }, [router])

    const fetchUsers = async () => {
        const token = localStorage.getItem('token')
        try {
            const response = await fetch('/api/admin/users', {
                headers: {
                    'Authorization': `Bearer ${token}`,
                },
            })

            if (response.ok) {
                const data = await response.json()
                setUsers(data.users)
                setFilteredUsers(data.users)
            } else {
                setError('Failed to fetch users')
            }
        } catch (err) {
            setError('An error occurred while fetching users')
        } finally {
            setLoading(false)
        }
    }

    // Filter and search functionality
    useEffect(() => {
        let filtered = users.filter(user => {
            const matchesSearch = searchTerm === '' ||
                user.firstName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                user.lastName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                user.email.toLowerCase().includes(searchTerm.toLowerCase())

            const matchesRole = roleFilter === 'ALL' || user.role === roleFilter

            const matchesAdditionalInfo = additionalInfoFilter === 'ALL' ||
                (additionalInfoFilter === 'REQUIRED' && user.requiresAdditionalInfo) ||
                (additionalInfoFilter === 'NOT_REQUIRED' && !user.requiresAdditionalInfo)

            return matchesSearch && matchesRole && matchesAdditionalInfo
        })

        setFilteredUsers(filtered)
        setCurrentPage(1) // Reset to first page when filters change
    }, [users, searchTerm, roleFilter, additionalInfoFilter])

    const toggleAdditionalInfoRequirement = async (userId: string, currentStatus: boolean) => {
        const token = localStorage.getItem('token')
        try {
            const response = await fetch(`/api/admin/users/${userId}/additional-info`, {
                method: 'PATCH',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    requiresAdditionalInfo: !currentStatus,
                }),
            })

            if (response.ok) {
                // Update the user in both states
                const updatedUsers = users.map(user =>
                    user.id === userId
                        ? { ...user, requiresAdditionalInfo: !currentStatus }
                        : user
                )
                setUsers(updatedUsers)

                // Also update localStorage if this is the current logged-in user
                const currentUser = localStorage.getItem('user')
                if (currentUser) {
                    const userData = JSON.parse(currentUser)
                    if (userData.id === userId) {
                        userData.requiresAdditionalInfo = !currentStatus
                        localStorage.setItem('user', JSON.stringify(userData))
                        // Trigger a page reload to update the dashboard
                        window.location.reload()
                    }
                }
            } else {
                setError('Failed to update user requirement')
            }
        } catch (err) {
            setError('An error occurred while updating user')
        }
    }

    // Pagination logic
    const indexOfLastUser = currentPage * usersPerPage
    const indexOfFirstUser = indexOfLastUser - usersPerPage
    const currentUsers = filteredUsers.slice(indexOfFirstUser, indexOfLastUser)
    const totalPages = Math.ceil(filteredUsers.length / usersPerPage)

    const paginate = (pageNumber: number) => setCurrentPage(pageNumber)

    if (loading) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
                    <p className="mt-4 text-gray-600">Loading users...</p>
                </div>
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-gray-50">
            <nav className="bg-white shadow-sm border-b">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex justify-between h-16">
                        <div className="flex items-center">
                            <Link href="/admin" className="text-indigo-600 hover:text-indigo-500 mr-4">
                                ← Back to Admin
                            </Link>
                            <h1 className="text-xl font-semibold text-gray-900">User Management</h1>
                        </div>
                    </div>
                </div>
            </nav>

            <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
                <div className="px-4 py-6 sm:px-0">
                    <div className="mb-6">
                        <h2 className="text-2xl font-bold text-gray-900">Registered Users</h2>
                        <p className="mt-1 text-sm text-gray-600">
                            Manage user additional information requirements
                        </p>
                    </div>

                    {error && (
                        <div className="mb-4 bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-md">
                            {error}
                        </div>
                    )}

                    {/* Search and Filter Controls */}
                    <div className="mb-6 bg-white shadow rounded-lg p-6">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div>
                                <label htmlFor="search" className="block text-sm font-medium text-gray-700 mb-2">
                                    Search Users
                                </label>
                                <input
                                    type="text"
                                    id="search"
                                    placeholder="Search by name or email..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 text-gray-900 bg-white"
                                />
                            </div>
                            <div>
                                <label htmlFor="role-filter" className="block text-sm font-medium text-gray-700 mb-2">
                                    Filter by Role
                                </label>
                                <select
                                    id="role-filter"
                                    value={roleFilter}
                                    onChange={(e) => setRoleFilter(e.target.value)}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 text-gray-900 bg-white"
                                >
                                    <option value="ALL">All Roles</option>
                                    <option value="USER">User</option>
                                    <option value="ADMIN">Admin</option>
                                </select>
                            </div>
                            <div>
                                <label htmlFor="info-filter" className="block text-sm font-medium text-gray-700 mb-2">
                                    Additional Info Status
                                </label>
                                <select
                                    id="info-filter"
                                    value={additionalInfoFilter}
                                    onChange={(e) => setAdditionalInfoFilter(e.target.value)}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 text-gray-900 bg-white"
                                >
                                    <option value="ALL">All Users</option>
                                    <option value="REQUIRED">Info Required</option>
                                    <option value="NOT_REQUIRED">Info Not Required</option>
                                </select>
                            </div>
                        </div>
                        <div className="mt-4 flex justify-between items-center text-sm text-gray-600">
                            <span>Showing {currentUsers.length} of {filteredUsers.length} users</span>
                            {(searchTerm || roleFilter !== 'ALL' || additionalInfoFilter !== 'ALL') && (
                                <button
                                    onClick={() => {
                                        setSearchTerm('')
                                        setRoleFilter('ALL')
                                        setAdditionalInfoFilter('ALL')
                                    }}
                                    className="text-indigo-600 hover:text-indigo-800 font-medium"
                                >
                                    Clear Filters
                                </button>
                            )}
                        </div>
                    </div>

                    <div className="bg-white shadow overflow-hidden sm:rounded-md">
                        <ul className="divide-y divide-gray-200">
                            {currentUsers.map((user) => (
                                <li key={user.id}>
                                    <div className="px-4 py-4 flex items-center justify-between">
                                        <div className="flex items-center">
                                            <div className="flex-shrink-0">
                                                <div className="h-10 w-10 rounded-full bg-indigo-500 flex items-center justify-center">
                                                    <span className="text-sm font-medium text-white">
                                                        {user.firstName.charAt(0)}{user.lastName.charAt(0)}
                                                    </span>
                                                </div>
                                            </div>
                                            <div className="ml-4">
                                                <div className="flex items-center">
                                                    <p className="text-sm font-medium text-gray-900">
                                                        {user.firstName} {user.lastName}
                                                    </p>
                                                    <span className={`ml-2 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${user.role === 'ADMIN'
                                                        ? 'bg-purple-100 text-purple-800'
                                                        : 'bg-gray-100 text-gray-800'
                                                        }`}>
                                                        {user.role}
                                                    </span>
                                                </div>
                                                <p className="text-sm text-gray-500">{user.email}</p>
                                                <p className="text-xs text-gray-400">
                                                    Joined: {new Date(user.createdAt).toLocaleDateString()}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="flex items-center space-x-4">
                                            <div className="flex items-center">
                                                <span className="text-sm text-gray-700 mr-3">
                                                    Requires Additional Info:
                                                </span>
                                                <button
                                                    onClick={() => toggleAdditionalInfoRequirement(user.id, user.requiresAdditionalInfo)}
                                                    className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 ${user.requiresAdditionalInfo ? 'bg-indigo-600' : 'bg-gray-200'
                                                        }`}
                                                >
                                                    <span
                                                        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${user.requiresAdditionalInfo ? 'translate-x-5' : 'translate-x-0'
                                                            }`}
                                                    />
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    </div>

                    {/* Pagination */}
                    {totalPages > 1 && (
                        <div className="bg-white px-4 py-3 flex items-center justify-between border-t border-gray-200 sm:px-6">
                            <div className="flex-1 flex justify-between sm:hidden">
                                <button
                                    onClick={() => paginate(currentPage - 1)}
                                    disabled={currentPage === 1}
                                    className="relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    Previous
                                </button>
                                <button
                                    onClick={() => paginate(currentPage + 1)}
                                    disabled={currentPage === totalPages}
                                    className="ml-3 relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    Next
                                </button>
                            </div>
                            <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
                                <div>
                                    <p className="text-sm text-gray-700">
                                        Showing <span className="font-medium">{indexOfFirstUser + 1}</span> to{' '}
                                        <span className="font-medium">{Math.min(indexOfLastUser, filteredUsers.length)}</span> of{' '}
                                        <span className="font-medium">{filteredUsers.length}</span> results
                                    </p>
                                </div>
                                <div>
                                    <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px">
                                        <button
                                            onClick={() => paginate(currentPage - 1)}
                                            disabled={currentPage === 1}
                                            className="relative inline-flex items-center px-2 py-2 rounded-l-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                                        >
                                            Previous
                                        </button>
                                        {Array.from({ length: totalPages }, (_, i) => i + 1).map((number) => (
                                            <button
                                                key={number}
                                                onClick={() => paginate(number)}
                                                className={`relative inline-flex items-center px-4 py-2 border text-sm font-medium ${currentPage === number
                                                    ? 'z-10 bg-indigo-50 border-indigo-500 text-indigo-600'
                                                    : 'bg-white border-gray-300 text-gray-500 hover:bg-gray-50'
                                                    }`}
                                            >
                                                {number}
                                            </button>
                                        ))}
                                        <button
                                            onClick={() => paginate(currentPage + 1)}
                                            disabled={currentPage === totalPages}
                                            className="relative inline-flex items-center px-2 py-2 rounded-r-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                                        >
                                            Next
                                        </button>
                                    </nav>
                                </div>
                            </div>
                        </div>
                    )}

                    {filteredUsers.length === 0 && (
                        <div className="text-center py-12 bg-white rounded-lg shadow">
                            <div className="mx-auto h-12 w-12 text-gray-400">
                                <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0z" />
                                </svg>
                            </div>
                            <h3 className="mt-2 text-sm font-medium text-gray-900">
                                {searchTerm || roleFilter !== 'ALL' || additionalInfoFilter !== 'ALL'
                                    ? 'No users match your filters'
                                    : 'No users found'
                                }
                            </h3>
                            {(searchTerm || roleFilter !== 'ALL' || additionalInfoFilter !== 'ALL') && (
                                <p className="mt-1 text-sm text-gray-500">
                                    Try adjusting your search criteria or clearing filters.
                                </p>
                            )}
                        </div>
                    )}
                </div>
            </main>
        </div>
    )
}
