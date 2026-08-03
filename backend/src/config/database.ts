import { Pool, PoolClient } from 'pg';
import { config } from '../config/index.js';

let pool: Pool | null = null;

export const getPool = (): Pool => {
  if (!pool) {
    pool = new Pool({
      host: config.db.host,
      port: config.db.port,
      user: config.db.user,
      password: config.db.password,
      database: config.db.database,
      max: 20,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 2000,
    });

    pool.on('error', (err) => {
      console.error('Unexpected error on idle client', err);
    });
  }
  return pool;
};

export const getClient = async (): Promise<PoolClient> => {
  const client = await getPool().connect();
  return client;
};

export const query = async (text: string, params?: any[]) => {
  const start = Date.now();
  try {
    const result = await getPool().query(text, params);
    const duration = Date.now() - start;
    
    if (config.env === 'development') {
      console.log('Executed query', { text: text.substring(0, 100), duration, rows: result.rowCount });
    }
    
    return result;
  } catch (error) {
    console.error('Database query error', { text: text.substring(0, 100), error });
    throw error;
  }
};

// Health check
export const checkDatabaseConnection = async (): Promise<boolean> => {
  try {
    await getPool().query('SELECT 1');
    return true;
  } catch (error) {
    console.error('Database health check failed', error);
    return false;
  }
};
