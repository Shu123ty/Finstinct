import React, { useEffect, useState } from 'react';
import { useGameStore } from '../store/useGameStore';
import { Briefcase, TrendingUp, TrendingDown, History, DollarSign } from 'lucide-react';
import { cn } from '../lib/utils';
import { marketService } from '../services/marketService';
import StockChart from '../components/StockChart';

const Portfolio = () => {
    const { portfolio, fetchHistory, history, cash, netWorth } = useGameStore();
    const [holdingsData, setHoldingsData] = useState([]);
    const [selectedAsset, setSelectedAsset] = useState(null);
    const [chartData, setChartData] = useState([]);
    const [chartTitle, setChartTitle] = useState('Portfolio Performance');

    useEffect(() => {
        fetchHistory();
    }, []);

    // Enrich portfolio with current prices
    useEffect(() => {
        const loadHoldings = () => {
            const allStocks = marketService.getStocks() || []; // Safety fallback
            if (!portfolio) {
                setHoldingsData([]);
                return;
            }

            try {
                const enriched = Object.entries(portfolio).map(([symbol, item]) => {
                    // Handle both simple number (legacy) and object struct (new)
                    const qty = typeof item === 'object' ? item.quantity : item;

                    const stock = allStocks.find(s => s.symbol === symbol);
                    const currentPrice = stock ? stock.price : 0; // Fallback
                    const value = qty * currentPrice;

                    return {
                        symbol,
                        qty,
                        currentPrice,
                        value,
                        name: stock ? stock.name : symbol,
                        type: stock ? stock.type : 'stock',
                        change: stock ? stock.change : 0,
                        isPositive: stock ? stock.isPositive : true
                    };
                });
                setHoldingsData(enriched);
            } catch (err) {
                console.error("Error calculating holdings:", err);
            }
        };

        loadHoldings();
        const unsubscribe = marketService.subscribeToMarket(() => {
            loadHoldings();
        });
        return () => unsubscribe();
    }, [portfolio]);

    // Calculate Portfolio Performance (Mock for now)
    useEffect(() => {
        if (selectedAsset) return; // Don't overwrite if viewing stock

        const initialData = [];
        let val = 100000;
        const now = new Date();
        for (let i = 30; i >= 0; i--) {
            const date = new Date(now);
            date.setDate(date.getDate() - i);
            val = val * (1 + (Math.random() * 0.02 - 0.005)); // Random growth
            initialData.push({
                time: date.toISOString().split('T')[0],
                value: val
            });
        }
        // Ensure last point matches current net worth
        initialData[initialData.length - 1].value = netWorth;
        setChartData(initialData);
        setChartTitle('Total Portfolio Value');
    }, [netWorth, selectedAsset]);

    const [chartMarkers, setChartMarkers] = useState([]);

    // Fetch Stock Data when selected
    useEffect(() => {
        if (!selectedAsset) {
            setChartMarkers([]);
            return;
        }

        const loadStockData = async () => {
            setChartTitle(`Loading ${selectedAsset}...`);
            const candles = await marketService.fetchStockDetails(selectedAsset);
            if (candles) {
                // Determine Chart Type - User requested nice graphs
                // We'll stick to Candlesticks for stock view as it's more "pro"
                setChartData(candles);
                setChartTitle(`${selectedAsset} Price Trend`);

                // Generate Markers from History
                if (history) {
                    const assetHistory = history.filter(h => h.asset_symbol === selectedAsset);
                    const markers = assetHistory.map(tx => ({
                        time: tx.created_at.split('T')[0], // Match chart time format (YYYY-MM-DD)
                        position: tx.type === 'BUY' ? 'belowBar' : 'aboveBar',
                        color: tx.type === 'BUY' ? '#22c55e' : '#ef4444',
                        shape: tx.type === 'BUY' ? 'arrowUp' : 'arrowDown',
                        text: `${tx.type} @ $${Number(tx.price).toFixed(2)}`,
                        size: 2, // New lightweight-charts versions might use size
                    }));
                    setChartMarkers(markers);
                }
            }
        };
        loadStockData();
    }, [selectedAsset, history]); // Re-run if history changes (e.g. new trade)

    return (
        <div className="p-6 md:p-10 max-w-7xl mx-auto space-y-8">

            <h1 className="text-3xl font-bold flex items-center gap-3">
                <Briefcase className="text-accent-purple" />
                My Portfolio
            </h1>

            {/* Performance Chart */}
            <div className="bg-[#0B0F14] border border-white/10 rounded-2xl p-6 w-full flex flex-col gap-4 mb-8">
                <div className="flex justify-between items-center">
                    <h2 className="text-xl font-bold flex items-center gap-2">
                        {selectedAsset && (
                            <button
                                onClick={() => { setChartData([]); setSelectedAsset(null); }}
                                className="mr-2 p-1 hover:bg-white/10 rounded-full transition"
                            >
                                ←
                            </button>
                        )}
                        {chartTitle}
                    </h2>
                    {selectedAsset && (
                        <button
                            onClick={() => { setChartData([]); setSelectedAsset(null); }}
                            className="text-xs bg-white/10 hover:bg-white/20 px-3 py-1 rounded-lg transition"
                        >
                            Back to Overview
                        </button>
                    )}
                </div>
                {/* Explicit Height Container to prevent collapse/overflow */}
                <div className="h-[400px] w-full relative min-h-[400px] bg-black/20 rounded-xl overflow-hidden">
                    <StockChart
                        data={chartData}
                        type="area" // Unify to Area for stability and Neon aesthetic
                        markers={selectedAsset ? chartMarkers : []}
                        colors={{
                            areaLineColor: '#7C7CFF',
                            areaTopColor: 'rgba(124, 124, 255, 0.4)',
                            upColor: '#00f0ff',
                            downColor: '#ff00aa',
                        }}
                    />
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Holdings Table */}
                <div className="lg:col-span-2 bg-white/5 border border-white/10 rounded-2xl p-6">
                    <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                        <DollarSign size={20} className="text-accent-green" /> Current Holdings
                    </h2>
                    <p className="text-xs text-gray-500 mb-4">Click on an asset to view its performance graph.</p>
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="text-gray-400 text-sm border-b border-white/10">
                                    <th className="py-3 font-medium pl-4">Asset</th>
                                    <th className="py-3 font-medium text-right">Qty</th>
                                    <th className="py-3 font-medium text-right">Price</th>
                                    <th className="py-3 font-medium text-right pr-4">Value</th>
                                </tr>
                            </thead>
                            <tbody>
                                {holdingsData.length === 0 ? (
                                    <tr>
                                        <td colSpan="4" className="py-8 text-center text-gray-500">
                                            No assets in portfolio. Go to Market to trade!
                                        </td>
                                    </tr>
                                ) : (
                                    holdingsData.map(item => (
                                        <tr
                                            key={item.symbol}
                                            onClick={() => setSelectedAsset(item.symbol)}
                                            className={cn(
                                                "border-b border-white/5 hover:bg-white/5 transition-colors cursor-pointer",
                                                selectedAsset === item.symbol ? "bg-white/10 border-l-2 border-l-accent-purple" : ""
                                            )}
                                        >
                                            <td className="py-4 pl-4">
                                                <div className="font-bold font-mono">{item.symbol}</div>
                                                <div className="text-xs text-gray-500">{item.name}</div>
                                            </td>
                                            <td className="py-4 text-right font-mono">{item.qty}</td>
                                            <td className="py-4 text-right font-mono">
                                                <div>${item.currentPrice.toFixed(2)}</div>
                                                <div className={cn("text-xs", item.isPositive ? "text-accent-green" : "text-accent-red")}>
                                                    {item.change > 0 ? "+" : ""}{item.change}%
                                                </div>
                                            </td>
                                            <td className="py-4 text-right font-bold font-mono pr-4">${item.value.toFixed(2)}</td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Transaction History */}
                <div className="bg-white/5 border border-white/10 rounded-2xl p-6 max-h-[500px] overflow-y-auto w-full">
                    <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                        <History size={20} className="text-accent-blue" /> Trade History
                    </h2>
                    <div className="space-y-4">
                        {(!history || history.length === 0) ? (
                            <p className="text-gray-500 text-center py-4">No transactions yet.</p>
                        ) : (
                            history.map((tx) => (
                                <div key={tx.id} className="flex justify-between items-center p-3 bg-black/20 rounded-lg border border-white/5 w-full">
                                    <div className="flex flex-col">
                                        <div className="flex items-center gap-2">
                                            <span className={cn(
                                                "text-xs font-bold px-1.5 py-0.5 rounded uppercase",
                                                tx.type === 'BUY' ? "bg-accent-green/20 text-accent-green" : "bg-accent-red/20 text-accent-red"
                                            )}>
                                                {tx.type}
                                            </span>
                                            <span className="font-mono font-bold">{tx.asset_symbol}</span>
                                        </div>
                                        <span className="text-xs text-gray-500 mt-1">
                                            {new Date(tx.created_at).toLocaleDateString()}
                                        </span>
                                    </div>
                                    <div className="text-right">
                                        <div className="font-mono font-medium">
                                            {tx.type === 'BUY' ? '-' : '+'}${Number(tx.total_value).toFixed(2)}
                                        </div>
                                        <div className="text-xs text-gray-500">
                                            {Number(tx.quantity)} @ ${Number(tx.price).toFixed(2)}
                                        </div>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>
        </div >
    );
};

// Robust Chart Component
const PortfolioChart = ({ data, color = '#7C7CFF' }) => {
    const chartContainerRef = React.useRef();
    const chartRef = React.useRef();

    useEffect(() => {
        if (!chartContainerRef.current) return;
        if (!data || data.length === 0) return;

        // Cleanup previous chart
        if (chartRef.current) {
            chartRef.current.remove();
            chartRef.current = null;
        }

        try {
            const chart = createChart(chartContainerRef.current, {
                layout: { background: { type: ColorType.Solid, color: 'transparent' }, textColor: '#ccc' },
                width: chartContainerRef.current.clientWidth || 600,
                height: 300,
                grid: { vertLines: { visible: false }, horzLines: { color: '#333' } },
            });
            chartRef.current = chart;

            const series = chart.addAreaSeries({
                lineColor: color,
                topColor: color.replace(')', ', 0.4)').replace('rgb', 'rgba').replace('#', 'rgba(') + (color.startsWith('#') ? '110, 0.4)' : ''), // rudimentary alpha
                bottomColor: 'rgba(0,0,0,0)',
                lineWidth: 2,
            });
            // Better color handling for hex
            if (color.startsWith('#')) {
                series.applyOptions({
                    topColor: color + '66', // Add alpha to hex
                    bottomColor: color + '00',
                });
            }

            series.setData(data);
            chart.timeScale().fitContent();

            // Use ResizeObserver for safety
            const resizeObserver = new ResizeObserver(entries => {
                if (entries[0] && entries[0].contentRect && chartRef.current) {
                    chartRef.current.applyOptions({ width: entries[0].contentRect.width });
                }
            });
            resizeObserver.observe(chartContainerRef.current);

            return () => {
                resizeObserver.disconnect();
                if (chartRef.current) {
                    chartRef.current.remove();
                    chartRef.current = null;
                }
            };
        } catch (err) {
            console.error("Chart Crash:", err);
        }
    }, [data, color]);

    return <div ref={chartContainerRef} className="w-full h-full" />;
};

export default Portfolio;
