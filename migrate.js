import { Client } from 'pg';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Database connection config
const config = {
  connectionString: 'postgresql://postgres.qznpjvyirfbjoggryqfz:eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InF6bnBqdnlpcmZiam9nZ3J5cWZ6Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2NzQxOTc1NiwiZXhwIjoyMDgyOTk1NzU2fQ.7mRtp_NenKoOgtdYay8Zm2wKz6VCBnRfCRHbgcolmjA@db.qznpjvyirfbjoggryqfz.supabase.co:5432/postgres?pgbouncer=true&connection_limit=1',
  ssl: { rejectUnauthorized: false }
};

async function runMigration() {
  const client = new Client(config);

  try {
    console.log('Connecting to database...');
    await client.connect();
    console.log('Connected successfully!');

    // Read the migration file
    const migrationPath = path.join(__dirname, 'supabase', 'migrations', '20240103000000_initial_schema.sql');
    const migrationSQL = fs.readFileSync(migrationPath, 'utf8');

    console.log('Running migration...');
    await client.query(migrationSQL);
    console.log('Migration completed successfully!');

  } catch (error) {
    console.error('Error:', error);
  } finally {
    await client.end();
    console.log('Connection closed.');
  }
}

runMigration();