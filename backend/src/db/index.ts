import { drizzle } from 'drizzle-orm/neon-serverless';
import { env } from '../config/env';


export const db = drizzle(env.DATABASE_URL);
