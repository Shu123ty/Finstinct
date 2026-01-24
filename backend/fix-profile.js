
require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
    console.error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env");
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function fixProfile() {
    const emailToFind = 'fenacav906@gxuzi.com'; // User's email from screenshot

    console.log(`Looking up user: ${emailToFind} ...`);

    // 1. Get User ID from Auth
    const { data: { users }, error: userError } = await supabase.auth.admin.listUsers();

    if (userError) {
        console.error("Error listing users:", userError);
        return;
    }

    const user = users.find(u => u.email === emailToFind);

    if (!user) {
        console.error("User NOT found in Auth table. They need to Sign Up first.");
        return;
    }

    console.log(`Found User ID: ${user.id}`);
    console.log(`Last Sign In: ${user.last_sign_in_at}`);

    // 2. Check Profile in Public Table
    const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .maybeSingle();

    if (profileError) {
        console.error("Error checking profile:", profileError);
    }

    if (profile) {
        console.log("Profile EXISTS:", profile);
    } else {
        console.warn("Profile MISSING! Attempting to fix...");

        // 3. Create Profile
        const newProfile = {
            id: user.id,
            email: user.email,
            username: user.user_metadata?.username || user.email.split('@')[0],
            full_name: user.user_metadata?.full_name || 'User',
            avatar_url: '',
            updated_at: new Date()
        };

        const { data: inserted, error: insertError } = await supabase
            .from('profiles')
            .insert(newProfile)
            .select()
            .single();

        if (insertError) {
            console.error("Failed to create profile:", insertError);
        } else {
            console.log("SUCCESS: Created missing profile:", inserted);
            console.log("User should now be able to log in.");
        }
    }
}

fixProfile();
