import dotenv from 'dotenv';

dotenv.config();

export const config = {
  // Database
  db: {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432'),
    user: process.env.DB_USER || 'ai_chat',
    password: process.env.DB_PASSWORD || 'ai_chat_dev_password',
    database: process.env.DB_NAME || 'ai_chat_db',
  },

  // Redis
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379'),
    password: process.env.REDIS_PASSWORD || 'ai_chat_redis_password',
  },

  // S3 / MinIO
  s3: {
    endpoint: process.env.S3_ENDPOINT || 'http://localhost:9000',
    accessKey: process.env.S3_ACCESS_KEY || 'minio_admin',
    secretKey: process.env.S3_SECRET_KEY || 'minio_admin_password',
    bucket: process.env.S3_BUCKET || 'ai-chat-attachments',
    region: process.env.S3_REGION || 'us-east-1',
  },

  // JWT
  jwt: {
    secret: process.env.JWT_SECRET || 'dev_jwt_secret_change_in_production_minimum_32_chars',
    refreshSecret: process.env.JWT_REFRESH_SECRET || 'dev_refresh_secret_change_in_production_minimum_32_chars',
    expiresIn: process.env.JWT_EXPIRES_IN || '15m',
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  },

  // Encryption (AES-256-GCM)
  encryption: {
    key: process.env.ENCRYPTION_KEY || 'dev_encryption_key_must_be_32_bytes_long!!',
  },

  // GitHub OAuth
  github: {
    clientId: process.env.GITHUB_CLIENT_ID || '',
    clientSecret: process.env.GITHUB_CLIENT_SECRET || '',
    callbackUrl: process.env.GITHUB_CALLBACK_URL || 'http://localhost:5173/auth/github/callback',
  },

  // AI Providers
  ai: {
    openai: {
      apiKey: process.env.OPENAI_API_KEY || '',
    },
    anthropic: {
      apiKey: process.env.ANTHROPIC_API_KEY || '',
    },
    alibaba: {
      apiKey: process.env.ALIBABA_CLOUD_API_KEY || '',
    },
  },

  // Server
  server: {
    port: parseInt(process.env.BACKEND_PORT || '3000'),
    corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  },

  // File uploads
  uploads: {
    maxFileSizeMB: parseInt(process.env.MAX_FILE_SIZE_MB || '50'),
    allowedMimeTypes: (process.env.ALLOWED_FILE_TYPES || '').split(','),
  },

  // Environment
  env: process.env.NODE_ENV || 'development',
};

// Validar que ENCRYPTION_KEY tenga exactamente 32 bytes
if (config.encryption.key.length !== 32) {
  console.warn('⚠️  WARNING: ENCRYPTION_KEY debe tener exactamente 32 caracteres para AES-256');
}
