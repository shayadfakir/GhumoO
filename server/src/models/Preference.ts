import mongoose from "mongoose";

export interface PreferenceDoc {
  username: string;
  historyTags: string[];
  hotelStyle?: string | null;
}

const preferenceSchema = new mongoose.Schema<PreferenceDoc>(
  {
    username: { type: String, required: true, unique: true, index: true },
    historyTags: { type: [String], default: [] },
    hotelStyle: { type: String, default: null }
  },
  { timestamps: false }
);

export const PreferenceModel =
  (mongoose.models.Preference as mongoose.Model<PreferenceDoc>) ||
  mongoose.model<PreferenceDoc>("Preference", preferenceSchema);

