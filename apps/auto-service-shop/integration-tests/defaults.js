const { databaseUrl } = require('./template-database');

process.env.DB_HOST ??= 'localhost';
process.env.DB_PORT ??= process.env.SHOP_TEST_DB_PORT ?? '55432';
process.env.DB_USERNAME ??= 'postgres';
process.env.DB_PASSWORD ??= 'postgres';
process.env.DATABASE_URL ??= databaseUrl('medusa');
process.env.JWT_SECRET ??= 'jest-only-jwt-secret';
process.env.COOKIE_SECRET ??= 'jest-only-cookie-secret';
process.env.STORE_CORS ??= 'http://localhost:4321';
process.env.ADMIN_CORS ??= 'http://localhost:9000';
process.env.AUTH_CORS ??= 'http://localhost:9000';
process.env.LIVE_QUOTE_CACHE_SECONDS ??= '0';
process.env.STORE_WRITES_PER_MINUTE ??= '100000';
process.env.STORE_SEARCHES_PER_MINUTE ??= '100000';
process.env.SHOP_PREVIEW_TOKEN ??= 'jest-only-shop-preview-token-0123456789';

for (const name of [
  'FILE_URL',
  'S3_ENDPOINT',
  'S3_REGION',
  'S3_ACCESS_KEY_ID',
  'S3_SECRET_ACCESS_KEY',
  'S3_PUBLIC_BUCKET',
  'S3_PRIVATE_BUCKET',
]) {
  process.env[name] ??= '';
}

process.env.TYPESENSE_HOST ??= '127.0.0.1';
process.env.TYPESENSE_PORT ??= process.env.SHOP_TEST_TYPESENSE_PORT ?? '58108';
process.env.TYPESENSE_PROTOCOL ??= 'http';
process.env.TYPESENSE_API_KEY ??= 'xyz';
