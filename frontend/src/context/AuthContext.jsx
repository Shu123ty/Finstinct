import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

const AuthContext = createContext({});

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [profile, setProfile] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const handleSession = async (session) => {
            console.log("Auth State Changed:", session ? "User Logged In" : "No Session"); // DEBUG
            const currentUser = session?.user ?? null;
            setUser(currentUser);

            if (currentUser) {
                try {
                    const { data, error } = await supabase
                        .from('profiles')
                        .select('*')
                        .eq('id', currentUser.id)
                        .maybeSingle();

                    if (data) {
                        setProfile(data);
                    } else {
                        // Profile missing? (Could happen if trigger failed or new schema)
                        console.warn("Profile missing for user:", currentUser.id);
                        setProfile(null);
                    }
                } catch (err) {
                    console.error('Error fetching profile:', err);
                    setProfile(null);
                }
            } else {
                setProfile(null);
            }
            setLoading(false);
        };

        // Check active session
        supabase.auth.getSession().then(({ data: { session } }) => {
            handleSession(session);
        });

        // Listen for changes
        const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
            handleSession(session);
        });

        return () => subscription.unsubscribe();
    }, []);

    const signInWithGoogle = async () => {
        // Explicitly redirect to the current origin (e.g. localhost:5173)
        const { error } = await supabase.auth.signInWithOAuth({
            provider: 'google',
            options: {
                redirectTo: window.location.origin
            }
        });
        if (error) {
            console.error(error.message);
        }
    };

    const signInWithEmail = async (email, password) => {
        return await supabase.auth.signInWithPassword({ email, password });
    };

    const signUpWithEmail = async (email, password) => {
        return await supabase.auth.signUp({ email, password });
    };

    const signOut = async () => {
        try {
            await supabase.auth.signOut();
        } catch (error) {
            console.error("SignOut error:", error);
        } finally {
            // Force clear state locally even if API fails
            setUser(null);
            setProfile(null);
        }
    };

    const resetPasswordForEmail = async (email) => {
        return await supabase.auth.resetPasswordForEmail(email, {
            redirectTo: `${window.location.origin}/reset-password`,
        });
    };

    return (
        <AuthContext.Provider value={{ user, profile, signInWithGoogle, signInWithEmail, signUpWithEmail, signOut, resetPasswordForEmail, loading }}>
            {!loading && children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);
