import { readFile } from 'node:fs/promises';
import { Client } from 'pg';

if (!process.env.DATABASE_URL_UNPOOLED) throw new Error('Missing DATABASE_URL_UNPOOLED');
const database = new Client({
  connectionString: process.env.DATABASE_URL_UNPOOLED.replace('sslmode=require', 'sslmode=verify-full'),
  connectionTimeoutMillis: 15000,
});
try {
  await database.connect();
  const schema = await readFile(new URL('./schema.sql', import.meta.url), 'utf8');
  await database.query('BEGIN');
  await database.query(schema);
  await database.query('COMMIT');
  console.log('Ascend workspace schema ready.');
} finally {
  await database.end();
}
