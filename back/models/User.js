
import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true
    },

    password: {
      type: String,
      required: true,
      select: false
    },

    age: {
      type: Number,
      min: 18,
      required: true
    },

    gender: {
      type: String,
      enum: ["male", "female", "other"],
      required: true
    },

    country: {
      type: String,
      required: true
    },

    preferredGender: {
      type: String,
      enum: ["any", "male", "female", "other"],
      default: "any"
    },

    preferredCountry: {
      type: String,
      default: "any"
    },

    role: {
      type: String,
      enum: ["user", "admin"],
      default: "user"
    },

    isBanned: {
      type: Boolean,
      default: false
    },

    blockedUsers: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: "User"
    }]
  },
  { timestamps: true }
);

const User = mongoose.model("User", userSchema);

export default User;
