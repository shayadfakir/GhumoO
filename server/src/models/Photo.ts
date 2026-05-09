import mongoose from "mongoose";

export interface PhotoDoc {
  username: string;
  url: string;
  caption?: string | null;
  location?: string | null;
  hashtags: string[];
  submitToIg: boolean;
  consent: boolean;
  status: "draft" | "submitted" | "approved" | "published";
  createdAt: Date;
}

const photoSchema = new mongoose.Schema<PhotoDoc>(
  {
    username: { type: String, required: true, index: true },
    url: { type: String, required: true },
    caption: { type: String, default: "" },
    location: { type: String, default: "" },
    hashtags: { type: [String], default: [] },
    submitToIg: { type: Boolean, default: false },
    consent: { type: Boolean, default: false },
    status: { type: String, default: "draft" }
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export const PhotoModel =
  (mongoose.models.Photo as mongoose.Model<PhotoDoc>) ||
  mongoose.model<PhotoDoc>("Photo", photoSchema);

