
const { Client } = require('pg');
require('dotenv').config();

const client = new Client({
    connectionString: process.env.DATABASE_URL,
});

async function fixPolicies() {
    try {
        await client.connect();

        console.log("Fixing RLS Policies...");

        const tables = ['GameState', 'PortfolioItem', 'Transaction'];

        for (const table of tables) {
            console.log(`Configuring ${table}...`);

            // 1. Enable RLS
            await client.query(`ALTER TABLE "public"."${table}" ENABLE ROW LEVEL SECURITY;`);

            // 2. Drop existing policies (to be safe)
            // Note: We need dynamic SQL for this usually, or just ignore errors if they don't exist.
            // Simplified: We'll just create new ones with unique names.

            // 3. Create Policy: Select own data
            await client.query(`
                DROP POLICY IF EXISTS "Enable read access for own data" ON "public"."${table}";
                CREATE POLICY "Enable read access for own data"
                ON "public"."${table}"
                FOR SELECT
                USING (auth.uid()::text = "userId");
            `);

            // 4. Create Policy: Insert own data
            await client.query(`
                DROP POLICY IF EXISTS "Enable insert access for own data" ON "public"."${table}";
                CREATE POLICY "Enable insert access for own data"
                ON "public"."${table}"
                FOR INSERT
                WITH CHECK (auth.uid()::text = "userId");
            `);

            // 5. Create Policy: Update own data
            await client.query(`
                DROP POLICY IF EXISTS "Enable update access for own data" ON "public"."${table}";
                CREATE POLICY "Enable update access for own data"
                ON "public"."${table}"
                FOR UPDATE
                USING (auth.uid()::text = "userId");
            `);

            // 6. Create Policy: Delete own data
            await client.query(`
                DROP POLICY IF EXISTS "Enable delete access for own data" ON "public"."${table}";
                CREATE POLICY "Enable delete access for own data"
                ON "public"."${table}"
                FOR DELETE
                USING (auth.uid()::text = "userId");
            `);
        }

        console.log("Success! RLS Policies applied.");

    } catch (err) {
        console.error("Policy fix failed:", err);
    } finally {
        await client.end();
    }
}

fixPolicies();
