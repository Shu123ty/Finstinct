
const { Client } = require('pg');
require('dotenv').config();

const client = new Client({
    connectionString: process.env.DATABASE_URL,
});

async function listTables() {
    try {
        await client.connect();

        console.log("Listing tables in 'public' schema:");

        const res = await client.query(`
            SELECT table_name 
            FROM information_schema.tables 
            WHERE table_schema = 'public'
        `);

        console.table(res.rows);

    } catch (err) {
        console.error("Error listing tables:", err);
    } finally {
        await client.end();
    }
}

listTables();
