import React, { useState } from 'react';
import { useGameStore } from '../store/useGameStore';
import { useToastStore } from '../store/useToastStore';
import { Wallet, Briefcase, AlertCircle, Sparkles } from 'lucide-react';
import MentorPopup from './MentorPopup';
import { aiService } from '../services/aiService';

const TradePanel = ({ stock }) => {
    const { cash, portfolio, buyAsset, sellAsset } = useGameStore();
    const { addToast } = useToastStore();

    const [quantity, setQuantity] = useState(1);
    const [mode, setMode] = useState('buy'); // 'buy' or 'sell'
    const [feedback, setFeedback] = useState(null);
    const [isMentorOpen, setIsMentorOpen] = useState(false);
    const [mentorContent, setMentorContent] = useState('');
    const [isMentorLoading, setIsMentorLoading] = useState(false);
    const { level, netWorth, history } = useGameStore();

    // Safety check for portfolio
    const safePortfolio = portfolio || {};
    const holdings = safePortfolio[stock.id] || safePortfolio[stock.symbol] || 0;

    // Safety checks for logic
    const safePrice = Number(stock.price) || 0;
    const safeQty = Number(quantity) || 0;
    const totalCost = (safePrice * safeQty).toFixed(2);

    // Safety check for cash
    const safeCash = Number(cash) || 0;

    const canBuy = safeCash >= Number(totalCost);
    const canSell = holdings >= safeQty;

    const handleExecute = async () => {
        if (!stock || !stock.symbol) {
            addToast("Invalid Asset Data", 'error');
            return;
        }
        if (mode === 'buy') {
            if (!canBuy) return;
            await buyAsset({
                id: stock.symbol, // Use symbol as ID for US stocks
                symbol: stock.symbol,
                name: stock.name,
                price: stock.price,
                type: 'stock'
            }, Number(quantity), Number(totalCost));

            addToast(`Purchased ${quantity} shares of ${stock.symbol}`, 'success');
            setFeedback("Investing in individual stocks carries risk. Diversification is key!");
        } else {
            if (!canSell) return;
            await sellAsset({
                id: stock.symbol,
                symbol: stock.symbol,
                price: stock.price,
                type: 'stock'
            }, Number(quantity), Number(totalCost));

            addToast(`Sold ${quantity} shares of ${stock.symbol}`, 'success');
            setFeedback("Selling locks in your gains or losses. Be mindful of tax implications (IRL)!");
        }

        // --- MENTOR TRIGGER LOGIC ---
        const tradeValue = Number(totalCost);
        const percentOfNetWorth = (tradeValue / netWorth) * 100;
        const marketVolatility = stock.change.includes('5') || stock.change.includes('1') ? 'High' : 'Low';
        const isFirstFive = (history || []).length < 5;
        const isLoss = mode === 'sell' && stock.change.startsWith('-'); // Simplified loss detection

        if (isFirstFive || percentOfNetWorth > 10 || marketVolatility === 'High' || isLoss) {
            triggerMentorAnalysis({
                action: mode.toUpperCase(),
                symbol: stock.symbol,
                quantity: Number(quantity),
                price: stock.price,
                tradeValue,
                percentOfNetWorth: percentOfNetWorth.toFixed(2),
                portfolioExposure: percentOfNetWorth > 20 ? 'High' : percentOfNetWorth > 10 ? 'Medium' : 'Low',
                marketVolatility,
                isLoss,
                level
            });
        }

        // Reset feedback after 5s
        setTimeout(() => setFeedback(null), 5000);
    };

    const triggerMentorAnalysis = async (tradeContext) => {
        setIsMentorOpen(true);
        setIsMentorLoading(true);
        try {
            const response = await aiService.analyzeTrade(tradeContext);
            setMentorContent(response.reply);
        } catch (err) {
            console.error("Mentor trigger error", err);
            setMentorContent("I had some trouble analyzing that trade, but keep focusing on your long-term strategy!");
        } finally {
            setIsMentorLoading(false);
        }
    };

    return (
        <div className="bg-[#0B0F14] border border-white/10 rounded-xl p-6">
            <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
                Trade {stock.symbol}
                {holdings > 0 && <span className="text-xs bg-accent-purple/20 text-accent-purple px-2 py-1 rounded">Holdings: {holdings}</span>}
            </h3>

            {/* Mode Switch */}
            <div className="flex bg-white/5 rounded-lg p-1 mb-6">
                <button
                    onClick={() => setMode('buy')}
                    className={`flex-1 py-2 rounded-md font-bold text-sm transition-all ${mode === 'buy' ? 'bg-accent-green text-black' : 'text-gray-400 hover:text-white'}`}
                >
                    Buy
                </button>
                <button
                    onClick={() => setMode('sell')}
                    className={`flex-1 py-2 rounded-md font-bold text-sm transition-all ${mode === 'sell' ? 'bg-accent-red text-white' : 'text-gray-400 hover:text-white'}`}
                >
                    Sell
                </button>
            </div>

            {/* Inputs */}
            <div className="space-y-4 mb-6">
                <div>
                    <label className="text-xs text-gray-400 uppercase font-bold">Quantity</label>
                    <input
                        type="number"
                        min="1"
                        value={quantity}
                        onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                        className="w-full bg-transparent border-b border-white/20 py-2 text-lg font-mono focus:border-accent-purple focus:outline-none"
                    />
                </div>

                <div className="flex justify-between items-center text-sm">
                    <span className="text-gray-400">Market Price</span>
                    <span className="font-mono">${stock.price.toFixed(2)}</span>
                </div>

                <div className="flex justify-between items-center text-sm font-bold border-t border-white/10 pt-3">
                    <span>Est. {mode === 'buy' ? 'Cost' : 'Credit'}</span>
                    <span className="font-mono text-lg">${Number(totalCost).toLocaleString()}</span>
                </div>

                {mode === 'buy' ? (
                    <div className="flex justify-between items-center text-xs text-gray-400">
                        <span className="flex items-center gap-1"><Wallet size={12} /> Buying Power</span>
                        <span className={canBuy ? 'text-accent-green' : 'text-accent-red'}>${cash.toLocaleString()}</span>
                    </div>
                ) : (
                    <div className="flex justify-between items-center text-xs text-gray-400">
                        <span className="flex items-center gap-1"><Briefcase size={12} /> Available Shares</span>
                        <span className={canSell ? 'text-white' : 'text-accent-red'}>{holdings}</span>
                    </div>
                )}
            </div>

            {/* Action */}
            <button
                onClick={handleExecute}
                disabled={mode === 'buy' ? !canBuy : !canSell}
                className={`w-full py-4 rounded-xl font-bold text-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed
                    ${mode === 'buy'
                        ? 'bg-accent-green hover:bg-accent-green/80 text-black'
                        : 'bg-accent-red hover:bg-accent-red/80 text-white'}`}
            >
                {mode === 'buy' ? 'SUBMIT BUY ORDER' : 'SUBMIT SELL ORDER'}
            </button>

            {/* Feedback / Educational Tip */}
            {feedback && (
                <div className="mt-4 p-3 bg-accent-purple/10 border border-accent-purple/20 rounded-lg text-xs text-accent-purple flex gap-2 items-start">
                    <AlertCircle size={16} className="shrink-0 mt-0.5" />
                    <p>{feedback}</p>
                </div>
            )}

            <MentorPopup
                isOpen={isMentorOpen}
                onClose={() => setIsMentorOpen(false)}
                content={mentorContent}
                isLoading={isMentorLoading}
            />
        </div>
    );
};

export default TradePanel;
