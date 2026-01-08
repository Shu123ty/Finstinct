import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import { Mail, Lock, Loader2, AlertCircle, ArrowRight, User } from 'lucide-react';
import { db } from '../services/db';

const Login = () => {
    const { signInWithEmail, signInWithGoogle } = useAuth();
    const navigate = useNavigate();

    // Can be email OR username
    const [identifier, setIdentifier] = useState('');
    const [password, setPassword] = useState('');

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError(null);

        try {
            let emailToUse = identifier;

            // Simple check: if no '@', assume it's a username
            if (!identifier.includes('@')) {
                const resolvedEmail = await db.getEmailByUsername(identifier);
                if (!resolvedEmail) {
                    throw new Error("Invalid username or password"); // generic error for security
                }
                emailToUse = resolvedEmail;
            }

            const { error } = await signInWithEmail(emailToUse, password);
            if (error) throw error;

            navigate('/');
        } catch (err) {
            console.error(err);
            setError(err.message === "Invalid username or password" ? err.message : "Failed to sign in. Check your credentials.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-black text-white flex items-center justify-center p-4 relative overflow-hidden">
            {/* Background Effects */}
            <div className="absolute top-[-10%] left-[-5%] w-[500px] h-[500px] bg-accent-purple/20 rounded-full blur-[120px] pointer-events-none" />
            <div className="absolute bottom-[-10%] right-[-5%] w-[500px] h-[500px] bg-accent-green/10 rounded-full blur-[120px] pointer-events-none" />

            <div className="w-full max-w-md bg-white/5 backdrop-blur-xl border border-white/10 p-8 rounded-2xl shadow-2xl relative z-10">
                <div className="mb-8 text-center">
                    <div className="w-12 h-12 bg-accent-green rounded-xl flex items-center justify-center font-bold text-black text-2xl mx-auto mb-4">F</div>
                    <h1 className="text-2xl font-bold">Welcome Back</h1>
                    <p className="text-gray-400 mt-2 text-sm">Sign in to your dashboard.</p>
                </div>

                {error && (
                    <div className="mb-6 bg-red-500/10 border border-red-500/20 text-red-500 p-3 rounded-lg flex items-center gap-2 text-sm">
                        <AlertCircle size={16} />
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="relative">
                        <User className="absolute left-3 top-3 text-gray-500" size={18} />
                        <input
                            type="text"
                            placeholder="Username or Email"
                            className="w-full bg-black/20 border border-white/10 rounded-xl px-10 py-3 text-sm focus:outline-none focus:border-accent-purple transition-colors"
                            value={identifier}
                            onChange={(e) => setIdentifier(e.target.value)}
                            required
                        />
                    </div>

                    <div className="relative">
                        <Lock className="absolute left-3 top-3 text-gray-500" size={18} />
                        <input
                            type="password"
                            placeholder="Password"
                            className="w-full bg-black/20 border border-white/10 rounded-xl px-10 py-3 text-sm focus:outline-none focus:border-accent-purple transition-colors"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                        />
                    </div>

                    <div className="flex justify-end">
                        <Link to="/reset-password" className="text-xs text-gray-400 hover:text-white transition-colors">
                            Forgot Password?
                        </Link>
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full bg-white text-black font-bold py-3 rounded-xl transition-all hover:bg-gray-200 disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                        {loading ? <Loader2 className="animate-spin" size={20} /> : <>Sign In <ArrowRight size={18} /></>}
                    </button>
                </form>

                <div className="my-6 flex items-center gap-4">
                    <div className="h-px bg-white/10 flex-1" />
                    <span className="text-xs text-gray-500 uppercase">Or</span>
                    <div className="h-px bg-white/10 flex-1" />
                </div>

                <div className="space-y-3">
                    <button
                        onClick={() => signInWithGoogle()}
                        className="w-full bg-white/10 text-white font-medium py-3 rounded-xl flex items-center justify-center gap-3 hover:bg-white/20 transition-colors border border-white/10"
                    >
                        <svg className="w-5 h-5" viewBox="0 0 24 24"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" /><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" /><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" /><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" /></svg>
                        Continue with Google
                    </button>

                    <div className="mt-8 text-center text-sm text-gray-400">
                        Don't have an account?{' '}
                        <Link to="/signup" className="text-accent-purple hover:text-white transition-colors">
                            Sign Up Free
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Login;
