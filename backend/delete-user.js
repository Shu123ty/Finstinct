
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

async function deleteUser() {
    const emailToDelete = 'fenacav906@gxuzi.com';

    console.log(`Searching for user: ${emailToDelete}...`);

    // 1. Find User ID
    const { data: { users }, error: listError } = await supabase.auth.admin.listUsers();

    if (listError) {
        console.error("Error listing users:", listError);
        return;
    }

    const user = users.find(u => u.email === emailToDelete);

    if (!user) {
        console.log("User not found. They are already deleted!");
        return;
    }

    console.log(`Found ID: ${user.id}. Deleting...`);

    // 2. Delete from Profiles (Public Table)
    const { error: profileError } = await supabase
        .from('profiles')
        .delete()
        .eq('id', user.id);

    if (profileError) console.warn("Error deleting profile (might be cascade already):", profileError.message);

    // 3. Delete from Auth (Admin)
    const { error: deleteError } = await supabase.auth.admin.deleteUser(user.id);

    if (deleteError) {
        console.error("Failed to delete auth user:", deleteError);
    } else {
        console.log("SUCCESS: User deleted permanently.");
    }
}

deleteUser();
