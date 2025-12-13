# FDA Drug Recall Assistant

An AI-powered assistant that answers questions about FDA drug recalls using OpenAI function calling and live data from the OpenFDA API.

## Features

- **Two Function-Calling Tools**:
  - `search_recalls` - Search for drug recalls by query, classification, or get recent recalls
  - `get_recall_stats` - Get comprehensive statistics about FDA drug recalls

- **Agent Loop Architecture**: Implements a max-iterations while loop that handles conversation turns with tool calling

- **Real-time FDA Data**: Fetches live data from the [OpenFDA Drug Enforcement API](https://open.fda.gov/apis/drug/enforcement/)

- **Beautiful Web UI**: Modern chat interface with conversation history

## Architecture

```
src/
├── openfda/
│   ├── client.ts      # OpenFDA API client
│   └── transforms.ts  # Data normalization
├── tools/
│   ├── schemas.ts     # OpenAI function schemas
│   ├── handlers.ts    # Tool execution handlers
│   └── index.ts       # Tool exports
├── agent/
│   ├── history.ts     # Conversation history manager
│   └── index.ts       # Agent with iteration loop
├── server.ts          # Express server
└── index.ts           # Entry point
```

## How It Works

1. User sends a question through the web UI
2. The agent receives the message and adds it to conversation history
3. Agent calls OpenAI API with the message history and tool declarations
4. If OpenAI responds with tool calls, the agent:
   - Executes each tool against the OpenFDA API
   - Adds tool results to conversation history
   - Calls OpenAI again with the updated history
5. This loop continues until OpenAI provides a final text response
6. The response is sent back to the user

## Setup

1. Clone the repository

2. Install dependencies:
```bash
npm install
```

3. Create a `.env` file with your OpenAI API key:
```bash
cp .env.example .env
# Edit .env and add your OpenAI API key
```

4. Start the development server:
```bash
npm run dev
```

5. Open http://localhost:3000 in your browser

## Example Questions

- "What are the most recent Class I drug recalls?"
- "Which firms have the most drug recalls?"
- "Show me recall statistics by year"
- "Search for ibuprofen recalls"
- "How many Class II recalls were there in 2023?"

## API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/chat` | POST | Send a message and get assistant response |
| `/api/clear` | POST | Clear conversation history |
| `/api/history` | GET | Get conversation history |
| `/api/health` | GET | Health check |

## Tech Stack

- **Runtime**: Node.js with TypeScript
- **AI**: OpenAI GPT-4o-mini with function calling
- **Data Source**: OpenFDA Drug Enforcement API
- **Server**: Express.js
- **UI**: Vanilla HTML/CSS/JavaScript

## License

MIT
