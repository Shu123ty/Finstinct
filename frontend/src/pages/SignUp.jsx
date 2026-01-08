import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { db } from '../services/db';
import { Mail, Lock, User, AtSign, Loader2, AlertCircle, ArrowRight } from 'lucide-react';
import { supabase } from '../lib/supabase';

const SignUp = () => {
    const { signUpWithEmail, signInWithGoogle } = useAuth();
    const navigate = useNavigate();

    const [formData, setFormData] = useState({
        fullName: '',
        username: '',
        email: '',
        password: '',
        confirmPassword: ''
    });

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [usernameStatus, setUsernameStatus] = useState(null); // 'checking' | 'available' | 'taken' | null

    // Debounce username check
    useEffect(() => {
        const checkUsername = async () => {
            if (formData.username.length < 3) return;
            setUsernameStatus('checking');
            const isAvailable = await db.checkUsernameAvailable(formData.username);
            setUsernameStatus(isAvailable ? 'available' : 'taken');
        };

        const timer = setTimeout(checkUsername, 500);
        return () => clearTimeout(timer);
    }, [formData.username]);

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
        setError(null);
        if (e.target.name === 'username') setUsernameStatus(null);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError(null);

        // Validation
        if (formData.password !== formData.confirmPassword) return setError("Passwords do not match");
        if (formData.password.length < 6) return setError("Password must be at least 6 characters");
        if (usernameStatus === 'taken') return setError("Username is already taken");
        if (formData.username.length < 3) return setError("Username must be at least 3 characters");

        setLoading(true);

        try {
            // 1. Sign Up
            const { data, error } = await supabase.auth.signUp({
                email: formData.email,
                password: formData.password,
                options: {
                    data: {
                        full_name: formData.fullName,
                        username: formData.username // Passed to trigger
                    }
                }
            });

            if (error) throw error;

            if (data.user && !data.session) {
                // Email confirmation required
                alert("Account created! Please check your email to confirm your account.");
                navigate('/login');
            } else {
                navigate('/');
            }

        } catch (err) {
            console.error(err);
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-black text-white flex items-center justify-center p-4 relative overflow-hidden">
            {/* Background Effects */}
            <div className="absolute top-[-10%] right-[-5%] w-[500px] h-[500px] bg-accent-purple/20 rounded-full blur-[120px] pointer-events-none" />
            <div className="absolute bottom-[-10%] left-[-5%] w-[500px] h-[500px] bg-accent-green/10 rounded-full blur-[120px] pointer-events-none" />

            <div className="w-full max-w-md bg-white/5 backdrop-blur-xl border border-white/10 p-8 rounded-2xl shadow-2xl relative z-10">
                <div className="mb-8 text-center">
                    <div className="w-12 h-12 bg-accent-green rounded-xl flex items-center justify-center font-bold text-black text-2xl mx-auto mb-4">F</div>
                    <h1 className="text-2xl font-bold">Create Account</h1>
                    <p className="text-gray-400 mt-2 text-sm">Join Finstinct and master the market.</p>
                </div>

                {error && (
                    <div className="mb-6 bg-red-500/10 border border-red-500/20 text-red-500 p-3 rounded-lg flex items-center gap-2 text-sm">
                        <AlertCircle size={16} />
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                    {/* Full Name */}
                    <div className="relative">
                        <User className="absolute left-3 top-3 text-gray-500" size={18} />
                        <input
                            name="fullName"
                            type="text"
                            placeholder="Full Name"
                            required
                            className="w-full bg-black/20 border border-white/10 rounded-xl px-10 py-3 text-sm focus:outline-none focus:border-accent-purple transition-colors"
                            value={formData.fullName}
                            onChange={handleChange}
                        />
                    </div>

                    {/* Username */}
                    <div className="relative">
                        <AtSign className="absolute left-3 top-3 text-gray-500" size={18} />
                        <input
                            name="username"
                            type="text"
                            placeholder="Username (unique)"
                            required
                            className={`w-full bg-black/20 border border-white/10 rounded-xl px-10 py-3 text-sm focus:outline-none transition-colors ${usernameStatus === 'available' ? 'border-green-500/50' :
                                    usernameStatus === 'taken' ? 'border-red-500/50' : ''
                                }`}
                            value={formData.username}
                            onChange={(e) => {
                                const val = e.target.value.replace(/[^a-zA-Z0-9_]/g, '').toLowerCase();
                                setFormData({ ...formData, username: val });
                            }}
                        />
                        {usernameStatus === 'checking' && <Loader2 size={16} className="absolute right-3 top-3 animate-spin text-gray-500" />}
                        {usernameStatus === 'available' && <span className="absolute right-3 top-3 text-xs text-green-500 font-bold">OK</span>}
                        {usernameStatus === 'taken' && <span className="absolute right-3 top-3 text-xs text-red-500 font-bold">TAKEN</span>}
                    </div>

                    {/* Email */}
                    <div className="relative">
                        <Mail className="absolute left-3 top-3 text-gray-500" size={18} />
                        <input
                            name="email"
                            type="email"
                            placeholder="Email Address"
                            required
                            className="w-full bg-black/20 border border-white/10 rounded-xl px-10 py-3 text-sm focus:outline-none focus:border-accent-purple transition-colors"
                            value={formData.email}
                            onChange={handleChange}
                        />
                    </div>

                    {/* Password */}
                    <div className="relative">
                        <Lock className="absolute left-3 top-3 text-gray-500" size={18} />
                        <input
                            name="password"
                            type="password"
                            placeholder="Password (min 6 chars)"
                            required
                            minLength={6}
                            className="w-full bg-black/20 border border-white/10 rounded-xl px-10 py-3 text-sm focus:outline-none focus:border-accent-purple transition-colors"
                            value={formData.password}
                            onChange={handleChange}
                        />
                    </div>

                    <div className="relative">
                        <Lock className="absolute left-3 top-3 text-gray-500" size={18} />
                        <input
                            name="confirmPassword"
                            type="password"
                            placeholder="Confirm Password"
                            required
                            className="w-full bg-black/20 border border-white/10 rounded-xl px-10 py-3 text-sm focus:outline-none focus:border-accent-purple transition-colors"
                            value={formData.confirmPassword}
                            onChange={handleChange}
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={loading || usernameStatus === 'taken'}
                        className="w-full bg-accent-purple hover:bg-accent-purple/90 text-white font-bold py-3 rounded-xl transition-all shadow-[0_0_20px_rgba(124,124,255,0.3)] hover:shadow-[0_0_30px_rgba(124,124,255,0.5)] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                    >
                        {loading ? <Loader2 className="animate-spin" size={20} /> : <>Sign Up <ArrowRight size={18} /></>}
                    </button>
                </form>

                <div className="my-6 flex items-center gap-4">
                    <div className="h-px bg-white/10 flex-1" />
                    <span className="text-xs text-gray-500 uppercase">Or continue with</span>
                    <div className="h-px bg-white/10 flex-1" />
                </div>

                <div className="space-y-3">
                    <button
                        onClick={() => signInWithGoogle()}
                        className="w-full bg-white text-black font-bold py-3 rounded-xl flex items-center justify-center gap-3 hover:bg-gray-100 transition-colors"
                    >
                        <svg className="w-5 h-5" viewBox="0 0 24 24"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" /><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" /><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" /><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" /></svg>
                        Google
                    </button>
                </div>

                <div className="mt-8 text-center text-sm text-gray-400">
                    Already have an account?{' '}
                    <Link to="/login" className="text-accent-purple hover:text-white transition-colors">
                        Sign In
                    </Link>
                </div>
            </div>
        </div>
    );
};

export default SignUp;
