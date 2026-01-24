
require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
    console.error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env");
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function checkConflicts() {
    const email = 'shubhayumukherjee349@gmail.com';
    const username = 'shubhayu3007';

    console.log(`Checking conflicts for:`);
    console.log(`Email: ${email}`);
    console.log(`Username: ${username}`);

    const { data: byEmail, error: e1 } = await supabase
        .from('profiles')
        .select('*')
        .eq('email', email);

    const { data: byUsername, error: e2 } = await supabase
        .from('profiles')
        .select('*')
        .eq('username', username);

    if (byEmail && byEmail.length > 0) {
        console.log("CONFLICT FOUND: Email already exists in profiles:", byEmail);
    } else {
        console.log("No conflict by email.");
    }

    if (byUsername && byUsername.length > 0) {
        console.log("CONFLICT FOUND: Username already exists in profiles:", byUsername);
    } else {
        console.log("No conflict by username.");
    }

    // Also check Auth users just in case
    const { data: { users }, error: uErr } = await supabase.auth.admin.listUsers();
    if (users) {
        const foundUser = users.find(u => u.email === email);
        if (foundUser) {
            console.log("CONFLICT FOUND: User already exists in Auth:", foundUser.id);
        } else {
            console.log("No conflict in Auth (User does not exist yet).");
        }
    }
}

checkConflicts();
