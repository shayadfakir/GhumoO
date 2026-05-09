import mongoose from "mongoose";

export interface PlaceDoc {
  id: number;
  name: string;
  destination?: string;
  description: string;
  tags: string[];
  popularity: number;
  avgCostPerPerson: number;
  durationDays: number;
  region?: string;
  image?: string;
  coordinates?: { lat: number; lng: number } | null;
}

const placeSchema = new mongoose.Schema<PlaceDoc>(
  {
    id: { type: Number, required: true, unique: true, index: true },
    name: { type: String, required: true, index: true },
    destination: { type: String },
    description: { type: String, default: "" },
    tags: { type: [String], default: [] },
    popularity: { type: Number, default: 50 },
    avgCostPerPerson: { type: Number, default: 0 },
    durationDays: { type: Number, default: 1 },
    region: { type: String, default: "" },
    image: { type: String, default: "" },
    coordinates: {
      lat: { type: Number },
      lng: { type: Number }
    }
  },
  { timestamps: false }
);

export const PlaceModel =
  (mongoose.models.Place as mongoose.Model<PlaceDoc>) ||
  mongoose.model<PlaceDoc>("Place", placeSchema);

