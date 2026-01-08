import { usStocks } from '../data/usStocks';

const API_KEY = import.meta.env.VITE_ALPHA_VANTAGE_KEY;
const BASE_URL = 'https://www.alphavantage.co/query';
const CACHE_KEY_PREFIX = 'stock_ohlc_';
const CACHE_DURATION = 1000 * 60 * 60; // 1 hour cache

// Initialize base prices with a small random jitter so everyone doesn't start flat
const livePrices = new Map(usStocks.map(s => {
    // Start +/- 2% of base price
    const jitter = s.basePrice * (Math.random() * 0.04 - 0.02);
    return [s.symbol, s.basePrice + jitter];
}));

// Helper: Seeded Random
const pseudoRandom = (seed) => {
    let value = seed;
    return () => {
        value = (value * 9301 + 49297) % 233280;
        return value / 233280;
    };
};

export const marketService = {
    /**
     * Get the entire universe of stocks with current "live" prices
     */
    getStocks: () => {
        return usStocks.map(stock => {
            const price = livePrices.get(stock.symbol);
            const change = ((price - stock.basePrice) / stock.basePrice) * 100;
            return {
                ...stock,
                price: Number(price.toFixed(2)),
                change: Number(change.toFixed(2)),
                isPositive: change >= 0
            };
        });
    },

    /**
     * Subscribe to simulated ticks.
     * Updates 5-10 random stocks every interval to simulate market activity.
     */
    subscribeToMarket: (callback) => {
        const interval = setInterval(() => {
            // Pick 10 random stocks to update
            for (let i = 0; i < 10; i++) {
                const stock = usStocks[Math.floor(Math.random() * usStocks.length)];
                const currentPrice = livePrices.get(stock.symbol);

                // Random walk step: -0.5% to +0.5%
                const volatility = 0.005;
                const change = currentPrice * (Math.random() * volatility * 2 - volatility);
                let newPrice = currentPrice + change;
                if (newPrice < 0.01) newPrice = 0.01; // Safety floor

                livePrices.set(stock.symbol, newPrice);
            }
            callback(marketService.getStocks());
        }, 3000); // 3 seconds

        return () => clearInterval(interval);
    },

    /**
     * Fetch Detailed OHLC Data
     * Tries Alpha Vantage -> Falls back to High Fidelity Simulation
     */
    fetchStockDetails: async (symbol) => {
        // 1. Check Cache
        const cacheKey = CACHE_KEY_PREFIX + symbol;
        const cached = localStorage.getItem(cacheKey);
        if (cached) {
            const { timestamp, data } = JSON.parse(cached);
            if (Date.now() - timestamp < CACHE_DURATION) {
                console.log(`[MarketService] Returning cached data for ${symbol}`);
                return data;
            }
        }

        // 2. Try Real API
        if (API_KEY) {
            try {
                console.log(`[MarketService] Fetching real data for ${symbol}...`);
                const res = await fetch(`${BASE_URL}?function=TIME_SERIES_DAILY&symbol=${symbol}&apikey=${API_KEY}`);
                const data = await res.json();

                if (data['Time Series (Daily)']) {
                    const series = data['Time Series (Daily)'];
                    const candles = Object.keys(series).map(date => ({
                        time: date,
                        open: Number(series[date]['1. open']),
                        high: Number(series[date]['2. high']),
                        low: Number(series[date]['3. low']),
                        close: Number(series[date]['4. close']),
                    })).sort((a, b) => new Date(a.time) - new Date(b.time)); // Ascending

                    // Cache and return
                    localStorage.setItem(cacheKey, JSON.stringify({ timestamp: Date.now(), data: candles }));
                    return candles;
                } else {
                    console.warn(`[MarketService] API Limit/Error for ${symbol}, switching to sim.`);
                }
            } catch (err) {
                console.error(`[MarketService] Network error for ${symbol}`, err);
            }
        }

        // 3. Fallback: High Fidelity Simulation
        console.log(`[MarketService] Generating simulated history for ${symbol}`);
        return marketService.generateSimulatedCandles(symbol);
    },

    /**
     * Generates realistic-looking candle history based on symbol hash
     */
    generateSimulatedCandles: (symbol) => {
        const stock = usStocks.find(s => s.symbol === symbol) || { basePrice: 100 };
        const candles = [];
        const now = new Date();

        // Seed RNG with symbol
        const seed = symbol.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
        const rng = pseudoRandom(seed);

        // Start price
        let price = stock.basePrice * 0.8; // Start a bit lower to show trend

        for (let i = 200; i >= 0; i--) {
            const date = new Date(now);
            date.setDate(date.getDate() - i);
            // Skip weekends
            if (date.getDay() === 0 || date.getDay() === 6) continue;

            const dateStr = date.toISOString().split('T')[0];

            // Random movement
            const move = (rng() - 0.48) * (stock.basePrice * 0.03); // Slight upward bias
            const open = price;
            const close = price + move;
            const high = Math.max(open, close) + rng() * (stock.basePrice * 0.01);
            const low = Math.min(open, close) - rng() * (stock.basePrice * 0.01);

            candles.push({
                time: dateStr,
                open: Number(open.toFixed(2)),
                high: Number(high.toFixed(2)),
                low: Number(low.toFixed(2)),
                close: Number(close.toFixed(2)),
            });

            price = close;
        }

        // Ensure the last close matches the current live price if possible
        // (Optional refinement, skipping for simplicity to avoid jumps)

        return candles;
    }
};
