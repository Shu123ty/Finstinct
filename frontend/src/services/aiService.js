import { supabase } from '../lib/supabase';

// Assuming backend runs on localhost:3000 for local dev
// In production, this should be set via VITE_API_URL
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

export const aiService = {
    sendMessage: async (message, context) => {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) throw new Error('Not authenticated');

        const token = session.access_token;

        const response = await fetch(`${API_URL}/ai/chat`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ message, context })
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'AI request failed');
        }

        return await response.json();
    },

    analyzeTrade: async (tradeContext) => {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) throw new Error('Not authenticated');

        const token = session.access_token;

        const response = await fetch(`${API_URL}/ai/analyze`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ tradeContext })
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'AI analysis failed');
        }

        return await response.json();
    },

    getStockInsight: async (stockData) => {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) throw new Error('Not authenticated');

        const token = session.access_token;

        const response = await fetch(`${API_URL}/ai/stock-insight`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(stockData)
        });

        if (!response.ok) {
            const errorText = await response.text();
            console.error(`AI Insight Failed: ${response.status} ${response.statusText}`, errorText);
            try {
                const errorJson = JSON.parse(errorText);
                throw new Error(errorJson.error || `Server Error: ${response.status}`);
            } catch (e) {
                throw new Error(`Connection Failed: ${response.status} ${response.statusText}`);
            }
        }

        return await response.json();
    }
};
