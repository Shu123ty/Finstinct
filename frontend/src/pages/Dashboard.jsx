import React from 'react';
import { useGameStore } from '../store/useGameStore';
import StatCard from '../components/StatCard';
import { Wallet, TrendingUp, Brain, Calendar, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';

import { marketService } from '../services/marketService';

const Dashboard = () => {
    const { netWorth, cash, stocksValue, cryptoValue, xp, level, week, recalculateNetWorth } = useGameStore();

    // Subscribe to live prices to update Net Worth
    React.useEffect(() => {
        // Immediate fetch
        const currentRec = marketService.getStocks();
        if (currentRec.length > 0) recalculateNetWorth(currentRec);

        const unsub = marketService.subscribeToMarket((stocks) => {
            recalculateNetWorth(stocks);
        });
        return () => unsub();
    }, []);

    const formatCurrency = (val) =>
        new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(val);

    // Calculate portfolio percentages for the conic gradient
    const total = netWorth || 1; // avoid div by 0
    const cashPct = (cash / total) * 100;
    const stocksPct = (stocksValue / total) * 100;
    const cryptoPct = (cryptoValue / total) * 100;

    // Conic gradient string
    // Cash (Purple) -> Stocks (Green) -> Crypto (Red/Orange)
    const gradient = `conic-gradient(
    #7C7CFF 0% ${cashPct}%, 
    #00FF9C ${cashPct}% ${cashPct + stocksPct}%, 
    #FF4D4D ${cashPct + stocksPct}% 100%
  )`;

    return (
        <div className="p-6 pb-24 md:p-10 space-y-8 max-w-7xl mx-auto">
            {/* Header */}
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-3xl font-bold text-white">Dashboard</h1>
                    <p className="text-gray-400">Welcome back, Player 1</p>
                </div>
                <div className="flex items-center gap-2 px-4 py-2 bg-white/5 rounded-full border border-white/10">
                    <Calendar size={16} className="text-accent-purple" />
                    <span className="text-sm font-medium">Week {week}</span>
                </div>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <StatCard
                    title="Net Worth"
                    value={formatCurrency(netWorth)}
                    icon={Wallet}
                    color="green"
                    delay={0.1}
                />
                <StatCard
                    title="Cash Balance"
                    value={formatCurrency(cash)}
                    icon={Wallet}
                    color="purple"
                    delay={0.2}
                />
                <StatCard
                    title="Portfolio Value"
                    value={formatCurrency(stocksValue + cryptoValue)}
                    icon={TrendingUp}
                    color="blue"
                    delay={0.3}
                />

            </div>

            {/* Main Content Area */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

                {/* Portfolio Chart */}
                <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.5 }}
                    className="lg:col-span-2 bg-white/5 border border-white/10 rounded-2xl p-6 backdrop-blur-sm"
                >
                    <h2 className="text-xl font-bold mb-6">Portfolio Breakdown</h2>
                    <div className="flex flex-col md:flex-row items-center gap-8">
                        {/* Donut Chart */}
                        <div className="relative w-48 h-48 rounded-full" style={{ background: gradient }}>
                            <div className="absolute inset-2 bg-[#0B0F14] rounded-full flex items-center justify-center flex-col">
                                <span className="text-gray-400 text-xs uppercase tracking-wider">Total Assets</span>
                                <span className="text-xl font-bold text-white">{formatCurrency(netWorth)}</span>
                            </div>
                        </div>

                        {/* Legend */}
                        <div className="space-y-4 flex-1 w-full">
                            <div className="flex items-center justify-between p-3 rounded-lg bg-white/5">
                                <div className="flex items-center gap-3">
                                    <div className="w-3 h-3 rounded-full bg-accent-purple" />
                                    <span className="font-medium">Cash</span>
                                </div>
                                <span className="font-bold">{formatCurrency(cash)}</span>
                            </div>
                            <div className="flex items-center justify-between p-3 rounded-lg bg-white/5">
                                <div className="flex items-center gap-3">
                                    <div className="w-3 h-3 rounded-full bg-accent-green" />
                                    <span className="font-medium">Stocks</span>
                                </div>
                                <span className="font-bold">{formatCurrency(stocksValue)}</span>
                            </div>
                            <div className="flex items-center justify-between p-3 rounded-lg bg-white/5">
                                <div className="flex items-center gap-3">
                                    <div className="w-3 h-3 rounded-full bg-accent-red" />
                                    <span className="font-medium">Crypto</span>
                                </div>
                                <span className="font-bold">{formatCurrency(cryptoValue)}</span>
                            </div>
                        </div>
                    </div>
                </motion.div>

                {/* Action Card */}
                <motion.div
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.6 }}
                    className="bg-gradient-to-br from-accent-purple/20 to-accent-blue/10 border border-accent-purple/30 rounded-2xl p-6 flex flex-col justify-between"
                >
                    <div>
                        <h2 className="text-2xl font-bold text-white mb-2">Next Scenario</h2>
                        <p className="text-gray-300 mb-6">
                            Life is full of choices. Make the right financial decisions to level up your wealth!
                        </p>
                    </div>

                    <Link to="/scenarios" className="group w-full py-4 bg-accent-purple hover:bg-accent-purple/90 text-white font-bold rounded-xl flex items-center justify-center gap-2 transition-all shadow-[0_0_20px_rgba(124,124,255,0.3)] hover:shadow-[0_0_30px_rgba(124,124,255,0.5)]">
                        Play Now
                        <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
                    </Link>
                </motion.div>

            </div>
        </div>
    );
};

export default Dashboard;
