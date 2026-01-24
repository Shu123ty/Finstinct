
const { Client } = require('pg');
require('dotenv').config();

const client = new Client({
    connectionString: process.env.DATABASE_URL,
});

async function inspectPolicies() {
    try {
        await client.connect();

        console.log("Fetching RLS Policies for 'game_state'...");

        const res = await client.query(`
            SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
            FROM pg_policies
            WHERE tablename = 'game_state';
        `);

        if (res.rows.length === 0) {
            console.log("No policies found for 'game_state'. (Is RLS enabled?)");
        } else {
            console.table(res.rows);
        }

        const rlsCheck = await client.query(`
            SELECT relname, relrowsecurity 
            FROM pg_class 
            WHERE relname = 'game_state';
        `);
        console.log("RLS Enabled Status:", rlsCheck.rows[0]);

    } catch (err) {
        console.error("Policy inspection error:", err);
    } finally {
        await client.end();
    }
}

inspectPolicies();
