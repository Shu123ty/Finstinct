import React from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2 } from 'lucide-react';

const SimulationCard = ({ scenario, onChoice }) => {
    return (
        <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="w-full max-w-2xl mx-auto bg-white/5 border border-white/10 rounded-3xl overflow-hidden backdrop-blur-md shadow-2xl"
        >
            <div className="p-8 md:p-10 text-center space-y-6">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-accent-purple/20 text-accent-purple mb-4">
                    <span className="text-3xl">💡</span>
                </div>

                <h2 className="text-3xl md:text-4xl font-bold text-white">{scenario.title}</h2>
                <p className="text-lg text-gray-300 leading-relaxed">{scenario.description}</p>

                <div className="grid gap-4 mt-8">
                    {scenario.choices.map((choice, index) => (
                        <button
                            key={index}
                            onClick={() => onChoice(choice)}
                            className="group relative p-6 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 hover:border-accent-purple/50 transition-all text-left flex items-center justify-between"
                        >
                            <span className="text-lg font-medium group-hover:text-accent-purple transition-colors">
                                {choice.text}
                            </span>
                            <CheckCircle2 className="opacity-0 group-hover:opacity-100 text-accent-purple transition-opacity" />
                        </button>
                    ))}
                </div>
            </div>

            <div className="bg-white/5 p-4 text-center text-sm text-gray-500 border-t border-white/5">
                Reward: +{scenario.rewardXp} XP
            </div>
        </motion.div>
    );
};

export default SimulationCard;
