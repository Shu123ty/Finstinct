import React from 'react';
import { leaderboardData } from '../data/leaderboard';
import { useGameStore } from '../store/useGameStore';
import { Trophy, Medal } from 'lucide-react';
import { cn } from '../lib/utils';

const Leaderboard = () => {
    const { netWorth } = useGameStore();

    // Add current player to leaderboard and sort
    const currentPlayer = { id: 'player', name: 'You', netWorth: netWorth, badge: 'Rookie', isMe: true };
    const allPlayers = [...leaderboardData, currentPlayer].sort((a, b) => b.netWorth - a.netWorth);

    return (
        <div className="p-6 md:p-10 max-w-4xl mx-auto">
            <div className="text-center mb-10">
                <h1 className="text-3xl font-bold mb-2">Global Leaderboard</h1>
                <p className="text-gray-400">See where you stand among the financial elite.</p>
            </div>

            <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden backdrop-blur-sm">
                <div className="grid grid-cols-12 gap-4 p-4 border-b border-white/10 text-gray-400 font-medium text-sm uppercase tracking-wider">
                    <div className="col-span-2 text-center">Rank</div>
                    <div className="col-span-6">Player</div>
                    <div className="col-span-4 text-right">Net Worth</div>
                </div>

                {allPlayers.map((player, index) => (
                    <div
                        key={player.id}
                        className={cn(
                            "grid grid-cols-12 gap-4 p-4 items-center border-b border-white/5 last:border-0 transition-colors",
                            player.isMe ? "bg-accent-purple/10 border-l-4 border-l-accent-purple" : "hover:bg-white/5"
                        )}
                    >
                        <div className="col-span-2 flex justify-center">
                            {index === 0 && <Trophy className="text-yellow-400" size={24} />}
                            {index === 1 && <Medal className="text-gray-300" size={24} />}
                            {index === 2 && <Medal className="text-amber-600" size={24} />}
                            {index > 2 && <span className="text-xl font-bold text-gray-500">#{index + 1}</span>}
                        </div>

                        <div className="col-span-6">
                            <div className="font-bold text-lg flex items-center gap-2">
                                {player.name}
                                {player.isMe && <span className="text-xs bg-accent-purple px-2 py-0.5 rounded text-white">YOU</span>}
                            </div>
                            <div className="text-xs text-gray-500">{player.badge}</div>
                        </div>

                        <div className="col-span-4 text-right font-mono text-lg text-accent-green">
                            ₹{player.netWorth.toLocaleString()}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default Leaderboard;
