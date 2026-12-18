import { attachDatabasePool } from '@neon/functions';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { Pool } from 'pg';
import { createApi } from './api';

const pool = new Pool({ connectionString: process.env.DATABASE_URL!, max: 5 });
attachDatabasePool(pool);
const jwks = createRemoteJWKSet(new URL(process.env.NEON_AUTH_JWKS_URL!));
const issuer = new URL(process.env.NEON_AUTH_BASE_URL!).origin;

export default createApi(async token => {
  const { payload } = await jwtVerify(token, jwks, { issuer, requiredClaims: ['sub', 'exp'] });
  return payload.sub;
}, (sql, values) => pool.query(sql, values));
