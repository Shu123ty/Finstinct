import React, { useState } from 'react';
import { useGameStore } from '../store/useGameStore';
import { useToastStore } from '../store/useToastStore';
import { questionBank } from '../data/questionBank';
import SimulationCard from '../components/SimulationCard';
import confetti from 'canvas-confetti';
import { motion } from 'framer-motion';

const Scenarios = () => {
    // const { updateFinancials, addXp, addToHistory, advanceWeek } = useGameStore(); // Decoupled
    const { addToast } = useToastStore();

    // State to track answered questions
    // Using localStorage to persist progress across refreshes
    const [seenIds, setSeenIds] = useState(() => {
        const saved = localStorage.getItem('finstinct_seen_scenarios');
        return saved ? JSON.parse(saved) : [];
    });
    const [isGameOver, setIsGameOver] = useState(false);

    // Filter available questions
    const getAvailableQuestions = (seen) => {
        return questionBank.filter(q => !seen.includes(q.id));
    };

    // Pick a random question from available ones
    const pickNextQuestion = (seen) => {
        const available = getAvailableQuestions(seen);
        if (available.length === 0) return null;
        return available[Math.floor(Math.random() * available.length)];
    };

    // Initialize state
    // We need to pick the first question based on the LOADED seenIds
    // This lazy initializer ensures we use the correct initial seen state
    const [currentScenario, setCurrentScenario] = useState(() => {
        const saved = localStorage.getItem('finstinct_seen_scenarios');
        const initialSeen = saved ? JSON.parse(saved) : [];
        return pickNextQuestion(initialSeen);
    });

    // Check for game over on mount if started empty
    // Check for game over on mount if started empty
    React.useEffect(() => {
        if (!currentScenario && questionBank.length > 0) {
            // If we loaded with no scenario but bank exists, it means we are done.
            const saved = localStorage.getItem('finstinct_seen_scenarios');
            const initialSeen = saved ? JSON.parse(saved) : [];
            if (initialSeen.length >= questionBank.length) {
                setIsGameOver(true);
            }
        }
    }, [currentScenario]);


    const handleChoice = (choice) => {
        // Feedback only
        const isPositive = !choice.feedback.includes("loss") && !choice.feedback.includes("debt") && !choice.feedback.includes("crying");
        addToast(choice.feedback, 'info');

        if (choice.feedback.includes("Smart") || choice.feedback.includes("Free") || choice.feedback.includes("Diamond")) {
            confetti({ particleCount: 50, spread: 60, origin: { y: 0.6 } });
        }

        // Logic to move to next
        const newSeen = [...seenIds, currentScenario.id];
        setSeenIds(newSeen);
        localStorage.setItem('finstinct_seen_scenarios', JSON.stringify(newSeen)); // Save to storage

        const next = pickNextQuestion(newSeen);

        if (!next) {
            setIsGameOver(true);
            setCurrentScenario(null);
        } else {
            // Small delay for UX
            setTimeout(() => {
                setCurrentScenario(next);
            }, 1000);
        }
    };

    if (isGameOver) {
        return (
            <div className="p-6 md:p-10 min-h-[80vh] flex flex-col items-center justify-center text-center space-y-6">
                <motion.div
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="bg-[#0B0F14] p-10 rounded-3xl border border-accent-purple shadow-2xl max-w-lg"
                >
                    <Star size={64} className="text-yellow-400 mx-auto mb-6 animate-spin-slow" />
                    <h2 className="text-4xl font-bold bg-gradient-to-r from-accent-blue via-accent-purple to-accent-pink bg-clip-text text-transparent mb-4">
                        All Questions Completed!
                    </h2>
                    <p className="text-gray-400 text-lg mb-8">
                        You are a true Finstinct Master. check back later for more scenarios!
                    </p>
                    <button
                        onClick={() => window.location.href = '/'} // Or reset? For now, go home.
                        className="px-8 py-3 bg-white/10 hover:bg-white/20 rounded-xl font-bold transition border border-white/10"
                    >
                        Return to Dashboard
                    </button>
                    <button
                        onClick={() => {
                            localStorage.removeItem('finstinct_seen_scenarios');
                            window.location.reload();
                        }}
                        className="block w-full text-sm text-gray-500 hover:text-white mt-4 transition"
                    >
                        Reset & Play Again
                    </button>
                </motion.div>
            </div>
        );
    }

    return (
        <div className="p-6 md:p-10 min-h-[80vh] flex flex-col items-center justify-center">
            {currentScenario && (
                <motion.div
                    key={currentScenario.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    className="w-full"
                >
                    <SimulationCard scenario={currentScenario} onChoice={handleChoice} />
                </motion.div>
            )}
        </div>
    );
};

export default Scenarios;
