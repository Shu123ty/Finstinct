export const scenarios = [
    {
        id: 1,
        title: "First Paycheck!",
        description: "You just received your first salary of ₹50,000. What do you do with it?",
        rewardXp: 100,
        choices: [
            {
                text: "Party Hard (Spend ₹20k)",
                impact: { cash: -20000, netWorth: -20000 },
                feedback: "Fun night, but your wallet is crying. 💸"
            },
            {
                text: "Save & Invest (Invest ₹30k)",
                impact: { cash: -30000, netWorth: 0, stocksValue: 30000 }, // Net worth stays same, cash converts to stock
                feedback: "Smart move! Your future self thanks you. 📈"
            },
            {
                text: "Buy New Gadgets (Spend ₹40k)",
                impact: { cash: -40000, netWorth: -40000 },
                feedback: "Shiny new toys lose value fast. 📉"
            }
        ]
    },
    {
        id: 2,
        title: "Crypto Crash 📉",
        description: "The market is bleeding! Your crypto portfolio is down 30%.",
        rewardXp: 150,
        choices: [
            {
                text: "Panic Sell Everything",
                impact: { cash: 0, netWorth: -5000 }, // Simplified impact logic
                feedback: "You locked in your losses. Ouch.  paper hands! 📄✋"
            },
            {
                text: "HODL (Hold On for Dear Life)",
                impact: { cash: 0, netWorth: 0 },
                feedback: "Diamond hands! 💎🙌 Let's hope it bounces back."
            },
            {
                text: "Buy the Dip (Invest ₹10k)",
                impact: { cash: -10000, netWorth: 0, cryptoValue: 10000 },
                feedback: "Bold strategy. Fortune favors the brave? 🚀"
            }
        ]
    },
    {
        id: 3,
        title: "iPhone on EMI 📱",
        description: "The new iPhone 16 Pro Max is out. It costs ₹1,50,000. Zero cost EMI available!",
        rewardXp: 120,
        choices: [
            {
                text: "Buy it! (EMI ₹12k/month)",
                impact: { cash: -12000, netWorth: -12000 }, // Immediate hit for simplicity
                feedback: "Cool phone, but debt is a trap! 🕸️"
            },
            {
                text: "Skip it, my phone is fine",
                impact: { cash: 0, netWorth: 0 },
                feedback: "Contentment is great wealth. 🧘‍♂️"
            },
            {
                text: "Buy shares of Apple instead",
                impact: { cash: -10000, netWorth: 0, stocksValue: 10000 },
                feedback: "Owning the company > Owning the product. 🧠"
            }
        ]
    },
    {
        id: 4,
        title: "Friend asks for a Loan 🤝",
        description: "Your college buddy needs ₹20,000 for a 'guaranteed' business idea.",
        rewardXp: 200,
        choices: [
            {
                text: "Lend the money",
                impact: { cash: -20000, netWorth: -20000 }, // Assume lost for now
                feedback: "He ghosted you. Never lend money you can't afford to lose. 👻"
            },
            {
                text: "Refuse politely",
                impact: { cash: 0, netWorth: 0 },
                feedback: "Friendship saved. Wallet saved. ✅"
            },
            {
                text: "Offer to invest for equity",
                impact: { cash: -20000, netWorth: 0, stocksValue: 20000 }, // Treat as risky asset
                feedback: "Shark Tank vibes! 🦈 Let's see if it pays off."
            }
        ]
    },
    {
        id: 5,
        title: "Bull Run Temptation 🐂",
        description: "Everyone is making money in the stock market. FOMO is kicking in!",
        rewardXp: 180,
        choices: [
            {
                text: "Go All In (Invest 50% Cash)",
                impact: { cash: -50000, netWorth: 0, stocksValue: 50000 }, // Logic will handle dynamic amount
                feedback: "High risk, high reward. Don't forget to diversify! 🎢"
            },
            {
                text: "Stick to SIP (Invest ₹5k)",
                impact: { cash: -5000, netWorth: 0, stocksValue: 5000 },
                feedback: "Slow and steady wins the race. 🐢"
            },
            {
                text: "Stay in Cash",
                impact: { cash: 0, netWorth: 0 },
                feedback: "Safe, but inflation is eating your money. 🐜"
            }
        ]
    }
];
