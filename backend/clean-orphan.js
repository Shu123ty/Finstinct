
require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
    console.error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env");
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
    auth: {
        autoRefreshToken: false,
        persistSession: false
    }
});

async function cleanOrphan() {
    const emailToDelete = 'fenacav906@gxuzi.com';
    const usernameToDelete = 'shubhayu3005'; // Also check the old username just in case

    console.log(`Cleaning up orphaned data for: ${emailToDelete}...`);

    // 1. Delete by Email
    const { data: d1, error: e1 } = await supabase
        .from('profiles')
        .delete()
        .eq('email', emailToDelete)
        .select();

    if (e1) console.error("Error deleting by email:", e1.message);
    else if (d1 && d1.length > 0) console.log("Deleted orphaned profile (by email):", d1);
    else console.log("No profile found by email.");

    // 2. Delete by Username (Auth/Unique constraint might block new username if old one persists)
    const { data: d2, error: e2 } = await supabase
        .from('profiles')
        .delete()
        .eq('username', usernameToDelete)
        .select();

    if (e2) console.error("Error deleting by username:", e2.message);
    else if (d2 && d2.length > 0) console.log("Deleted orphaned profile (by username):", d2);
    else console.log("No profile found by username.");

    console.log("Cleanup complete.");
}

cleanOrphan();
