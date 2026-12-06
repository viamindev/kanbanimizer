// import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-serverless';
import { env } from '../config/env';

// const sql = neon(env.DATABASE_URL);
// export const db = drizzle({ client: sql });

export const db = drizzle(env.DATABASE_URL);
