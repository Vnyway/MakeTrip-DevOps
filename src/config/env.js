const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const required = ['JWT_SECRET'];

if (!process.env.DATABASE_URL) {
  required.push('DB_HOST', 'DB_PORT', 'DB_NAME', 'DB_USER', 'DB_PASSWORD');
}

for (const key of required) {
  if (!process.env[key]) {
    throw new Error(`Missing required env var: ${key}`);
  }
}

function optionalAwsConfig() {
  const region = (process.env.AWS_REGION || '').trim();
  const accessKeyId = (process.env.AWS_ACCESS_KEY_ID || '').trim();
  const secretAccessKey = (process.env.AWS_SECRET_ACCESS_KEY || '').trim();
  const bucket = (process.env.S3_BUCKET || '').trim();

  if (!region && !accessKeyId && !secretAccessKey && !bucket) {
    return null;
  }

  if (!region || !accessKeyId || !secretAccessKey || !bucket) {
    throw new Error(
      'Incomplete AWS S3 configuration. Set AWS_REGION, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, and S3_BUCKET together.',
    );
  }

  return {
    region,
    accessKeyId,
    secretAccessKey,
    bucket,
  };
}

function optionalCloudinaryConfig() {
  const cloudName = (process.env.CLOUDINARY_CLOUD_NAME || '').trim();
  const apiKey = (process.env.CLOUDINARY_API_KEY || '').trim();
  const apiSecret = (process.env.CLOUDINARY_API_SECRET || '').trim();

  if (!cloudName && !apiKey && !apiSecret) return null;
  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error(
      'Incomplete Cloudinary configuration. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET together.',
    );
  }

  return { cloudName, apiKey, apiSecret };
}

function dbConfig() {
  const useSsl =
    process.env.DB_SSL === 'true' ||
    (Boolean(process.env.DATABASE_URL) && process.env.DB_SSL !== 'false');

  const ssl = useSsl ? { rejectUnauthorized: false } : false;

  if (process.env.DATABASE_URL) {
    return {
      connectionString: process.env.DATABASE_URL,
      ssl,
    };
  }

  return {
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    ssl,
  };
}

const corsOrigins = (process.env.CORS_ORIGIN || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

module.exports = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT || 4000),
  aws: optionalAwsConfig(),
  cloudinary: optionalCloudinaryConfig(),
  jwt: {
    secret: process.env.JWT_SECRET,
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  },
  db: dbConfig(),
  corsOrigins,
};
