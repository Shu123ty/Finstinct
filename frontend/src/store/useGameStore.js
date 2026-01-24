import { create } from 'zustand';
import { supabase } from '../lib/supabase';

export const useGameStore = create((set, get) => ({
    week: 1,
    netWorth: 100000,
    cash: 100000,
    stocksValue: 0,
    cryptoValue: 0,
    xp: 0,
    level: 1,
    history: [], // History is local-only for now or could be a separate table
    portfolio: {}, // Map: { assetId: quantity }

    // Actions
    fetchState: async () => {
        try {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) return;
            const userId = session.user.id;

            // Fetch game state
            const { data: gameState, error: stateError } = await supabase
                .from('GameState')
                .select('*')
                .eq('userId', userId)
                .single();

            // Fetch portfolio
            const { data: portfolioData, error: portfolioError } = await supabase
                .from('PortfolioItem')
                .select('*')
                .eq('userId', userId);

            if (stateError && stateError.code !== 'PGRST116') {
                console.error("Error fetching state:", stateError);
                return;
            }

            // Initialize if not exists
            if (!gameState) {
                await get().initializeGame(userId);
                return;
            }

            // Process portfolio
            const portfolioMap = {};
            let stocksVal = 0;
            let cryptoVal = 0;

            (portfolioData || []).forEach(item => {
                portfolioMap[item.assetId] = {
                    quantity: Number(item.quantity),
                    symbol: item.symbol,
                    type: item.type
                };
                const val = Number(item.quantity) * Number(item.avgPrice || 0);
                // Note: Real app would fetch current market prices here
                if (item.type === 'crypto') cryptoVal += val;
                else stocksVal += val;
            });

            set({
                week: gameState.week,
                netWorth: Number(gameState.netWorth),
                cash: Number(gameState.cash),
                xp: gameState.xp,
                level: gameState.level,
                stocksValue: stocksVal,
                cryptoValue: cryptoVal,
                portfolio: portfolioMap
            });

        } catch (err) {
            console.error("Failed to fetch state", err);
        }
    },

    initializeGame: async (userId) => {
        const initialState = {
            userId: userId,
            netWorth: 100000,
            cash: 100000,
            xp: 0,
            level: 1,
            week: 1
        };

        const { error } = await supabase.from('GameState').insert([initialState]);
        if (!error) {
            set({
                week: 1,
                netWorth: 100000,
                cash: 100000,
                stocksValue: 0,
                cryptoValue: 0,
                xp: 0,
                level: 1,
                portfolio: {}
            });
        } else {
            console.error("Failed to initialize game:", error);
        }
    },

    updateFinancials: async (cashChange, stockChange, cryptoChange) => {
        const state = get();
        const newCash = Number(state.cash) + cashChange;
        // stock/crypto changes update value but we need to track net worth based on cash + assets
        // For simplicity, we assume stockChange/cryptoChange reflect value changes
        const newStocksValue = Number(state.stocksValue) + stockChange;
        const newCryptoValue = Number(state.cryptoValue) + cryptoChange;
        const newNetWorth = newCash + newStocksValue + newCryptoValue;

        // Optimistic Update
        set({
            cash: newCash,
            stocksValue: newStocksValue,
            cryptoValue: newCryptoValue,
            netWorth: newNetWorth
        });

        // Sync to DB
        const { data: { session } } = await supabase.auth.getSession();
        if (session) {
            await supabase.from('GameState').update({
                cash: newCash,
                netWorth: newNetWorth,
                updatedAt: new Date()
            }).eq('userId', session.user.id);
        }
    },

    addXp: async (amount) => {
        const state = get();
        const newXp = state.xp + amount;
        const newLevel = Math.floor(newXp / 1000) + 1;

        set({ xp: newXp, level: newLevel });

        const { data: { session } } = await supabase.auth.getSession();
        if (session) {
            await supabase.from('GameState').update({
                xp: newXp,
                level: newLevel,
                updatedAt: new Date()
            }).eq('userId', session.user.id);
        }
    },

    advanceWeek: async () => {
        const newWeek = get().week + 1;
        set({ week: newWeek });

        const { data: { session } } = await supabase.auth.getSession();
        if (session) {
            await supabase.from('GameState').update({
                week: newWeek,
                updatedAt: new Date()
            }).eq('userId', session.user.id);
        }
    },

    addToHistory: (entry) => {
        // Local only for now, unless we create a history table
        set((state) => ({ history: [entry, ...state.history] }));
    },

    playScenario: async (scenarioId, choiceId, impact) => {
        // Just triggers local updates via other actions
        // Could log to a 'scenario_history' table if needed
    },

    recalculateNetWorth: (currentPrices) => {
        const state = get();
        // currentPrices is expected to be an array of objects: [{ symbol: 'AAPL', price: 150 }, ...]

        const priceMap = {};
        if (Array.isArray(currentPrices)) {
            currentPrices.forEach(p => priceMap[p.symbol] = p.price);
        } else {
            return; // Invalid input
        }

        let newStocksValue = 0;
        let newCryptoValue = 0;

        Object.values(state.portfolio).forEach(asset => {
            // asset structure: { quantity, symbol, type }
            const currentPrice = priceMap[asset.symbol];
            if (currentPrice !== undefined) {
                const val = asset.quantity * currentPrice;
                if (asset.type === 'crypto') newCryptoValue += val;
                else newStocksValue += val;
            }
        });

        // Only update if we calculated something (avoid flashing 0 if prices missing)
        if (newStocksValue > 0 || newCryptoValue > 0) {
            set({
                stocksValue: newStocksValue,
                cryptoValue: newCryptoValue,
                netWorth: state.cash + newStocksValue + newCryptoValue
            });
        }
    },

    buyAsset: async (asset, quantity, totalCost) => {
        const state = get();
        const currentData = state.portfolio[asset.id] || { quantity: 0, symbol: asset.symbol, type: asset.type };
        const newQty = currentData.quantity + quantity;

        // Optimistic
        const newPortfolio = {
            ...state.portfolio,
            [asset.id]: { ...currentData, quantity: newQty }
        };
        const newCash = state.cash - totalCost;
        const assetValueChange = quantity * asset.price;
        const newStocksValue = asset.type === 'stock' ? state.stocksValue + assetValueChange : state.stocksValue;
        const newCryptoValue = asset.type === 'crypto' ? state.cryptoValue + assetValueChange : state.cryptoValue;

        set({
            cash: newCash,
            portfolio: newPortfolio,
            stocksValue: newStocksValue,
            cryptoValue: newCryptoValue
        });

        const { data: { session } } = await supabase.auth.getSession();
        if (session) {
            const userId = session.user.id;

            // Sync Transaction
            await supabase.from('Transaction').insert([{
                userId: userId,
                type: 'BUY',
                description: `Bought ${quantity} ${asset.symbol}`, // Schema uses description, not asset_symbol
                amount: -totalCost,
                assetId: asset.id,
                quantity: quantity,
                price: asset.price
            }]);

            // Update Game State (Cash)
            await supabase.from('GameState').update({
                cash: newCash,
                updatedAt: new Date()
            }).eq('userId', userId);

            // Update Portfolio
            // Check if row exists first or use upsert
            const { data: existing } = await supabase
                .from('PortfolioItem')
                .select('*')
                .eq('userId', userId)
                .eq('assetId', asset.id)
                .single();

            if (existing) {
                const updatedQty = Number(existing.quantity) + quantity;
                await supabase.from('PortfolioItem').update({
                    quantity: updatedQty,
                }).eq('id', existing.id);
            } else {
                await supabase.from('PortfolioItem').insert([{
                    userId: userId,
                    assetId: asset.id,
                    symbol: asset.symbol,
                    type: asset.type,
                    quantity: quantity,
                    avgPrice: asset.price
                }]);
            }
        }
    },

    sellAsset: async (asset, quantity, totalRevenue) => {
        const state = get();
        const currentData = state.portfolio[asset.id];
        if (!currentData || currentData.quantity < quantity) return;

        const newQty = currentData.quantity - quantity;
        const newPortfolio = {
            ...state.portfolio,
            [asset.id]: { ...currentData, quantity: newQty }
        };
        const newCash = state.cash + totalRevenue;

        const assetValueChange = quantity * asset.price;
        const newStocksValue = asset.type === 'stock' ? state.stocksValue - assetValueChange : state.stocksValue;
        const newCryptoValue = asset.type === 'crypto' ? state.cryptoValue - assetValueChange : state.cryptoValue;

        set({
            cash: newCash,
            portfolio: newPortfolio,
            stocksValue: newStocksValue,
            cryptoValue: newCryptoValue
        });

        const { data: { session } } = await supabase.auth.getSession();
        if (session) {
            const userId = session.user.id;

            // Sync Transaction
            await supabase.from('Transaction').insert([{
                userId: userId,
                type: 'SELL',
                description: `Sold ${quantity} ${asset.symbol}`,
                amount: totalRevenue,
                assetId: asset.id,
                quantity: quantity,
                price: asset.price
            }]);

            // Update Game State (Cash)
            await supabase.from('GameState').update({
                cash: newCash,
                updatedAt: new Date()
            }).eq('userId', userId);

            // Update Portfolio
            if (newQty <= 0) {
                await supabase.from('PortfolioItem').delete()
                    .eq('userId', userId)
                    .eq('assetId', asset.id);
            } else {
                await supabase.from('PortfolioItem').update({
                    quantity: newQty
                })
                    .eq('userId', userId)
                    .eq('assetId', asset.id);
            }
        }
    },

    fetchHistory: async () => {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) return;

        const { data, error } = await supabase
            .from('Transaction')
            .select('*')
            .eq('userId', session.user.id)
            .order('createdAt', { ascending: false });

        if (!error && data) {
            set({ history: data });
        }
    },

    resetGame: async () => {
        set({
            week: 1,
            netWorth: 100000,
            cash: 100000,
            stocksValue: 0,
            cryptoValue: 0,
            xp: 0,
            level: 1,
            history: [],
            portfolio: {}
        });

        const { data: { session } } = await supabase.auth.getSession();
        if (session) {
            const userId = session.user.id;
            await supabase.from('GameState').update({
                week: 1,
                netWorth: 100000,
                cash: 100000,
                xp: 0,
                level: 1,
                updatedAt: new Date()
            }).eq('userId', userId);

            await supabase.from('PortfolioItem').delete().eq('userId', userId);
        }
    },

    // Helper to sync initial state
    sync: () => get().fetchState()
}));
