
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://awlnibhrwothqsmvsies.supabase.co';
const SUPABASE_KEY = 'sb_publishable_ZqaZpDwsmQ_4pGGY1xJGdA_HxjTi3s6';

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

async function testConnection() {
    console.log(`Testing connection to ${SUPABASE_URL}...`);
    try {
        const { data, error } = await supabase.from('profiles').select('count', { count: 'exact', head: true });

        if (error) {
            console.error('Connection FAILED:', error.message);
            console.error('Code:', error.code);
            console.log('NOTE: If the error is regarding the API Key format, it proves this key is incompatible.');
        } else {
            console.log('Connection SUCCESS! The key works.');
        }
    } catch (err) {
        console.error('Unexpected error:', err);
    }
}

testConnection();
