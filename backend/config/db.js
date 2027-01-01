import mongoose from "mongoose";

export function isDBConnected() {
  return mongoose.connection.readyState === 1;
}

export async function connectDB() {
  const uri = process.env.MONGODB_URI?.trim();

  if (!uri) {
    console.log("MONGODB_URI not set — running without database persistence.");
    return false;
  }

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000,
    });
    console.log("MongoDB Atlas connected.");
    return true;
  } catch (err) {
    console.error("MongoDB connection failed (continuing without DB):", err.message);
    return false;
  }
}
