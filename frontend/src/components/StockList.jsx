import React, { useState, useMemo } from 'react';
import { Search, Filter, TrendingUp, TrendingDown } from 'lucide-react';
import { cn } from '../lib/utils';

const StockList = ({ stocks, onSelect, selectedId }) => {
    const [search, setSearch] = useState('');
    const [filterSector, setFilterSector] = useState('All');

    // Get unique sectors
    const sectors = useMemo(() =>
        ['All', ...new Set(stocks.map(s => s.sector))].sort(),
        [stocks]);

    // Filter and Sort
    const filteredStocks = useMemo(() => {
        return stocks.filter(s => {
            const matchesSearch = s.symbol.toLowerCase().includes(search.toLowerCase()) ||
                s.name.toLowerCase().includes(search.toLowerCase());
            const matchesSector = filterSector === 'All' || s.sector === filterSector;
            return matchesSearch && matchesSector;
        });
    }, [stocks, search, filterSector]);

    const isGrid = !selectedId; // If no stock selected, we are in "Screener" mode (Grid)

    return (
        <div className={cn("flex flex-col h-full bg-[#0B0F14] w-full", !isGrid && "border-r border-white/10 md:w-96")}>
            <div className="p-4 border-b border-white/10 space-y-3 flex-shrink-0">
                <div className="flex items-center justify-between">
                    <h2 className="text-lg font-bold">Stocks</h2>
                    <span className="text-xs text-gray-500">{filteredStocks.length} Results</span>
                </div>

                {/* Search */}
                <div className="relative">
                    <Search className="absolute left-3 top-2.5 text-gray-500" size={16} />
                    <input
                        type="text"
                        placeholder="Search ticker..."
                        className="w-full bg-white/5 border border-white/10 rounded-lg pl-10 pr-4 py-2 text-sm focus:outline-none focus:border-accent-purple"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>

                {/* Sector Filter */}
                <div className="flex gap-2 overflow-x-auto pb-2 custom-scrollbar">
                    {sectors.map(sec => (
                        <button
                            key={sec}
                            onClick={() => setFilterSector(sec)}
                            className={cn(
                                "whitespace-nowrap px-3 py-1 rounded-full text-xs font-medium transition-colors border",
                                filterSector === sec
                                    ? "bg-accent-purple text-white border-accent-purple"
                                    : "bg-white/5 text-gray-400 border-white/10 hover:bg-white/10"
                            )}
                        >
                            {sec}
                        </button>
                    ))}
                </div>
            </div>

            {/* List / Grid */}
            <div className="flex-1 overflow-y-auto p-2">
                <div className={cn(
                    "grid gap-2",
                    isGrid ? "grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" : "grid-cols-1"
                )}>
                    {filteredStocks.map(stock => (
                        <div
                            key={stock.symbol}
                            onClick={() => onSelect(stock)}
                            className={cn(
                                "cursor-pointer hover:bg-white/5 transition-all group relative overflow-hidden",
                                isGrid
                                    ? "bg-white/5 border border-white/5 rounded-xl p-4 hover:border-accent-purple/50 hover:shadow-lg hover:-translate-y-1"
                                    : "p-3 border-b border-white/5 flex justify-between items-center",
                                selectedId === stock.symbol && !isGrid ? "bg-white/5 border-l-4 border-l-accent-purple" : "border-l-4 border-l-transparent"
                            )}
                        >
                            {isGrid ? (
                                /* Grid Card Layout */
                                <div className="flex flex-col gap-3">
                                    <div className="flex justify-between items-start">
                                        <div className="bg-white/10 w-10 h-10 rounded-lg flex items-center justify-center font-bold text-lg">
                                            {stock.symbol[0]}
                                        </div>
                                        <div className={cn(
                                            "flex items-center gap-1 text-sm font-bold px-2 py-1 rounded-lg bg-black/20",
                                            stock.isPositive ? "text-accent-green" : "text-accent-red"
                                        )}>
                                            {stock.isPositive ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
                                            {stock.change}%
                                        </div>
                                    </div>

                                    <div>
                                        <h3 className="font-bold text-lg">{stock.symbol}</h3>
                                        <p className="text-xs text-gray-400 truncate">{stock.name}</p>
                                    </div>

                                    <div className="flex items-end justify-between mt-1">
                                        <span className="text-xs bg-white/5 px-2 py-1 rounded text-gray-400">{stock.sector}</span>
                                        <span className="text-xl font-mono font-bold">${stock.price.toFixed(2)}</span>
                                    </div>
                                </div>
                            ) : (
                                /* Compact List Layout */
                                <>
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <span className="font-bold font-mono">{stock.symbol}</span>
                                            <span className="text-xs text-gray-500 px-1.5 py-0.5 rounded bg-white/5">{stock.sector}</span>
                                        </div>
                                        <div className="text-xs text-gray-400 truncate max-w-[150px]">{stock.name}</div>
                                    </div>
                                    <div className="text-right">
                                        <div className="font-mono font-medium">${stock.price.toFixed(2)}</div>
                                        <div className={cn(
                                            "text-xs flex items-center justify-end gap-1",
                                            stock.isPositive ? "text-accent-green" : "text-accent-red"
                                        )}>
                                            {stock.isPositive ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                                            {stock.change}%
                                        </div>
                                    </div>
                                </>
                            )}
                        </div>
                    ))}
                </div>

                {filteredStocks.length === 0 && (
                    <div className="p-10 text-center text-gray-500 flex flex-col items-center gap-3 h-full justify-center">
                        <Search size={48} className="opacity-20" />
                        <p>No stocks match your search.</p>
                        <button onClick={() => { setSearch(''); setFilterSector('All'); }} className="text-accent-purple hover:underline">
                            Clear Filters
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
};

export default StockList;
