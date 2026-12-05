import { Router, type Response } from "express";
import crypto from "node:crypto";
import { ChatSessionModel, type ChatMessage } from "../models/ChatSession.js";
import { processUserMessage } from "../services/aiAssistant.js";
import { verifyAccessToken } from "../utils/jwt.js";

export const chatRouter = Router();

// In-memory fallback if MongoDB is offline
const MEMORY_SESSIONS = new Map<string, any>();

function getAuthUser(req: any): string | undefined {
  const raw = req.header("Authorization") || "";
  const parts = raw.split(" ");
  if (parts.length === 2 && parts[0].toLowerCase() === "bearer") {
    try {
      const claims = verifyAccessToken(parts[1]);
      return claims.sub;
    } catch {
      return undefined;
    }
  }
  return undefined;
}

// ── POST /chat/message ───────────────────────────────────────────────────────
chatRouter.post("/message", async (req, res) => {
  try {
    const message = String(req.body?.message || "").trim();
    if (!message) {
      return res.status(400).json({ error: "message is required" });
    }

    const sessionId = String(req.body?.sessionId || "").trim() || crypto.randomUUID();
    const userId = getAuthUser(req);

    // Retrieve or initialize session
    let session: any = null;
    try {
      session = await ChatSessionModel.findOne({ sessionId });
      if (!session) {
        session = new ChatSessionModel({ sessionId, userId, slots: {}, messages: [] });
      }
    } catch {
      // Memory fallback
      session = MEMORY_SESSIONS.get(sessionId) || { sessionId, userId, slots: {}, messages: [] };
    }

    // Process message with AI Assistant Orchestrator
    const assistantResult = await processUserMessage(message, session.slots || {}, userId);

    const userMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: message,
      timestamp: new Date(),
    };

    const assistantMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: "assistant",
      content: assistantResult.reply,
      structuredType: assistantResult.structuredType,
      structuredData: assistantResult.structuredData,
      timestamp: new Date(),
    };

    session.slots = assistantResult.slots;
    session.messages.push(userMsg, assistantMsg);
    if (userId && !session.userId) session.userId = userId;

    // Save session
    try {
      if (typeof session.save === "function") {
        await session.save();
      } else {
        MEMORY_SESSIONS.set(sessionId, session);
      }
    } catch {
      MEMORY_SESSIONS.set(sessionId, session);
    }

    return res.json({
      sessionId,
      reply: assistantResult.reply,
      structuredType: assistantResult.structuredType,
      structuredData: assistantResult.structuredData,
      suggestedQuestions: assistantResult.suggestedQuestions,
      slots: assistantResult.slots,
      messages: session.messages,
    });
  } catch (err: any) {
    console.error("[chat/message]", err);
    return res.status(500).json({ error: "Failed to process chat message." });
  }
});

// ── GET /chat/history/:sessionId ─────────────────────────────────────────────
chatRouter.get("/history/:sessionId", async (req, res) => {
  try {
    const { sessionId } = req.params;
    let session: any = null;
    try {
      session = await ChatSessionModel.findOne({ sessionId }).lean();
    } catch {
      session = MEMORY_SESSIONS.get(sessionId);
    }

    if (!session) {
      return res.json({ sessionId, messages: [], slots: {} });
    }

    return res.json({
      sessionId: session.sessionId,
      messages: session.messages || [],
      slots: session.slots || {},
    });
  } catch (err) {
    console.error("[chat/history]", err);
    return res.status(500).json({ error: "Failed to retrieve conversation history." });
  }
});

// ── DELETE /chat/history/:sessionId ──────────────────────────────────────────
chatRouter.delete("/history/:sessionId", async (req, res) => {
  try {
    const { sessionId } = req.params;
    try {
      await ChatSessionModel.findOneAndDelete({ sessionId });
    } catch {
      MEMORY_SESSIONS.delete(sessionId);
    }
    return res.json({ ok: true, message: "Conversation history cleared." });
  } catch (err) {
    console.error("[chat/delete]", err);
    return res.status(500).json({ error: "Failed to clear conversation history." });
  }
});
