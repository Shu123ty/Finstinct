import { supabase } from '../lib/supabase';

export const db = {
    /**
     * Check if a username is available (case-insensitive)
     * @param {string} username 
     * @returns {Promise<boolean>} true if available, false if taken
     */
    checkUsernameAvailable: async (username) => {
        if (!username || username.length < 3) return false;

        // Try RPC first (if function exists)
        try {
            const { data, error } = await supabase.rpc('check_username_available', { username_query: username });
            if (!error && data !== null) return data;
        } catch (e) {
            // Fallback to manual query check
        }

        const { data, error } = await supabase
            .from('profiles')
            .select('id')
            .ilike('username', username)
            .maybeSingle();

        return !data;
    },

    /**
     * Get email associated with a username
     * @param {string} username 
     * @returns {Promise<string|null>}
     */
    getEmailByUsername: async (username) => {
        const { data, error } = await supabase
            .from('profiles')
            .select('email')
            .ilike('username', username)
            .maybeSingle();

        if (error || !data) return null;
        return data.email;
    },

    /**
     * Get full profile for a user ID
     * @param {string} userId 
     * @returns {Promise<Object>}
     */
    getProfile: async (userId) => {
        const { data, error } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', userId)
            .single();

        if (error) throw error;
        return data;
    },

    /**
     * Update user profile
     * @param {string} userId
     * @param {Object} updates 
     */
    updateProfile: async (userId, updates) => {
        // Security: Ensure users can't update username via this general method if we want to lock it
        const { username, ...safeUpdates } = updates;

        const { data, error } = await supabase
            .from('profiles')
            .update(safeUpdates)
            .eq('id', userId)
            .select()
            .single();

        if (error) throw error;
        return data;
    },

    /**
     * Create/Complete profile (for scenarios where trigger didn't fire or username matches needed)
     * @param {Object} profileData 
     */
    upsertProfile: async (profileData) => {
        const { data, error } = await supabase
            .from('profiles')
            .upsert(profileData)
            .select()
            .single();

        if (error) throw error;
        return data;
    }
};
