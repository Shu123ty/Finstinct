import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import Toast from './components/Toast';
import Dashboard from './pages/Dashboard';
import Scenarios from './pages/Scenarios';
import Market from './pages/Market';
import Portfolio from './pages/Portfolio';
import Leaderboard from './pages/Leaderboard';
import Profile from './pages/Profile';
import Mentor from './pages/Mentor';
import ResetPassword from './pages/ResetPassword';

import Login from './pages/Login';
import SignUp from './pages/SignUp';
import CompleteProfile from './pages/CompleteProfile';
import ProtectedRoute from './components/ProtectedRoute';
import SubscriptionModal from './components/SubscriptionModal';
import { AuthProvider, useAuth } from './context/AuthContext';
import { useGameStore } from './store/useGameStore';

function AppContent() {
  const { user } = useAuth();
  const [showUpgrade, setShowUpgrade] = useState(false);
  const { sync } = useGameStore();

  useEffect(() => {
    // Cleanup legacy MVP data
    if (localStorage.getItem('finstinct_game')) {
      console.log('Clearing legacy game data...');
      localStorage.removeItem('finstinct_game');
    }

    if (user) sync();
  }, [user]);

  return (
    <Router>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<SignUp />} />
        <Route path="/reset-password" element={<ResetPassword />} />

        <Route path="/*" element={
          <ProtectedRoute>
            <div className="min-h-screen bg-background text-white font-sans selection:bg-accent-purple/30">
              <Navbar />
              <Toast />
              <SubscriptionModal isOpen={showUpgrade} onClose={() => setShowUpgrade(false)} />

              <main className="md:ml-20 pb-20 md:pb-0 min-h-screen transition-all duration-300">
                <div className="fixed top-4 right-4 z-40 md:hidden">
                  {/* Mobile upgrade trigger if needed */}
                </div>

                <Routes>
                  <Route path="/" element={<Dashboard />} />
                  <Route path="/complete-profile" element={<CompleteProfile />} />
                  <Route path="/scenarios" element={<Scenarios />} />
                  <Route path="/market" element={<Market />} />
                  <Route path="/portfolio" element={<Portfolio />} />
                  <Route path="/leaderboard" element={<Leaderboard />} />
                  <Route path="/mentor" element={<Mentor />} />
                  <Route path="/profile" element={<Profile />} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </main>
            </div>
          </ProtectedRoute>
        } />
      </Routes>
    </Router>
  );
}

import ErrorBoundary from './components/ErrorBoundary';

function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </ErrorBoundary>
  );
}

export default App;
