import Link from 'next/link'

export default function Home() {
    return (
        <main className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
            <div className="max-w-md w-full space-y-8 p-8 bg-white rounded-lg shadow-lg">
                <div className="text-center">
                    <h1 className="text-3xl font-bold text-gray-900 mb-2">Survey App</h1>
                    <p className="text-gray-600 mb-8">Complete surveys and manage your responses</p>
                </div>

                <div className="space-y-4">
                    <Link
                        href="/auth/login"
                        className="w-full flex justify-center py-3 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition duration-200"
                    >
                        Login
                    </Link>

                    <Link
                        href="/auth/register"
                        className="w-full flex justify-center py-3 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition duration-200"
                    >
                        Register
                    </Link>
                </div>

                <div className="text-center">
                    <p className="text-sm text-gray-500">
                        New to surveys? Create an account to get started.
                    </p>
                </div>
            </div>
        </main>
    )
}
