import React from 'react';
import { motion } from 'framer-motion';
import { Check, X } from 'lucide-react';
import { api } from '../lib/api';

const SubscriptionModal = ({ isOpen, onClose }) => {
    if (!isOpen) return null;

    const handleUpgrade = async () => {
        try {
            const { url } = await api.post('/billing/create-checkout-session', {});
            if (url) window.location.href = url;
        } catch (err) {
            console.error("Upgrade failed", err);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
            <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-[#0B0F14] border border-accent-purple/30 rounded-2xl max-w-md w-full overflow-hidden shadow-2xl"
            >
                <div className="p-6 text-center border-b border-white/10">
                    <h2 className="text-2xl font-bold text-white mb-2">Upgrade to Pro 🚀</h2>
                    <p className="text-gray-400">Unlock the full potential of your financial journey.</p>
                </div>

                <div className="p-6 space-y-4">
                    <div className="flex items-center gap-3">
                        <div className="p-1 rounded-full bg-accent-green/20 text-accent-green"><Check size={16} /></div>
                        <span className="text-gray-200">Unlimited Scenarios</span>
                    </div>
                    <div className="flex items-center gap-3">
                        <div className="p-1 rounded-full bg-accent-green/20 text-accent-green"><Check size={16} /></div>
                        <span className="text-gray-200">Advanced Analytics</span>
                    </div>
                    <div className="flex items-center gap-3">
                        <div className="p-1 rounded-full bg-accent-green/20 text-accent-green"><Check size={16} /></div>
                        <span className="text-gray-200">Real-time Market Data</span>
                    </div>
                    <div className="flex items-center gap-3">
                        <div className="p-1 rounded-full bg-accent-green/20 text-accent-green"><Check size={16} /></div>
                        <span className="text-gray-200">Priority Support</span>
                    </div>
                </div>

                <div className="p-6 bg-white/5 border-t border-white/10">
                    <button
                        onClick={handleUpgrade}
                        className="w-full py-3 rounded-xl bg-accent-purple hover:bg-accent-purple/90 text-white font-bold transition-all shadow-lg shadow-accent-purple/20"
                    >
                        Upgrade for $9/mo
                    </button>
                    <button
                        onClick={onClose}
                        className="w-full mt-3 py-2 text-sm text-gray-500 hover:text-white transition-colors"
                    >
                        Maybe Later
                    </button>
                </div>
            </motion.div>
        </div>
    );
};

export default SubscriptionModal;
