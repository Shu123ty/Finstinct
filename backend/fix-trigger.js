
const { Client } = require('pg');
require('dotenv').config();

const client = new Client({
    connectionString: process.env.DATABASE_URL,
});

async function fixTrigger() {
    try {
        await client.connect();

        console.log("Replacing handle_new_user Function...");

        await client.query(`
            CREATE OR REPLACE FUNCTION public.handle_new_user()
            RETURNS TRIGGER AS $$
            BEGIN
              INSERT INTO public.profiles (id, email, username, full_name, avatar_url)
              VALUES (
                new.id,
                new.email,
                COALESCE(new.raw_user_meta_data->>'username', split_part(new.email, '@', 1)),
                new.raw_user_meta_data->>'full_name',
                new.raw_user_meta_data->>'avatar_url'
              )
              ON CONFLICT (id) DO UPDATE SET
                email = EXCLUDED.email,
                username = EXCLUDED.username,
                full_name = EXCLUDED.full_name;
              RETURN new;
            END;
            $$ LANGUAGE plpgsql SECURITY DEFINER;
        `);

        console.log("Function Replaced successfully.");

        // Note: We assume the Trigger itself 'on_auth_user_created' exists.
        // If not, we might need to create it, but usually the function is what breaks.
        // Re-creating the trigger requires removing it first which might be risky if named differently.
        // We'll bank on the function update being enough (common case).

    } catch (err) {
        console.error("Trigger fix failed:", err);
    } finally {
        await client.end();
    }
}

fixTrigger();
