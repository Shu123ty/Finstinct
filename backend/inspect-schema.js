
const { Client } = require('pg');
require('dotenv').config();

const client = new Client({
    connectionString: process.env.DATABASE_URL,
});

async function inspectSchema() {
    try {
        await client.connect();

        const res = await client.query(`
            SELECT column_name, data_type, is_nullable
            FROM information_schema.columns
            WHERE table_schema = 'public'
            AND table_name = 'profiles';
        `);

        console.log("Schema for public.profiles:");
        console.table(res.rows);

    } catch (err) {
        console.error("Schema inspection error:", err);
    } finally {
        await client.end();
    }
}

inspectSchema();
