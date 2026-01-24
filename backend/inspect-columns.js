
const { Client } = require('pg');
require('dotenv').config();

const client = new Client({
    connectionString: process.env.DATABASE_URL,
});

async function inspectColumns() {
    try {
        await client.connect();

        const tables = ['GameState', 'PortfolioItem', 'Transaction'];

        for (const table of tables) {
            console.log(`\n--- Columns for ${table} ---`);
            const res = await client.query(`
                SELECT column_name, data_type 
                FROM information_schema.columns 
                WHERE table_name = '${table}';
            `);
            console.table(res.rows);
        }

    } catch (err) {
        console.error("Column inspection error:", err);
    } finally {
        await client.end();
    }
}

inspectColumns();
