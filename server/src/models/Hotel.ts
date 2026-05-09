import mongoose from "mongoose";

export interface HotelDoc {
  id: number;
  name: string;
  location?: string | null;
  image?: string | null;
  roomType?: string | null;
  avgCostPerNight: number;
  rating: number;
  amenities: string[];
}

const hotelSchema = new mongoose.Schema<HotelDoc>(
  {
    id: { type: Number, required: true, unique: true, index: true },
    name: { type: String, required: true, index: true },
    location: { type: String, default: "" },
    image: { type: String, default: "" },
    roomType: { type: String, default: "" },
    avgCostPerNight: { type: Number, default: 0 },
    rating: { type: Number, default: 0 },
    amenities: { type: [String], default: [] }
  },
  { timestamps: false }
);

export const HotelModel =
  (mongoose.models.Hotel as mongoose.Model<HotelDoc>) ||
  mongoose.model<HotelDoc>("Hotel", hotelSchema);

