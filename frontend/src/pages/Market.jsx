import React, { useState, useEffect } from 'react';
import { marketService } from '../services/marketService';
import StockList from '../components/StockList';
import StockChart from '../components/StockChart';
import TradePanel from '../components/TradePanel';
import { Activity, RefreshCcw, AlertTriangle, Brain } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { aiService } from '../services/aiService';

const Market = () => {
    // State
    const [stocks, setStocks] = useState([]);
    const [selectedStock, setSelectedStock] = useState(null);
    const [chartData, setChartData] = useState([]);
    const [loadingChart, setLoadingChart] = useState(false);
    const [marketStatus, setMarketStatus] = useState('OPEN');
    const [aiInsight, setAiInsight] = useState(null);
    const [loadingInsight, setLoadingInsight] = useState(false);

    // 1. Initial Load & Subscription
    useEffect(() => {
        // Initial fetch
        const initialData = marketService.getStocks();
        setStocks(initialData);
        // setSelectedStock(initialData[0]); // Don't auto-select, allow full screen list first

        // Subscribe to ticks
        const unsubscribe = marketService.subscribeToMarket((updatedStocks) => {
            setStocks([...updatedStocks]); // Force re-render
        });

        return () => unsubscribe();
    }, []);

    // 2. Fetch Details when selection changes
    useEffect(() => {
        if (!selectedStock) return;

        const loadDetails = async () => {
            setLoadingChart(true);
            const candles = await marketService.fetchStockDetails(selectedStock.symbol);
            setChartData(candles || []);
            setLoadingChart(false);
        };

        const loadInsight = async () => {
            setLoadingInsight(true);
            setAiInsight(null);
            try {
                const data = await aiService.getStockInsight({
                    symbol: selectedStock.symbol,
                    price: selectedStock.price,
                    change: selectedStock.change,
                    sector: selectedStock.sector,
                    volatility: 'Medium' // Mock for now, could calculate
                });
                setAiInsight(data.reply);
            } catch (err) {
                console.error("Insight failed", err);
                setAiInsight("Could not generating insight. Ensure backend is running.");
            } finally {
                setLoadingInsight(false);
            }
        };

        loadDetails();
        // Debounce insight slightly to avoid spamming if user clicks fast
        const timer = setTimeout(loadInsight, 500);
        return () => clearTimeout(timer);
    }, [selectedStock?.symbol]);

    // Helper to get live price for selected stock
    const liveStock = stocks.find(s => s.symbol === selectedStock?.symbol) || selectedStock;


    // Loading check only needed if we INTEND to show detail but can't find data
    if (selectedStock && !liveStock) {
        return (
            <div className="flex items-center justify-center h-[calc(100vh-64px)]">
                <div className="text-center">
                    <RefreshCcw className="animate-spin text-accent-purple mb-4 mx-auto" size={48} />
                    <h2 className="text-xl font-bold">Resyncing Market Data...</h2>
                </div>
            </div>
        );
    }

    // 3. Render
    const isDetailView = !!selectedStock;

    return (
        <div className="h-[calc(100vh-64px)] overflow-hidden w-full p-4 md:p-6">

            {/* VIEW 1: FULL SCREEN LIST */}
            {!isDetailView && (
                <div className="h-full flex flex-col animate-in fade-in slide-in-from-bottom-4">
                    <div className="mb-6">
                        <h1 className="text-3xl font-bold mb-2">Market Screener</h1>
                        <p className="text-gray-400">Discover and analyze market opportunities.</p>
                    </div>
                    <div className="flex-1 overflow-hidden bg-[#0B0F14] rounded-2xl border border-white/10 shadow-2xl">
                        <StockList
                            stocks={stocks}
                            selectedId={null}
                            onSelect={setSelectedStock}
                            className="h-full w-full"
                        />
                    </div>
                </div>
            )}

            {/* VIEW 2: SPLIT DETAIL VIEW */}
            {isDetailView && liveStock && (
                <div className="h-full flex flex-col animate-in zoom-in-95 duration-300">
                    {/* Header with Back Button */}
                    <div className="flex items-center gap-4 mb-4">
                        <button
                            onClick={() => setSelectedStock(null)}
                            className="p-2 hover:bg-white/10 rounded-lg text-gray-400 hover:text-white transition-colors"
                        >
                            ← Back to Screener
                        </button>
                        <div className="h-6 w-px bg-white/10"></div>
                        <h1 className="text-2xl font-bold flex items-center gap-2">
                            {liveStock.name} <span className="text-sm font-normal text-gray-500">Is Open</span>
                        </h1>
                    </div>

                    <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-0">

                        {/* LEFT: CHART & TRADE (8 cols) */}
                        <div className="lg:col-span-8 flex flex-col gap-6 overflow-y-auto pr-2">
                            {/* Chart Card */}
                            <div className="bg-[#0B0F14] border border-white/10 rounded-2xl p-1 shadow-xl relative min-h-[400px] flex-shrink-0">
                                {loadingChart && (
                                    <div className="absolute inset-0 flex items-center justify-center bg-[#0B0F14]/80 z-10 rounded-2xl">
                                        <RefreshCcw className="animate-spin text-accent-purple" size={32} />
                                    </div>
                                )}
                                <div className="absolute top-4 left-4 z-20 pointer-events-none">
                                    <div className="flex items-baseline gap-3 bg-black/40 backdrop-blur-md px-3 py-1.5 rounded-lg border border-white/5">
                                        <span className="text-2xl font-bold text-white">${liveStock.price.toFixed(2)}</span>
                                        <span className={`text-sm font-bold ${liveStock.isPositive ? 'text-accent-green' : 'text-accent-red'}`}>
                                            {liveStock.change > 0 ? '+' : ''}{liveStock.change.toFixed(2)}%
                                        </span>
                                    </div>
                                </div>
                                <StockChart data={chartData} />
                            </div>

                            {/* Trade Panel - Full Width of Left Col */}
                            <div className="flex-1">
                                <TradePanel stock={liveStock} />
                            </div>
                        </div>

                        {/* RIGHT: AI COACH (4 cols) */}
                        <div className="lg:col-span-4 flex flex-col h-full min-h-0">
                            <div className="flex-1 bg-gradient-to-br from-indigo-950/40 to-purple-950/20 border border-indigo-500/20 rounded-2xl p-6 flex flex-col overflow-hidden">
                                <div className="flex items-center gap-3 mb-6 flex-shrink-0">
                                    <div className="p-3 bg-indigo-500/10 rounded-xl">
                                        <Brain size={24} className="text-indigo-400" />
                                    </div>
                                    <div>
                                        <h3 className="font-bold text-lg text-white">AI Market Coach</h3>
                                        <p className="text-xs text-indigo-300/60">Real-time analysis</p>
                                    </div>
                                </div>

                                <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar">
                                    {loadingInsight ? (
                                        <div className="flex flex-col items-center justify-center h-full text-indigo-300/50 gap-3">
                                            <RefreshCcw size={24} className="animate-spin" />
                                            <p className="text-sm">Analyzing market psychology...</p>
                                        </div>
                                    ) : aiInsight ? (
                                        <div className="prose prose-invert prose-sm max-w-none text-gray-300 leading-relaxed space-y-4">
                                            <ReactMarkdown components={{
                                                h1: ({ node, ...props }) => <h4 className="text-indigo-200 font-bold text-lg mt-4 mb-2" {...props} />,
                                                strong: ({ node, ...props }) => <span className="text-indigo-100 font-semibold" {...props} />,
                                                ul: ({ node, ...props }) => <ul className="list-disc list-outside pl-4 space-y-1" {...props} />,
                                                li: ({ node, ...props }) => <li className="text-gray-400" {...props} />
                                            }}>
                                                {aiInsight}
                                            </ReactMarkdown>
                                        </div>
                                    ) : (
                                        <div className="text-center text-gray-500 mt-10">
                                            <Brain size={48} className="mx-auto mb-4 opacity-20" />
                                            <p>Select a stock to receive live coaching.</p>
                                        </div>
                                    )}
                                </div>
                                <div className="mt-4 pt-4 border-t border-white/5 text-[10px] text-center text-gray-600">
                                    AI generated insights. Not financial advice.
                                </div>
                            </div>
                        </div>

                    </div>
                </div>
            )}
        </div>
    );
};

export default Market;
