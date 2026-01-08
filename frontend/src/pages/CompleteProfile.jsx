import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { db } from '../services/db';
import { AtSign, Loader2, ArrowRight } from 'lucide-react';

const CompleteProfile = () => {
    const { user, profile, signOut } = useAuth();
    const navigate = useNavigate();

    const [username, setUsername] = useState('');
    const [usernameStatus, setUsernameStatus] = useState(null);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (!user) navigate('/login');
        // If they already have a valid username, skip
        if (profile?.username && profile.username.length > 3) {
            navigate('/');
        }
    }, [user, profile, navigate]);

    // Check availability
    useEffect(() => {
        const check = async () => {
            if (username.length < 3) return;
            setUsernameStatus('checking');
            const avail = await db.checkUsernameAvailable(username);
            setUsernameStatus(avail ? 'available' : 'taken');
        };
        const timer = setTimeout(check, 500);
        return () => clearTimeout(timer);
    }, [username]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (usernameStatus !== 'available') return;

        setLoading(true);
        try {
            // Use upsert to handle cases where the profile row might be missing completely
            await db.upsertProfile({
                id: user.id,
                username: username,
                email: user.email,
                full_name: user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'User',
            });
            // Force reload to ensure AuthContext picks up the new profile
            window.location.href = '/';
        } catch (err) {
            console.error(err);
            setLoading(false);
            // Show error in UI
            setUsernameStatus('error');
            alert("Failed to save profile. Please check console or try again.");
        } finally {
            // setLoading(false); // Handled in catch or reload
        }
    };

    return (
        <div className="min-h-screen bg-black text-white flex items-center justify-center p-4">
            <div className="w-full max-w-md bg-white/5 border border-white/10 p-8 rounded-2xl shadow-2xl animate-in zoom-in-95 duration-300">
                <div className="text-center mb-8">
                    <h1 className="text-2xl font-bold">One Last Step</h1>
                    <p className="text-gray-400 mt-2">Choose a unique username to complete your profile.</p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="relative">
                        <AtSign className="absolute left-3 top-3 text-gray-500" size={18} />
                        <input
                            type="text"
                            placeholder="username"
                            className={`w-full bg-black/20 border border-white/10 rounded-xl px-10 py-3 text-sm focus:outline-none transition-colors ${usernameStatus === 'available' ? 'border-green-500/50' :
                                usernameStatus === 'taken' ? 'border-red-500/50' : ''
                                }`}
                            value={username}
                            onChange={(e) => {
                                const val = e.target.value.replace(/[^a-zA-Z0-9_]/g, '').toLowerCase();
                                setUsername(val);
                            }}
                            required
                        />
                        {usernameStatus === 'checking' && <Loader2 size={16} className="absolute right-3 top-3 animate-spin text-gray-500" />}
                    </div>

                    <button
                        type="submit"
                        disabled={loading || usernameStatus !== 'available'}
                        className="w-full bg-accent-green text-black font-bold py-3 rounded-xl transition-all hover:bg-accent-green/90 disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                        {loading ? <Loader2 className="animate-spin" /> : <>Finish Setup <ArrowRight size={18} /></>}
                    </button>
                </form>

                <div className="mt-6 pt-6 border-t border-white/10 text-center">
                    <button
                        onClick={async () => {
                            await signOut();
                            window.location.href = '/login';
                        }}
                        className="text-xs text-gray-500 hover:text-red-500 transition-colors"
                    >
                        Cancel & Logout
                    </button>
                </div>
            </div>
        </div>
    );
};

export default CompleteProfile;
