import dotenv from 'dotenv';

dotenv.config();

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd: process.env.NODE_ENV === 'production',
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGO_URI || '',
  jwtSecret: process.env.JWT_SECRET || '',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  // RENDER_EXTERNAL_URL is set automatically on Render when CLIENT_URL is left blank.
  clientUrl: (process.env.CLIENT_URL || process.env.RENDER_EXTERNAL_URL || 'http://localhost:5173').replace(/\/$/, ''),
  admin: {
    name: process.env.ADMIN_NAME || 'Prabesh',
    email: process.env.ADMIN_EMAIL || 'prabesh@promech.com',
    password: process.env.ADMIN_PASSWORD || 'admin123',
  },
  google: {
    clientId: process.env.GOOGLE_CLIENT_ID || '',
  },
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
  },
  khalti: {
    secretKey: process.env.KHALTI_SECRET_KEY || '',
    baseUrl: (process.env.KHALTI_BASE_URL || 'https://dev.khalti.com/api/v2').replace(/\/$/, ''),
  },
  smtp: {
    host: process.env.SMTP_HOST || '',
    port: Number(process.env.SMTP_PORT) || 587,
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.MAIL_FROM || 'ProMech Solutions <no-reply@promech.com>',
  },
};

if (!env.jwtSecret) {
  if (env.isProd) {
    throw new Error('JWT_SECRET must be set in production');
  }
  env.jwtSecret = 'dev-only-insecure-secret-change-me';
  console.warn('[env] JWT_SECRET not set - using an insecure development secret');
}

export default env;
