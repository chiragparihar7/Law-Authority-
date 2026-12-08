import { Schema, model, type InferSchemaType } from "mongoose";

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    passwordHash: { type: String, required: true, select: false },
    role: {
      type: String,
      enum: ["reader", "author", "reviewer", "editor", "admin"],
      default: "reader",
      index: true,
    },
    status: { type: String, enum: ["active", "suspended"], default: "active" },
  },
  { timestamps: true },
);
export type UserDocument = InferSchemaType<typeof userSchema>;
export const User = model("User", userSchema);
