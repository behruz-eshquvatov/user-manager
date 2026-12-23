import { Pool } from 'pg';
const hasDatabaseUrl = Boolean(process.env.DATABASE_URL);

const pool = new Pool(
    hasDatabaseUrl
        ? {
            connectionString: process.env.DATABASE_URL,
            ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
        }
        : {
            host: 'localhost',
            port: 5432,
            database: 'postgres',
            user: 'postgres',
            password: 'postgres',
        }
);

pool.on('error', (err) => {
    console.error('PostgreSQL error:', err);
});

export {pool}