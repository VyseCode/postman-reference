import mongoose from "mongoose";

type MongooseCache = {
  connection: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
};

declare global {
  var mongooseCache: MongooseCache | undefined;
}

const cache = global.mongooseCache ?? { connection: null, promise: null };
global.mongooseCache = cache;

export async function connectDb() {
  if (cache.connection) return cache.connection;
  if (!cache.promise) {
    const uri = process.env.MONGODB_URI ?? "mongodb://127.0.0.1:27017/postman_ref";
    cache.promise = mongoose.connect(uri, { bufferCommands: false });
  }
  try {
    cache.connection = await cache.promise;
    return cache.connection;
  } catch (error) {
    cache.promise = null;
    throw error;
  }
}
