import mongoose from "mongoose";

export type TripStatus = "planned" | "booked" | "completed" | "cancelled";

export interface TripDoc {
  userId: string;
  destination: string;
  startDate: string;
  endDate: string;
  travelers: number;
  budget: number;
  preferences: string[];
  status: TripStatus;
  image?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

const tripSchema = new mongoose.Schema<TripDoc>(
  {
    userId: { type: String, required: true, index: true },
    destination: { type: String, required: true },
    startDate: { type: String, required: true },
    endDate: { type: String, required: true },
    travelers: { type: Number, default: 1 },
    budget: { type: Number, default: 0 },
    preferences: { type: [String], default: [] },
    status: {
      type: String,
      enum: ["planned", "booked", "completed", "cancelled"],
      default: "planned"
    },
    image: { type: String, default: "" }
  },
  { timestamps: true }
);

tripSchema.index({ userId: 1, createdAt: -1 });

export const TripModel =
  (mongoose.models.Trip as mongoose.Model<TripDoc>) ||
  mongoose.model<TripDoc>("Trip", tripSchema);
