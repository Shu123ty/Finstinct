import React from 'react';
import { motion } from 'framer-motion';
import { cn } from '../lib/utils';

const StatCard = ({ title, value, icon: Icon, trend, color = "purple", delay = 0 }) => {
    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay, duration: 0.4 }}
            className="relative overflow-hidden bg-white/5 border border-white/10 rounded-2xl p-5 backdrop-blur-sm hover:border-white/20 transition-colors group"
        >
            <div className={cn(
                "absolute top-0 right-0 w-24 h-24 rounded-full blur-3xl opacity-10 -mr-10 -mt-10 transition-opacity group-hover:opacity-20",
                color === "green" && "bg-accent-green",
                color === "red" && "bg-accent-red",
                color === "purple" && "bg-accent-purple",
                color === "blue" && "bg-blue-500"
            )} />

            <div className="flex justify-between items-start mb-4">
                <div className="p-2 rounded-lg bg-white/5 text-gray-300">
                    <Icon size={20} />
                </div>
                {trend && (
                    <div className={cn(
                        "flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-full bg-white/5",
                        trend > 0 ? "text-accent-green" : "text-accent-red"
                    )}>
                        {trend > 0 ? "+" : ""}{trend}%
                    </div>
                )}
            </div>

            <div className="space-y-1">
                <h3 className="text-sm text-gray-400 font-medium">{title}</h3>
                <div className="text-2xl font-bold text-white tracking-tight">
                    {value}
                </div>
            </div>
        </motion.div>
    );
};

export default StatCard;
