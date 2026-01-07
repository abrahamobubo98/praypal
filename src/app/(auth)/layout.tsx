import Link from 'next/link';

export default function AuthLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <div className="min-h-screen gradient-hero flex items-center justify-center p-4">
            <div className="w-full max-w-md">
                {/* Logo/Brand */}
                <Link href="/" className="block text-center mb-8">
                    <div className="inline-flex items-center gap-3">
                        <div className="w-12 h-12 gradient-indigo rounded-xl flex items-center justify-center shadow-lg">
                            <span className="text-2xl">🙏</span>
                        </div>
                        <span className="text-2xl font-bold text-gray-900">PrayPal</span>
                    </div>
                </Link>

                {/* Auth Card */}
                <div className="bg-white rounded-2xl shadow-xl p-8 glass-dark">
                    {children}
                </div>

                {/* Footer */}
                <p className="text-center text-gray-500 text-sm mt-6">
                    By continuing, you agree to our{' '}
                    <Link href="/terms" className="text-indigo hover:underline">
                        Terms of Service
                    </Link>{' '}
                    and{' '}
                    <Link href="/privacy" className="text-indigo hover:underline">
                        Privacy Policy
                    </Link>
                </p>
            </div>
        </div>
    );
}
