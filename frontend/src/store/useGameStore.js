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
                .from('game_state')
                .select('*')
                .eq('user_id', userId)
                .single();

            // Fetch portfolio
            const { data: portfolioData, error: portfolioError } = await supabase
                .from('portfolio')
                .select('*')
                .eq('user_id', userId);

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
                portfolioMap[item.asset_id] = {
                    quantity: Number(item.quantity),
                    symbol: item.symbol,
                    type: item.type
                };
                const val = Number(item.quantity) * Number(item.avg_price || 0);
                // Note: Real app would fetch current market prices here
                if (item.type === 'crypto') cryptoVal += val;
                else stocksVal += val;
            });

            set({
                week: gameState.week,
                netWorth: Number(gameState.net_worth),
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
            user_id: userId,
            net_worth: 100000,
            cash: 100000,
            xp: 0,
            level: 1,
            week: 1
        };

        const { error } = await supabase.from('game_state').insert([initialState]);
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
            await supabase.from('game_state').update({
                cash: newCash,
                net_worth: newNetWorth,
                updated_at: new Date()
            }).eq('user_id', session.user.id);
        }
    },

    addXp: async (amount) => {
        const state = get();
        const newXp = state.xp + amount;
        const newLevel = Math.floor(newXp / 1000) + 1;

        set({ xp: newXp, level: newLevel });

        const { data: { session } } = await supabase.auth.getSession();
        if (session) {
            await supabase.from('game_state').update({
                xp: newXp,
                level: newLevel,
                updated_at: new Date()
            }).eq('user_id', session.user.id);
        }
    },

    advanceWeek: async () => {
        const newWeek = get().week + 1;
        set({ week: newWeek });

        const { data: { session } } = await supabase.auth.getSession();
        if (session) {
            await supabase.from('game_state').update({
                week: newWeek,
                updated_at: new Date()
            }).eq('user_id', session.user.id);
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
            await supabase.from('transactions').insert([{
                user_id: userId,
                type: 'BUY',
                asset_symbol: asset.symbol,
                quantity: quantity,
                price: asset.price,
                total_value: totalCost
            }]);

            // Update Game State (Cash)
            await supabase.from('game_state').update({
                cash: newCash,
                updated_at: new Date()
            }).eq('user_id', userId);

            // Update Portfolio
            // Check if row exists first or use upsert
            const { data: existing } = await supabase
                .from('portfolio')
                .select('*')
                .eq('user_id', userId)
                .eq('asset_id', asset.id)
                .single();

            if (existing) {
                const updatedQty = Number(existing.quantity) + quantity;
                await supabase.from('portfolio').update({
                    quantity: updatedQty,
                }).eq('id', existing.id);
            } else {
                await supabase.from('portfolio').insert([{
                    user_id: userId,
                    asset_id: asset.id,
                    symbol: asset.symbol,
                    type: asset.type,
                    quantity: quantity,
                    avg_price: asset.price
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
            await supabase.from('transactions').insert([{
                user_id: userId,
                type: 'SELL',
                asset_symbol: asset.symbol,
                quantity: quantity,
                price: asset.price,
                total_value: totalRevenue
            }]);

            // Update Game State (Cash)
            await supabase.from('game_state').update({
                cash: newCash,
                updated_at: new Date()
            }).eq('user_id', userId);

            // Update Portfolio
            if (newQty <= 0) {
                await supabase.from('portfolio').delete()
                    .eq('user_id', userId)
                    .eq('asset_id', asset.id);
            } else {
                await supabase.from('portfolio').update({
                    quantity: newQty
                })
                    .eq('user_id', userId)
                    .eq('asset_id', asset.id);
            }
        }
    },

    fetchHistory: async () => {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) return;

        const { data, error } = await supabase
            .from('transactions')
            .select('*')
            .eq('user_id', session.user.id)
            .order('created_at', { ascending: false });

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
            await supabase.from('game_state').update({
                week: 1,
                net_worth: 100000,
                cash: 100000,
                xp: 0,
                level: 1,
                updated_at: new Date()
            }).eq('user_id', userId);

            await supabase.from('portfolio').delete().eq('user_id', userId);
        }
    },

    // Helper to sync initial state
    sync: () => get().fetchState()
}));
