import mongoose from 'mongoose';
export const connectDb = (env) =>
  mongoose.connect(env.MONGODB_URI, {
    maxPoolSize: 10,
    autoIndex: env.NODE_ENV !== 'production',
    serverSelectionTimeoutMS: 10000,
  });
export const disconnectDb = () => mongoose.disconnect();
export const isReady = () => mongoose.connection.readyState === 1;
