const mongoose = require('mongoose');

const FALLBACK_URI = 'mongodb://127.0.0.1:27017/hirehub';

const connectDB = async (uri) => {
  let mongoUri = uri || process.env.MONGO_URI;
  if (!mongoUri) {
    console.warn(
      `⚠  MONGO_URI is not set — falling back to local MongoDB at ${FALLBACK_URI}. ` +
        'Set MONGO_URI in server/.env to use a different database.'
    );
    mongoUri = FALLBACK_URI;
  }
  try {
    const conn = await mongoose.connect(mongoUri);
    console.log(`MongoDB connected: ${conn.connection.host}`);
    return conn;
  } catch (err) {
    // Human-readable failure instead of a raw Mongoose stack dump.
    throw new Error(
      `Could not connect to MongoDB (${err.message}). ` +
        'Check that MongoDB is running and that MONGO_URI in server/.env is correct.'
    );
  }
};

module.exports = connectDB;
