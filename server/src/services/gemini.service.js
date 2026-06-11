// server/src/services/gemini.service.js

import { geminiModel } from "../config/gemini.js";
import  ApiError  from "../utils/ApiError.js";
import  logger  from "../utils/logger.js";

/**
 * Converts our internal message format (role: "user" | "assistant", content: string)
 * into the shape Gemini's startChat() expects:
 *   { role: "user" | "model", parts: [{ text: string }] }
 *
 * Gemini rules we must respect:
 *  1. role must be "user" or "model" (never "assistant")
 *  2. History must alternate user → model → user → model …
 *  3. History must NOT include the current/latest user message —
 *     that is passed separately as the `message` arg to sendMessage()
 *  4. History must start with a "user" turn (Gemini rejects a leading "model" turn)
 */
const buildGeminiHistory = (messages) => {
  return messages.map((msg) => ({
    role: msg.role === "assistant" ? "model" : "user",
    parts: [{ text: msg.content }],
  }));
};

/**
 * Sends a user message to Gemini with full conversation history for context.
 *
 * @param {string} userMessage   - The latest user input
 * @param {Array}  history       - Prior messages [ { role, content }, … ]
 *                                 Does NOT include the current userMessage.
 * @returns {Promise<string>}    - The AI's plain-text reply
 */
export const generateAIResponse = async (userMessage, history = []) => {
  try {
    // Convert history to Gemini format
    const geminiHistory = buildGeminiHistory(history);

    // Start a chat session. Gemini maintains context through the history array.
    const chat = geminiModel.startChat({
      history: geminiHistory,
      generationConfig: {
        maxOutputTokens: 2048,
        temperature: 0.7,       // balanced creativity vs. accuracy
        topP: 0.9,
        topK: 40,
      },
    });

    // Send the current message and await the streamed response
    const result = await chat.sendMessage(userMessage);
    const response = await result.response;
    const text = response.text();

    if (!text || text.trim() === "") {
      throw new ApiError(502, "AI returned an empty response. Please try again.");
    }

    return text.trim();
  } catch (error) {
    // Re-throw ApiErrors as-is (we constructed them above)
    if (error instanceof ApiError) throw error;

    logger.error("Gemini API error:", error);

    // Surface quota / rate-limit errors clearly
    if (error.status === 429 || error.message?.includes("quota")) {
      throw new ApiError(429, "AI service rate limit reached. Please wait a moment and try again.");
    }

    // Model / safety filter blocks
    if (error.message?.includes("SAFETY") || error.message?.includes("blocked")) {
      throw new ApiError(400, "Your message was blocked by the AI safety filter. Please rephrase.");
    }

    // Fallback for unknown Gemini SDK errors
    throw new ApiError(502, "AI service is temporarily unavailable. Please try again later.");
  }
};