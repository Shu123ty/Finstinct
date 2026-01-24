import React from 'react';
import { useGameStore } from '../store/useGameStore';
import { useAuth } from '../context/AuthContext';
import { User, History, Trash2, LogOut } from 'lucide-react';
import { db } from '../services/db';
import { supabase } from '../lib/supabase';

const Profile = () => {
    const { history, resetGame, netWorth, level, xp } = useGameStore();
    const { signOut, user, profile } = useAuth();

    // Edit State
    const [isEditing, setIsEditing] = React.useState(false);
    const [newName, setNewName] = React.useState(profile?.full_name || '');

    const saveProfile = async () => {
        if (!newName.trim()) return;
        try {
            await db.updateProfile(user.id, { full_name: newName });
            window.location.reload(); // Simple reload to refresh context
        } catch (e) {
            console.error(e);
            alert("Failed to update profile");
        }
    };

    const handleReset = () => {
        if (confirm("Are you sure you want to reset your progress? This cannot be undone.")) {
            resetGame();
            window.location.reload();
        }
    };

    const handleLogout = async () => {
        await signOut();
    };



    return (
        <div className="p-6 md:p-10 max-w-4xl mx-auto space-y-8">
            <h1 className="text-3xl font-bold">Player Profile</h1>

            <div className="bg-white/5 border border-white/10 rounded-2xl p-8 flex flex-col md:flex-row items-center gap-8">
                <div className="w-24 h-24 bg-accent-purple rounded-full flex items-center justify-center text-4xl font-bold text-white shadow-lg shadow-accent-purple/20">
                    {profile?.full_name?.[0]?.toUpperCase() || user?.email?.[0]?.toUpperCase()}
                </div>

                <div className="flex-1 space-y-4 w-full text-center md:text-left">
                    <div>
                        <label className="text-xs text-gray-500 uppercase tracking-widest font-bold mb-1 block">Full Name</label>
                        {isEditing ? (
                            <div className="flex gap-2 justify-center md:justify-start">
                                <input
                                    className="bg-black/40 border border-white/20 rounded px-3 py-1 text-white focus:border-accent-purple outline-none"
                                    value={newName}
                                    onChange={e => setNewName(e.target.value)}
                                />
                                <button onClick={saveProfile} className="bg-accent-green text-black px-3 py-1 rounded font-bold text-sm">Save</button>
                                <button onClick={() => setIsEditing(false)} className="text-gray-400 text-sm hover:text-white">Cancel</button>
                            </div>
                        ) : (
                            <div className="flex items-center gap-3 justify-center md:justify-start group">
                                <h2 className="text-3xl font-bold">{profile?.full_name || 'User'}</h2>
                                <button onClick={() => { setNewName(profile?.full_name); setIsEditing(true); }} className="text-xs text-gray-500 hover:text-accent-purple opacity-0 group-hover:opacity-100 transition-opacity">Edit</button>
                            </div>
                        )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="text-xs text-gray-500 uppercase tracking-widest font-bold mb-1 block">Username</label>
                            <p className="font-mono text-gray-300">@{profile?.username || '---'}</p>
                        </div>
                        <div>
                            <label className="text-xs text-gray-500 uppercase tracking-widest font-bold mb-1 block">Email</label>
                            <p className="font-mono text-gray-300">{user?.email}</p>
                        </div>
                    </div>

                    <div className="pt-4 border-t border-white/5 flex gap-6 justify-center md:justify-start text-sm">
                        <div>
                            <span className="text-gray-500">Level</span>
                            <span className="ml-2 font-bold text-accent-purple">{level}</span>
                        </div>
                        <div>
                            <span className="text-gray-500">XP</span>
                            <span className="ml-2 font-bold text-white">{xp}</span>
                        </div>
                        <div>
                            <span className="text-gray-500">Net Worth</span>
                            <span className="ml-2 font-bold text-accent-green">₹{netWorth.toLocaleString()}</span>
                        </div>
                    </div>
                </div>
            </div>

            <div>
                <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
                    <History size={20} />
                    Transaction History
                </h3>
                <div className="space-y-3">
                    {history.length === 0 ? (
                        <p className="text-gray-500 italic">No history yet. Start playing!</p>
                    ) : (
                        history.map((item, index) => (
                            <div key={index} className="bg-white/5 p-4 rounded-xl border border-white/5 flex justify-between items-start">
                                <div>
                                    <div className="font-bold text-white">{item.scenario}</div>
                                    <div className="text-sm text-gray-400">{item.choice}</div>
                                    <div className="text-xs text-gray-500 mt-1">{item.feedback}</div>
                                </div>
                                <div className="text-xs font-mono bg-white/10 px-2 py-1 rounded">Week {item.week}</div>
                            </div>
                        ))
                    )}
                </div>
            </div>

            <div className="pt-8 border-t border-white/10 flex flex-wrap gap-4">
                <button
                    onClick={handleLogout}
                    className="flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 rounded-lg transition-colors text-white"
                >
                    <LogOut size={18} />
                    Logout
                </button>

                <button
                    onClick={handleReset}
                    className="flex items-center gap-2 px-4 py-2 bg-yellow-500/10 text-yellow-500 hover:bg-yellow-500/20 rounded-lg transition-colors"
                >
                    <Trash2 size={18} />
                    Reset Game Progress
                </button>


            </div>
        </div>
    );
};

export default Profile;
