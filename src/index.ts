/**
 * FDA Recall Assistant - Entry Point
 */

import 'dotenv/config';
import { createServer } from './server.js';

const PORT = parseInt(process.env.PORT || '3000', 10);
const OPENAI_API_KEY = process.env.OPENAI_API_KEY;

if (!OPENAI_API_KEY) {
  console.error('❌ Error: OPENAI_API_KEY environment variable is required');
  console.error('Please create a .env file with your OpenAI API key:');
  console.error('  OPENAI_API_KEY=sk-your-key-here');
  process.exit(1);
}

createServer(OPENAI_API_KEY, PORT);

