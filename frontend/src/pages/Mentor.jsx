import React, { useState, useEffect, useRef } from 'react';
import { Send, Bot, User, Sparkles } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import { aiService } from '../services/aiService';
import { marketAssets } from '../data/market';
import { cn } from '../lib/utils'; // Assuming this exists as seen in Navbar

const Mentor = () => {
    const { level, portfolio, history } = useGameStore();
    const [messages, setMessages] = useState([
        {
            role: 'ai',
            content: "Hi! I'm your AI Mentor. I can help you understand trading concepts, analyze your portfolio strategy, or explain market terms. What's on your mind?"
        }
    ]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const messagesEndRef = useRef(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const calculateMarketTrend = () => {
        const up = marketAssets.filter(a => a.isPositive).length;
        const down = marketAssets.length - up;
        if (up > down) return "Bullish";
        if (down > up) return "Bearish";
        return "Neutral";
    };

    const handleSend = async (e) => {
        e.preventDefault();
        if (!input.trim() || isLoading) return;

        const userMessage = input.trim();
        setMessages(prev => [...prev, { role: 'user', content: userMessage }]);
        setInput('');
        setIsLoading(true);

        try {
            const context = {
                level,
                portfolio,
                recentTrades: history, // Assuming history is array of transactions
                marketTrend: calculateMarketTrend()
            };

            const response = await aiService.sendMessage(userMessage, context);
            setMessages(prev => [...prev, { role: 'ai', content: response.reply }]);
        } catch (error) {
            console.error("Mentor Error:", error);
            setMessages(prev => [...prev, { role: 'ai', content: error.message || "Sorry, I'm having trouble connecting to the markets right now. Please try again later." }]);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="p-6 md:p-8 max-w-5xl mx-auto h-[calc(100vh-2rem)] flex flex-col">
            <div className="flex items-center gap-3 mb-6">
                <div className="p-3 bg-accent-purple/20 rounded-xl">
                    <Sparkles className="text-accent-purple w-6 h-6" />
                </div>
                <div>
                    <h1 className="text-3xl font-bold">AI Mentor</h1>
                    <p className="text-gray-400">Your personal financial guide</p>
                </div>
            </div>

            {/* Chat Container */}
            <div className="flex-1 bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl overflow-hidden flex flex-col shadow-2xl">

                {/* Messages Area */}
                <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6 scrollbar-thin scrollbar-thumb-white/10 hover:scrollbar-thumb-white/20">
                    {messages.map((msg, idx) => (
                        <div key={idx} className={cn(
                            "flex gap-4 max-w-3xl",
                            msg.role === 'user' ? "ml-auto flex-row-reverse" : "mr-auto"
                        )}>
                            <div className={cn(
                                "w-10 h-10 rounded-full flex items-center justify-center shrink-0 shadow-lg",
                                msg.role === 'user' ? "bg-accent-green text-black" : "bg-accent-purple text-white"
                            )}>
                                {msg.role === 'user' ? <User size={20} /> : <Bot size={20} />}
                            </div>

                            <div className={cn(
                                "p-4 rounded-2xl text-sm md:text-base leading-relaxed animate-in fade-in slide-in-from-bottom-2",
                                msg.role === 'user'
                                    ? "bg-accent-green/10 border border-accent-green/20 text-green-100 rounded-tr-none"
                                    : "bg-white/10 border border-white/10 text-gray-100 rounded-tl-none"
                            )}>
                                {msg.content}
                            </div>
                        </div>
                    ))}

                    {isLoading && (
                        <div className="flex gap-4 max-w-3xl mr-auto">
                            <div className="w-10 h-10 rounded-full bg-accent-purple flex items-center justify-center shrink-0">
                                <Bot size={20} />
                            </div>
                            <div className="p-4 rounded-2xl bg-white/10 border border-white/10 rounded-tl-none flex items-center gap-2">
                                <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce [animation-delay:-0.3s]"></span>
                                <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce [animation-delay:-0.15s]"></span>
                                <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></span>
                            </div>
                        </div>
                    )}
                    <div ref={messagesEndRef} />
                </div>

                {/* Input Area */}
                <div className="p-4 bg-black/20 border-t border-white/10">
                    <form onSubmit={handleSend} className="relative max-w-4xl mx-auto flex gap-3">
                        <input
                            type="text"
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            placeholder="Ask about stocks, strategy, or concepts..."
                            className="flex-1 bg-white/5 border border-white/10 rounded-xl px-5 py-4 focus:outline-none focus:border-accent-purple/50 focus:bg-white/10 transition-all placeholder:text-gray-600"
                            disabled={isLoading}
                        />
                        <button
                            type="submit"
                            disabled={!input.trim() || isLoading}
                            className="bg-accent-purple hover:bg-accent-purple/80 disabled:opacity-50 disabled:cursor-not-allowed text-white px-6 py-4 rounded-xl font-medium transition-all flex items-center gap-2 shadow-lg shadow-accent-purple/20 hover:shadow-accent-purple/40"
                        >
                            <Send size={20} />
                            <span className="hidden md:inline">Send</span>
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default Mentor;
