import mongoose from "mongoose";
import { hasMongoUri } from "@/lib/env";

interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
}

declare global {
  var __truestayMongooseCache: MongooseCache | undefined;
}

const cached: MongooseCache = global.__truestayMongooseCache ?? {
  conn: null,
  promise: null,
};

if (!global.__truestayMongooseCache) {
  global.__truestayMongooseCache = cached;
}

export async function connectDB(): Promise<typeof mongoose> {
  if (!hasMongoUri()) {
    throw new Error("MONGODB_URI is not configured. Set it in .env.local to connect to MongoDB Atlas.");
  }

  if (cached.conn && mongoose.connection.readyState === 1) {
    return cached.conn;
  }

  if (!cached.promise) {
    const uri = process.env.MONGODB_URI!.trim();
    cached.promise = mongoose
      .connect(uri, {
        bufferCommands: false,
        maxPoolSize: 10,
        serverSelectionTimeoutMS: 5000,
      })
      .then((instance) => {
        cached.conn = instance;
        return instance;
      })
      .catch((err) => {
        cached.promise = null;
        throw err;
      });
  }

  return cached.promise;
}

export async function tryConnectDB(): Promise<boolean> {
  if (!hasMongoUri()) return false;
  try {
    await connectDB();
    return true;
  } catch {
    return false;
  }
}
