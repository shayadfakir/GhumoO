import mongoose from "mongoose";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  structuredType?: "none" | "destinations" | "budget" | "itinerary" | "confirmation";
  structuredData?: any;
  timestamp: Date;
}

export interface ConversationSlots {
  destination?: string;
  startingLocation?: string;
  duration_days?: number;
  budget?: number;
  travelers?: number;
  interests?: string[];
  pace?: string;
  transport_mode?: string;
  pendingConfirmation?: "save_trip" | null;
}

export interface ChatSessionDoc {
  sessionId: string;
  userId?: string;
  slots: ConversationSlots;
  messages: ChatMessage[];
  createdAt: Date;
  updatedAt: Date;
}

const chatMessageSchema = new mongoose.Schema<ChatMessage>(
  {
    id: { type: String, required: true },
    role: { type: String, enum: ["user", "assistant", "system"], required: true },
    content: { type: String, required: true },
    structuredType: {
      type: String,
      enum: ["none", "destinations", "budget", "itinerary", "confirmation"],
      default: "none",
    },
    structuredData: { type: mongoose.Schema.Types.Mixed },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: false }
);

const conversationSlotsSchema = new mongoose.Schema<ConversationSlots>(
  {
    destination: { type: String },
    startingLocation: { type: String },
    duration_days: { type: Number },
    budget: { type: Number },
    travelers: { type: Number },
    interests: { type: [String], default: [] },
    pace: { type: String, default: "balanced" },
    transport_mode: { type: String, default: "car" },
    pendingConfirmation: { type: String, default: null },
  },
  { _id: false }
);

const chatSessionSchema = new mongoose.Schema<ChatSessionDoc>(
  {
    sessionId: { type: String, required: true, unique: true, index: true },
    userId: { type: String, index: true },
    slots: { type: conversationSlotsSchema, default: () => ({}) },
    messages: { type: [chatMessageSchema], default: [] },
  },
  { timestamps: true }
);

chatSessionSchema.index({ userId: 1, updatedAt: -1 });

export const ChatSessionModel =
  (mongoose.models.ChatSession as mongoose.Model<ChatSessionDoc>) ||
  mongoose.model<ChatSessionDoc>("ChatSession", chatSessionSchema);
