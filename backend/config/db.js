import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import env from './env.js';

mongoose.set('strictQuery', true);

const LOCAL_DB_PATH = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '.data', 'db');
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

let localServer = null;

/**
 * Starts a bundled MongoDB that stores its files in backend/.data/db, so data
 * survives restarts without a separate MongoDB installation.
 */
const startLocalServer = async () => {
  const { MongoMemoryServer } = await import('mongodb-memory-server');
  fs.mkdirSync(LOCAL_DB_PATH, { recursive: true });

  let lastError;
  // A previous instance may still be releasing the data directory right after a restart.
  for (let attempt = 1; attempt <= 6; attempt += 1) {
    try {
      return await MongoMemoryServer.create({ instance: { dbPath: LOCAL_DB_PATH, storageEngine: 'wiredTiger' } });
    } catch (err) {
      lastError = err;
      await sleep(1500);
    }
  }
  throw lastError;
};

export const connectDB = async () => {
  let uri = env.mongoUri;
  let isLocal = false;

  if (!uri) {
    if (env.isProd) throw new Error('MONGO_URI must be set in production');
    localServer = await startLocalServer();
    uri = localServer.getUri('promech-solution');
    isLocal = true;
    console.warn(`[db] MONGO_URI not set - using the bundled local MongoDB (data is kept in ${LOCAL_DB_PATH})`);
  }

  await mongoose.connect(uri);
  console.log(`[db] MongoDB connected: ${mongoose.connection.host}/${mongoose.connection.name}`);
  return { isLocal };
};

export const disconnectDB = async () => {
  await mongoose.disconnect();
  if (localServer) await localServer.stop({ doCleanup: false });
};
