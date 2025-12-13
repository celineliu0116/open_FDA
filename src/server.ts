/**
 * Express server for FDA Recall Assistant
 */

import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { FDARecallAgent } from './agent/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function createServer(apiKey: string, port: number = 3000) {
  const app = express();

  // Middleware
  app.use(cors());
  app.use(express.json());
  app.use(express.static(path.join(__dirname, '../public')));

  // Create agent instance
  const agent = new FDARecallAgent({ apiKey });

  // Health check endpoint
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  // Chat endpoint
  app.post('/api/chat', async (req, res) => {
    try {
      const { message, clearHistory } = req.body;

      if (!message || typeof message !== 'string') {
        return res.status(400).json({ error: 'Message is required' });
      }

      // Optionally clear history for new conversation
      if (clearHistory) {
        agent.clearHistory();
      }

      // Generate response
      const response = await agent.generate(message);

      res.json({
        success: true,
        response: response.message,
        toolsUsed: response.toolsUsed,
        iterations: response.iterations,
      });
    } catch (error) {
      console.error('Chat error:', error);
      res.status(500).json({
        success: false,
        error: error instanceof Error ? error.message : 'An error occurred',
      });
    }
  });

  // Clear history endpoint
  app.post('/api/clear', (_req, res) => {
    agent.clearHistory();
    res.json({ success: true, message: 'Conversation history cleared' });
  });

  // Get conversation history endpoint
  app.get('/api/history', (_req, res) => {
    const history = agent.getHistory();
    res.json({ history });
  });

  // Serve the main HTML page
  app.get('/', (_req, res) => {
    res.sendFile(path.join(__dirname, '../public/index.html'));
  });

  // Start server
  const server = app.listen(port, () => {
    console.log(`🚀 FDA Recall Assistant server running at http://localhost:${port}`);
    console.log(`📊 API endpoints:`);
    console.log(`   POST /api/chat - Send a message to the assistant`);
    console.log(`   POST /api/clear - Clear conversation history`);
    console.log(`   GET /api/history - Get conversation history`);
    console.log(`   GET /api/health - Health check`);
  });

  return server;
}

