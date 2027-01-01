import mongoose from "mongoose";

const UserSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ["user", "judge"], default: "user" },
    teamCode: {
      type: String,
      default: "",
      uppercase: true,
      trim: true,
      maxlength: 24,
      index: true,
    },
  },
  { timestamps: true }
);

export const User = mongoose.model("User", UserSchema);
