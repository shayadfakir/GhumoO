import assert from "node:assert";
import http from "node:http";
import express from "express";
import cors from "cors";
import mongoose from "mongoose";

// Disable buffering so in-memory fallback engages immediately during tests
mongoose.set("bufferCommands", false);

import { chatRouter } from "../src/routes/chat.js";

const app = express();
app.use(express.json());
app.use(cors());
app.use("/chat", chatRouter);

async function runChatTests() {
  console.log("=== RUNNING GHUMOO CONVERSATIONAL AI ASSISTANT TEST SUITE ===");

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const port = (server.address() as any).port;
  const baseUrl = `http://127.0.0.1:${port}`;
  console.log(`✓ Test Server running on ${baseUrl}`);

  try {
    const testSessionId = `test_session_${Date.now()}`;

    // ── Test 1: Validation - Empty message should return 400 ──
    {
      console.log("\n[Test 1] POST /chat/message with empty content");
      const res = await fetch(`${baseUrl}/chat/message`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: "   ", sessionId: testSessionId }),
      });
      assert.strictEqual(res.status, 400, "Should return 400 for empty message");
      const data = (await res.json()) as any;
      assert.ok(data.error, "Should have error message");
      console.log("✓ Empty message validated successfully:", data.error);
    }

    // ── Test 2: Greeting Intent ──
    {
      console.log("\n[Test 2] POST /chat/message with greeting ('Namaste! Hi')");
      const res = await fetch(`${baseUrl}/chat/message`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: "Namaste! Hello there", sessionId: testSessionId }),
      });
      assert.strictEqual(res.status, 200, "Should return 200");
      const data = (await res.json()) as any;
      assert.strictEqual(data.sessionId, testSessionId);
      assert.ok(data.reply.length > 10, "Reply should be meaningful");
      assert.ok(Array.isArray(data.suggestedQuestions), "Should provide suggested questions");
      assert.ok(data.messages.length === 2, "Should contain user + assistant turns");
      console.log("✓ Greeting response verified:", data.reply.slice(0, 70) + "...");
    }

    // ── Test 3: Recommendation Intent ──
    {
      console.log("\n[Test 3] POST /chat/message with recommendation query ('Suggest peaceful hill stations')");
      const res = await fetch(`${baseUrl}/chat/message`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: "Suggest peaceful hill stations in North India", sessionId: testSessionId }),
      });
      assert.strictEqual(res.status, 200, "Should return 200");
      const data = (await res.json()) as any;
      assert.strictEqual(data.structuredType, "destinations", "Should return structured destinations card");
      assert.ok(Array.isArray(data.structuredData), "structuredData should be array of places");
      assert.ok(data.structuredData.length > 0, "Should recommend at least one destination");
      console.log(`✓ Recommended ${data.structuredData.length} destinations:`, data.structuredData.map((p: any) => p.name).join(", "));
    }

    // ── Test 4: Budget Prediction Intent ──
    {
      console.log("\n[Test 4] POST /chat/message with budget query ('What is the budget for 4 days in Kerala for 2 people?')");
      const res = await fetch(`${baseUrl}/chat/message`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: "What is the budget for 4 days in Kerala for 2 people?", sessionId: testSessionId }),
      });
      assert.strictEqual(res.status, 200, "Should return 200");
      const data = (await res.json()) as any;
      assert.strictEqual(data.structuredType, "budget", "Should return structured budget card");
      assert.ok(data.structuredData, "Should have budget details");
      const totalBudget = data.structuredData.total_budget || data.structuredData.predicted_total_budget;
      assert.ok(totalBudget > 0, "Total budget should be positive");
      assert.ok(data.structuredData.breakdown, "Should have category breakdown");
      assert.strictEqual(data.slots.destination, "Kerala");
      assert.strictEqual(data.slots.duration_days, 4);
      assert.strictEqual(data.slots.travelers, 2);
      console.log(`✓ Budget breakdown for ${data.slots.destination} (${data.slots.duration_days} days, ${data.slots.travelers} pax): ₹${totalBudget.toLocaleString()}`);
    }

    // ── Test 5: Multi-Turn Slot Filling & Itinerary Optimization ──
    {
      const multiTurnSession = `session_multiturn_${Date.now()}`;
      console.log("\n[Test 5.1] Multi-turn: Step 1 - Specify Destination ('I want to visit Goa')");
      let res = await fetch(`${baseUrl}/chat/message`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: "I want to visit Goa", sessionId: multiTurnSession }),
      });
      assert.strictEqual(res.status, 200);
      let data = (await res.json()) as any;
      assert.strictEqual(data.slots.destination, "Goa", "Slot destination should be preserved");
      console.log("✓ Destination slot preserved:", data.slots.destination);

      console.log("\n[Test 5.2] Multi-turn: Step 2 - Specify Duration & Budget ('For 3 days with budget 15000')");
      res = await fetch(`${baseUrl}/chat/message`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: "For 3 days with budget 15000", sessionId: multiTurnSession }),
      });
      assert.strictEqual(res.status, 200);
      data = (await res.json()) as any;
      assert.strictEqual(data.slots.destination, "Goa", "Destination slot should still persist across turns");
      assert.strictEqual(data.slots.duration_days, 3, "Duration slot extracted");
      assert.strictEqual(data.slots.budget, 15000, "Budget slot extracted");
      console.log("✓ Cumulative slots preserved:", data.slots);

      console.log("\n[Test 5.3] Multi-turn: Step 3 - Generate Itinerary ('Generate my itinerary now')");
      res = await fetch(`${baseUrl}/chat/message`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: "Generate my itinerary now", sessionId: multiTurnSession }),
      });
      assert.strictEqual(res.status, 200);
      data = (await res.json()) as any;
      assert.strictEqual(data.structuredType, "itinerary", "Should return structured itinerary");
      assert.ok(data.structuredData, "Should have itinerary data");
      assert.ok(Array.isArray(data.structuredData.days), "Should have daily plan");
      assert.strictEqual(data.structuredData.days.length, 3, "Should have 3 days");
      console.log(`✓ Itinerary generated: ${data.structuredData.trip_title} (${data.structuredData.days.length} days)`);
    }

    // ── Test 6: Retrieve Chat History ──
    {
      console.log("\n[Test 6] GET /chat/history/:sessionId");
      const res = await fetch(`${baseUrl}/chat/history/${testSessionId}`);
      assert.strictEqual(res.status, 200);
      const data = (await res.json()) as any;
      assert.strictEqual(data.sessionId, testSessionId);
      assert.ok(data.messages.length >= 6, `Expected at least 6 messages, got ${data.messages.length}`);
      console.log(`✓ Conversation history verified with ${data.messages.length} messages.`);
    }

    // ── Test 7: Clear Chat History ──
    {
      console.log("\n[Test 7] DELETE /chat/history/:sessionId");
      const delRes = await fetch(`${baseUrl}/chat/history/${testSessionId}`, { method: "DELETE" });
      assert.strictEqual(delRes.status, 200);
      const delData = (await delRes.json()) as any;
      assert.strictEqual(delData.ok, true);

      // Verify it is now empty
      const getRes = await fetch(`${baseUrl}/chat/history/${testSessionId}`);
      const getData = (await getRes.json()) as any;
      assert.strictEqual(getData.messages.length, 0, "History should be empty after delete");
      console.log("✓ Conversation history successfully cleared.");
    }

    console.log("\n🎉 ALL CONVERSATIONAL AI ASSISTANT TESTS PASSED WITH 100% SUCCESS!");
  } finally {
    server.close();
  }
}

runChatTests().catch((err) => {
  console.error("❌ Test failed:", err);
  process.exit(1);
});
