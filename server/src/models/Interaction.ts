import mongoose from "mongoose";

export type InteractionAction =
  | "destination_view"
  | "destination_save"
  | "recommendation_click"
  | "recommendation_feedback"
  | "trip_create"
  | "trip_complete";

export interface InteractionDoc {
  userId: string;
  action: InteractionAction;
  placeId?: number;
  placeName?: string;
  destination?: string;
  category?: string;
  tags?: string[];
  metadata?: Record<string, unknown>;
  createdAt: Date;
}

const interactionSchema = new mongoose.Schema<InteractionDoc>(
  {
    userId: { type: String, required: true, index: true },
    action: {
      type: String,
      required: true,
      enum: [
        "destination_view",
        "destination_save",
        "recommendation_click",
        "recommendation_feedback",
        "trip_create",
        "trip_complete",
      ],
      index: true,
    },
    placeId: { type: Number, index: true },
    placeName: { type: String, default: "" },
    destination: { type: String, default: "" },
    category: { type: String, default: "" },
    tags: { type: [String], default: [] },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
    createdAt: { type: Date, default: Date.now, index: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

// Compound index for fast user personalization queries
interactionSchema.index({ userId: 1, action: 1, createdAt: -1 });

export const InteractionModel =
  (mongoose.models.Interaction as mongoose.Model<InteractionDoc>) ||
  mongoose.model<InteractionDoc>("Interaction", interactionSchema);
