import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, TrendingUp, Gamepad2, Trophy, User, Sparkles, Briefcase } from 'lucide-react';
import { cn } from '../lib/utils';

const Navbar = () => {
    const location = useLocation();

    const navItems = [
        { path: '/', icon: Home, label: 'Dashboard' },
        { path: '/scenarios', icon: Gamepad2, label: 'Play' },
        { path: '/market', icon: TrendingUp, label: 'Market' },
        { path: '/portfolio', icon: Briefcase, label: 'Portfolio' },
        { path: '/mentor', icon: Sparkles, label: 'AI Mentor' },
        { path: '/leaderboard', icon: Trophy, label: 'Rank' },
        { path: '/profile', icon: User, label: 'Profile' },
    ];

    return (
        <>
            {/* Desktop Sidebar - Collapsed by default, expands on hover */}
            <nav
                className="hidden md:flex flex-col h-screen fixed left-0 top-0 bg-black/80 backdrop-blur-xl border-r border-white/10 transition-all duration-300 z-50 overflow-hidden w-20 hover:w-64 group"
            >
                <div className="p-6 flex items-center gap-3 mb-6">
                    <div className="w-8 h-8 flex-shrink-0 bg-accent-green rounded-lg flex items-center justify-center font-bold text-black cursor-default">F</div>
                    <h1 className="text-2xl font-bold tracking-tighter text-white opacity-0 group-hover:opacity-100 transition-opacity duration-300 whitespace-nowrap">Finstinct</h1>
                </div>

                <div className="flex flex-col gap-2 px-3">
                    {navItems.map((item) => (
                        <Link
                            key={item.path}
                            to={item.path}
                            className={cn(
                                "flex items-center gap-4 px-3 py-3 rounded-xl transition-all duration-200 relative",
                                location.pathname === item.path
                                    ? "bg-accent-purple/20 text-accent-purple border border-accent-purple/20"
                                    : "text-gray-400 hover:bg-white/5 hover:text-white"
                            )}
                        >
                            <item.icon size={24} className={cn(
                                "flex-shrink-0 transition-transform",
                                location.pathname === item.path && "animate-pulse"
                            )} />
                            <span className="font-medium opacity-0 group-hover:opacity-100 transition-opacity duration-300 whitespace-nowrap delay-75">
                                {item.label}
                            </span>
                        </Link>
                    ))}
                </div>
            </nav>

            {/* Mobile Bottom Bar */}
            <nav className="md:hidden fixed bottom-0 left-0 w-full bg-black/80 backdrop-blur-xl border-t border-white/10 px-6 py-4 z-40 flex justify-between items-center">
                {navItems.map((item) => (
                    <Link
                        key={item.path}
                        to={item.path}
                        className={cn(
                            "flex flex-col items-center gap-1 transition-colors",
                            location.pathname === item.path ? "text-accent-purple" : "text-gray-500"
                        )}
                    >
                        <item.icon size={24} />
                        <span className="text-[10px] font-medium">{item.label}</span>
                    </Link>
                ))}
            </nav>
        </>
    );
};

export default Navbar;
