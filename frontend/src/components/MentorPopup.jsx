import React from 'react';
import { X, Sparkles, AlertTriangle, ExternalLink } from 'lucide-react';
import { cn } from '../lib/utils';

const MentorPopup = ({ isOpen, onClose, content, isLoading }) => {
    if (!isOpen) return null;

    // Helper to format boldness/headers if needed
    const formatContent = (text) => {
        if (!text) return "";
        return text.split('\n').map((line, i) => {
            if (line.trim().startsWith('**')) {
                return <h4 key={i} className="text-xl font-bold text-accent-green mb-2">{line.replace(/\*\*/g, '')}</h4>;
            }
            return <p key={i} className="text-gray-300 mb-3 last:mb-0 leading-relaxed">{line}</p>;
        });
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
            {/* Backdrop */}
            <div
                className="absolute inset-0 bg-black/80 backdrop-blur-md animate-in fade-in duration-300"
                onClick={onClose}
            />

            {/* Modal */}
            <div className="relative w-full max-w-lg bg-[#0F172A] border border-white/10 rounded-2xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300">

                {/* Header Decoration */}
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-accent-purple via-accent-green to-accent-purple" />

                <div className="p-6">
                    <div className="flex justify-between items-start mb-6">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-accent-green/20 rounded-lg">
                                <Sparkles className="text-accent-green w-6 h-6" />
                            </div>
                            <div>
                                <h2 className="text-2xl font-bold text-white tracking-tight">Mentor's Take</h2>
                                <p className="text-xs text-gray-500 uppercase tracking-widest font-bold">Post-Trade Analysis</p>
                            </div>
                        </div>
                        <button
                            onClick={onClose}
                            className="p-2 hover:bg-white/5 rounded-full transition-colors group"
                        >
                            <X className="text-gray-400 group-hover:text-white" size={20} />
                        </button>
                    </div>

                    <div className="min-h-[120px]">
                        {isLoading ? (
                            <div className="flex flex-col items-center justify-center py-10 space-y-4">
                                <div className="w-12 h-12 border-4 border-accent-purple/20 border-t-accent-purple rounded-full animate-spin" />
                                <p className="text-sm text-gray-400 animate-pulse">Consulting the mentor...</p>
                            </div>
                        ) : (
                            <div className="prose prose-invert max-w-none">
                                {formatContent(content)}
                            </div>
                        )}
                    </div>

                    {/* Disclaimer */}
                    <div className="mt-8 flex items-start gap-3 p-4 bg-white/5 rounded-xl border border-white/5">
                        <AlertTriangle className="text-yellow-500/50 w-5 h-5 shrink-0 mt-0.5" />
                        <div className="space-y-1">
                            <p className="text-[10px] text-gray-500 leading-tight">
                                <span className="font-bold text-gray-400 uppercase mr-1">Educational simulation only.</span>
                                This analysis is for educational purposes and does not constitute financial advice.
                                Real markets carry significant risk.
                            </p>
                        </div>
                    </div>

                    <button
                        onClick={onClose}
                        className="w-full mt-6 py-4 bg-white/10 hover:bg-white/20 text-white font-bold rounded-xl transition-all border border-white/5 hover:border-white/10"
                    >
                        Got it, thanks!
                    </button>
                </div>
            </div>
        </div>
    );
};

export default MentorPopup;
