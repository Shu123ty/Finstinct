require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { PrismaClient } = require('@prisma/client');
const { createClient } = require('@supabase/supabase-js');
const { Pool } = require('pg');
const { PrismaPg } = require('@prisma/adapter-pg');
const { GoogleGenerativeAI } = require("@google/generative-ai");

const app = express();

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });
// SANITY TEST: Verify Prisma Client loaded models
console.log("Debug: Prisma Client Keys:", Object.keys(prisma));

const genAI = process.env.GEMINI_API_KEY ? new GoogleGenerativeAI(process.env.GEMINI_API_KEY) : null;

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_ANON_KEY);

app.use(cors());
app.use(express.json());

// Middleware to verify Supabase JWT
const authenticateUser = async (req, res, next) => {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ error: 'Missing token' });

    const { data: { user }, error } = await supabase.auth.getUser(token);

    if (error || !user) {
        console.error("Auth Error:", error);
        return res.status(401).json({ error: 'Invalid token', details: error?.message });
    }

    req.user = user;
    next();
};

// --- ROUTES ---

// 1. Auth / User Sync
app.post('/api/auth/sync', authenticateUser, async (req, res) => {
    try {
        const { email, id } = req.user;

        // Upsert user in our DB
        let user = await prisma.user.findUnique({ where: { supabaseId: id } });

        if (!user) {
            user = await prisma.user.create({
                data: {
                    email,
                    supabaseId: id,
                    gameState: {
                        create: {} // Default values
                    }
                },
                include: { gameState: true }
            });
        } else {
            // Ensure game state exists
            const gameState = await prisma.gameState.findUnique({ where: { userId: user.id } });
            if (!gameState) {
                await prisma.gameState.create({ data: { userId: user.id } });
            }
        }

        res.json(user);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// 2. Get Game State
app.get('/api/game/state', authenticateUser, async (req, res) => {
    try {
        const user = await prisma.user.findUnique({
            where: { supabaseId: req.user.id },
            include: { gameState: true, portfolio: true }
        });

        if (!user) return res.status(404).json({ error: 'User not found' });

        res.json({
            gameState: user.gameState,
            portfolio: user.portfolio
        });
    } catch (error) {
        res.status(500).json({ error: 'Internal server error' });
    }
});

// 3. Process Scenario Choice
app.post('/api/game/scenario', authenticateUser, async (req, res) => {
    try {
        const { scenarioId, choiceId, impact } = req.body;
        // In a real app, we'd validate the scenario ID and choice ID against server-side data
        // For MVP, we trust the client's "impact" but sanitize it, or better, we define scenarios on backend.
        // Let's assume we receive the impact delta.

        const { cashChange, xpReward } = impact;

        const user = await prisma.user.findUnique({
            where: { supabaseId: req.user.id },
            include: { gameState: true }
        });

        if (!user) return res.status(404).json({ error: 'User not found' });

        const newCash = user.gameState.cash + (cashChange || 0);
        const newXp = user.gameState.xp + (xpReward || 0);
        const newLevel = Math.floor(newXp / 1000) + 1;
        const newWeek = user.gameState.week + 1;

        // Update Game State
        const updatedState = await prisma.gameState.update({
            where: { userId: user.id },
            data: {
                cash: newCash,
                xp: newXp,
                level: newLevel,
                week: newWeek,
                netWorth: { increment: cashChange || 0 } // Simplified net worth update
            }
        });

        // Log Transaction
        await prisma.transaction.create({
            data: {
                userId: user.id,
                type: 'SCENARIO',
                description: `Scenario ${scenarioId} Choice`,
                amount: cashChange || 0
            }
        });

        res.json(updatedState);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// 4. Buy Asset
app.post('/api/portfolio/buy', authenticateUser, async (req, res) => {
    try {
        const { assetId, symbol, type, quantity, price } = req.body;
        const totalCost = quantity * price;

        const user = await prisma.user.findUnique({
            where: { supabaseId: req.user.id },
            include: { gameState: true }
        });

        if (user.gameState.cash < totalCost) {
            return res.status(400).json({ error: 'Insufficient funds' });
        }

        // Deduct Cash
        await prisma.gameState.update({
            where: { userId: user.id },
            data: {
                cash: { decrement: totalCost }
                // Net worth technically stays same (cash -> asset), assuming price matches value
            }
        });

        // Upsert Portfolio Item
        const existingItem = await prisma.portfolioItem.findUnique({
            where: { userId_assetId: { userId: user.id, assetId } }
        });

        if (existingItem) {
            const newQty = existingItem.quantity + quantity;
            const newAvgPrice = ((existingItem.avgPrice * existingItem.quantity) + totalCost) / newQty;

            await prisma.portfolioItem.update({
                where: { id: existingItem.id },
                data: { quantity: newQty, avgPrice: newAvgPrice }
            });
        } else {
            await prisma.portfolioItem.create({
                data: {
                    userId: user.id,
                    assetId,
                    symbol,
                    type,
                    quantity,
                    avgPrice: price
                }
            });
        }

        // Log Transaction
        await prisma.transaction.create({
            data: {
                userId: user.id,
                type: 'BUY',
                description: `Bought ${quantity} ${symbol}`,
                amount: -totalCost,
                assetId,
                quantity,
                price
            }
        });

        res.json({ success: true });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// 5. AI Mentor Chat
app.post('/api/ai/chat', authenticateUser, async (req, res) => {
    try {
        if (!genAI) {
            return res.status(503).json({ error: 'AI service not configured (Missing Gemini API Key)' });
        }
        const { message, context } = req.body;
        const { level, portfolio, recentTrades, marketTrend } = context || {};

        const safeTrades = Array.isArray(recentTrades) ? recentTrades.slice(0, 5) : [];

        const systemPrompt = `
You are an AI Mentor for a financial education app called Finstinct.
Your goal is to guide students about financial decisions and concepts.
This is a SIMULATION. It is NOT real money.

USER CONTEXT:
- Level: ${level || 1}
- Portfolio: ${JSON.stringify(portfolio || {})}
- Recent Activity: ${JSON.stringify(safeTrades)}
- Market Trend: ${marketTrend || 'Neutral'}

MANDATORY RULES:
1. NEVER tell the user to "buy" or "sell" a specific asset.
2. NEVER predict future prices (e.g., "Tata will go up").
3. ALWAYS explain the *concept* behind a decision.
   - Bad: "Buy Tata because it's rising."
   - Good: "Tata is showing a bullish trend. Momentum traders often look for this, but be careful of reversals."
4. Use simple, college-friendly language. Avoid jargon unless you explain it.
5. Keep responses concise (under 3 sentences usually, max 5).
6. Be encouraging but cautious about risk.

Keep your response helpful and educational.
`;

        const model = genAI.getGenerativeModel({
            model: "gemini-2.5-flash",
            systemInstruction: systemPrompt
        });

        const result = await model.generateContent(message);
        const response = await result.response;
        const text = response.text();

        res.json({ reply: text });
    } catch (error) {
        console.error("Gemini AI Error:", error);
        if (error.response) {
            console.error("Gemini Details:", JSON.stringify(error.response, null, 2));
        }
        res.status(500).json({ error: 'AI processing failed: ' + error.message });
    }
});

// 6. AI Trade Analysis
app.post('/api/ai/analyze', authenticateUser, async (req, res) => {
    try {
        if (!genAI) {
            return res.status(503).json({ error: 'AI service not configured (Missing Gemini API Key)' });
        }
        const { tradeContext } = req.body;
        const {
            action,
            symbol,
            quantity,
            price,
            tradeValue,
            percentOfNetWorth,
            portfolioExposure,
            marketVolatility,
            isLoss,
            level
        } = tradeContext || {};

        const systemPrompt = `
You are an AI Mentor for Finstinct, a financial simulation.
The user just executed a ${action} trade.

TRADE DETAILS:
- Asset: ${symbol}
- Quantity: ${quantity}
- Price: ${price}
- Total Value: ${tradeValue}
- % of Net Worth: ${percentOfNetWorth}%
- Portfolio Exposure: ${portfolioExposure}
- Market Volatility: ${marketVolatility}
- Is it a Loss? ${isLoss ? 'Yes' : 'No'}
- User Level: ${level}

MANDATORY RULES:
1. DO NOT give financial advice.
2. DO NOT predict future prices.
3. DO NOT say "buy", "sell", or "hold".
4. DO explain concepts like Risk, Volatility, Exposure, or Diversification.
5. Tone: Calm, reflective, educational.
6. Use simple, college-friendly language.
7. Keep it to 2-4 sentences.
8. Start with a bold header for the main concept (e.g., "**Risk Management**").
`;

        const model = genAI.getGenerativeModel({
            model: "gemini-2.5-flash",
            systemInstruction: systemPrompt
        });

        // Use a generic prompt as the trigger
        const result = await model.generateContent(`Analyze this ${action} trade of ${symbol}.`);
        const response = await result.response;
        const text = response.text();

        res.json({ reply: text });
    } catch (error) {
        console.error("Gemini Analyze Error:", error);
        res.status(500).json({ error: 'AI analysis failed: ' + error.message });
    }
});

// 7. AI Stock Insight (Market Coach)
// Add GET for easy browser testing
app.get('/api/ai/stock-insight', (req, res) => {
    res.json({ status: "Online", message: "AI Endpoint is ready. Use POST to fetch data." });
});

app.post('/api/ai/stock-insight', authenticateUser, async (req, res) => {
    try {
        if (!genAI) {
            return res.status(503).json({ error: 'AI service not configured (Missing Gemini API Key)' });
        }
        const { symbol, price, change, sector, volatility } = req.body;

        const systemPrompt = `
You are an AI Investment Coach for Finstinct.
Your job is to explain the "Story behind the Stock" to a student.

STOCK CONTEXT:
- Symbol: ${symbol}
- Price: ${price}
- Change: ${change}%
- Sector: ${sector}
- Volatility: ${volatility || 'Unknown'}

MANDATORY RESPONSE FORMAT:
1. **The Graph Explained**: Briefly explain why the graph might look the way it does based on the change/volatility (e.g., "The choppy pattern suggests high uncertainty...").
2. **Key Phenomenon**: Identify a financial concept at play (e.g., Momentum, Mean Reversion, Market Correction, Sector Rally).
3. **Coach's Take**:
   - Pros of buying now (Educational reasoning).
   - Cons/Risks of buying now.
   - Conclusion: What kind of investor does this suit? (e.g., "Good for risk-takers", "Better for long-term holders").

RULES:
- Maximum 150 words.
- Use simple, engaging language.
- DO NOT give financial advice. Always frame it as education.
- Use markdown (Projected headers like **Header**).
`;

        const model = genAI.getGenerativeModel({
            model: "gemini-2.5-flash",
            systemInstruction: systemPrompt
        });

        const result = await model.generateContent(`Analyze current market data for ${symbol}.`);
        const response = await result.response;
        const text = response.text();

        res.json({ reply: text });
    } catch (error) {
        console.error("Gemini Insight Error:", error);
        res.status(500).json({ error: 'AI insight failed: ' + error.message });
    }
});

// 8. Delete Account
// 8. Delete Account (Refactored: Blind Sweep & Safe)
app.delete('/api/user/delete', authenticateUser, async (req, res) => {
    try {
        const userId = req.user.id;
        const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

        if (!userId || typeof userId !== 'string') {
            return res.status(400).json({ error: "Invalid User ID format." });
        }

        if (!serviceKey) {
            console.error("Missing SUPABASE_SERVICE_ROLE_KEY");
            return res.status(500).json({ error: "Server misconfiguration: Cannot perform admin deletion." });
        }

        const supabaseAdmin = createClient(process.env.SUPABASE_URL, serviceKey, {
            auth: {
                autoRefreshToken: false,
                persistSession: false
            }
        });

        console.log(`Debug: User ${userId} requested account deletion.`);

        // 1. Resolve Internal User IDs (Safe Lookup)
        const internalUsers = await prisma.user.findMany({
            where: { supabaseId: userId },
            select: { id: true }
        });
        const internalUserIds = internalUsers.map(u => u.id);

        // 2. Best-Effort Application Data Cleanup (Prisma)
        try {
            await prisma.$transaction([
                prisma.transaction.deleteMany({
                    where: { userId: { in: internalUserIds } }
                }),
                prisma.portfolioItem.deleteMany({
                    where: { userId: { in: internalUserIds } }
                }),
                prisma.gameState.deleteMany({
                    where: { userId: { in: internalUserIds } }
                }),
                prisma.user.deleteMany({
                    where: { id: { in: internalUserIds } }
                })
            ]);
        } catch (err) {
            console.error("Database cleanup failed. Continuing to auth deletion.", err);
        }

        // 3. Best-Effort Profiles Cleanup
        try {
            await supabaseAdmin.from("profiles").delete().eq("id", userId);
        } catch (err) {
            console.warn("Profile cleanup failed. Continuing.", err);
        }

        // 4. Always Delete Supabase Auth User (Final Step)
        const { error } = await supabaseAdmin.auth.admin.deleteUser(userId);

        if (error) {
            throw error;
        }

        res.json({ success: true, message: "Account deleted permanently." });

    } catch (err) {
        console.error("Delete Account Error:", err);
        res.status(500).json({ error: "Failed to delete account: " + err.message });
    }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
