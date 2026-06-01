// db.ts — Oracle Database connection pool
import oracledb from 'oracledb';
import dotenv from 'dotenv';

dotenv.config();

// Use Thin mode (no Oracle Client libraries required)
// oracledb.initOracleClient(); // Commented out - only needed for Thick mode

let pool: oracledb.Pool | null = null;

export async function getPool(): Promise<oracledb.Pool> {
  if (pool) return pool;

  pool = await oracledb.createPool({
    user:             process.env.DB_USER     || 'system',
    password:         process.env.DB_PASS     || '',
    connectString:    process.env.DB_HOST     || 'localhost:1521/XEPDB1',
    poolMin:          2,
    poolMax:          10,
    poolIncrement:    1,
  });

  return pool;
}

export async function closePool(): Promise<void> {
  if (pool) {
    await pool.close(0);
    pool = null;
  }
}

export default { getPool, closePool };
