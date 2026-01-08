import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ProtectedRoute = ({ children }) => {
    const { user, profile, loading } = useAuth();
    const location = useLocation();

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-black text-white">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-accent-purple"></div>
                <span className="ml-4 text-xl font-medium">Loading Finstinct...</span>
            </div>
        );
    }

    if (!user) {
        // Redirect to login but save the attempted location
        return <Navigate to="/login" state={{ from: location }} replace />;
    }

    // Constraint Removed: User can access app even without a username
    // if ((!profile || !profile.username) && location.pathname !== '/complete-profile') {
    //    return <Navigate to="/complete-profile" replace />;
    // }

    return children;
};

export default ProtectedRoute;
