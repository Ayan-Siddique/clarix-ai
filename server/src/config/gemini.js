import { GoogleGenerativeAI } from '@google/generative-ai';
import { env } from './env.js';
import logger from '../utils/logger.js';

const genAI = new GoogleGenerativeAI(env.gemini.apiKey);

// Using gemini-2.5-flash — fast and cost-effective for conversational use
export const geminiModel = genAI.getGenerativeModel({
  model: 'gemini-2.5-flash',
  generationConfig: {
    temperature: 0.7,        // balanced creativity vs accuracy
    topP: 0.95,
    topK: 40,
    maxOutputTokens: 2048,
  },
});

logger.info('Gemini model initialized: gemini-2.5-flash');