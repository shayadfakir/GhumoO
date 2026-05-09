import mongoose from "mongoose";

export type UserRole = "admin" | "traveler";

export interface UserDoc {
  username: string;
  passwordHash: string;
  role: UserRole;
  createdAt: Date;
}

const userSchema = new mongoose.Schema<UserDoc>(
  {
    username: { type: String, required: true, unique: true, index: true },
    passwordHash: { type: String, required: true },
    role: { type: String, required: true, default: "traveler" }
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export const UserModel =
  (mongoose.models.User as mongoose.Model<UserDoc>) ||
  mongoose.model<UserDoc>("User", userSchema);

