/**
 * FDA Recall Agent with OpenAI Function Calling
 * Implements max iterations while loop for conversation turns
 */

import OpenAI from 'openai';
import { HistoryManager } from './history.js';
import { TOOL_SCHEMAS, executeTool, type ToolName } from '../tools/index.js';

const MAX_ITERATIONS = 10;

export interface AgentConfig {
  apiKey: string;
  model?: string;
  maxTokens?: number;
  temperature?: number;
}

export interface AgentResponse {
  message: string;
  toolsUsed: string[];
  iterations: number;
}

export class FDARecallAgent {
  private client: OpenAI;
  private historyManager: HistoryManager;
  private model: string;
  private maxTokens: number;
  private temperature: number;

  constructor(config: AgentConfig) {
    this.client = new OpenAI({ apiKey: config.apiKey });
    this.model = config.model || 'gpt-4o-mini';
    this.maxTokens = config.maxTokens || 4096;
    this.temperature = config.temperature || 0.7;
    this.historyManager = new HistoryManager();

    // Initialize system instruction
    this.historyManager.setSystemInstruction(
      `You are an FDA Drug Recall Assistant. You help users find information about FDA drug recalls using the OpenFDA database.

You have access to two tools:
1. search_recalls - Search for specific drug recalls by query, classification, or get recent recalls
2. get_recall_stats - Get summary statistics about all FDA drug recalls

When answering questions:
- Use the appropriate tool to fetch real data from the FDA database
- Provide clear, concise summaries of the data
- Include relevant details like recall classification, reason for recall, and firm names
- For statistics questions, use get_recall_stats
- For specific drug or recall searches, use search_recalls

Classification meanings:
- Class I: Most severe, dangerous or defective products that could cause serious health problems or death
- Class II: Products that might cause temporary health problems or pose a slight threat
- Class III: Least severe, unlikely to cause adverse health reactions but violate FDA regulations

Always be helpful and accurate in your responses.`
    );

    // Register tools with their execution handlers
    this.registerTools();
  }

  /**
   * Register all tools with the history manager
   */
  private registerTools(): void {
    for (const schema of TOOL_SCHEMAS) {
      this.historyManager.registerTool(schema.function.name, {
        schema,
        execute: async (args) => executeTool(schema.function.name as ToolName, args),
      });
    }
  }

  /**
   * Generate a response using OpenAI API
   * This handles the iteration loop for tool calling
   */
  async generate(userMessage: string): Promise<AgentResponse> {
    // Add user message to history
    this.historyManager.addUserMessage(userMessage);

    const toolsUsed: string[] = [];
    let iterations = 0;

    // Iteration loop - continues until assistant provides final response or max iterations
    while (iterations < MAX_ITERATIONS) {
      iterations++;

      // Get messages and tools for API call
      const messages = this.historyManager.getMessagesForAPI();
      const tools = this.historyManager.getToolSchemas();
      // Make API request
      const response = await this.client.chat.completions.create({
        model: this.model,
        messages,
        tools: tools.length > 0 ? tools : undefined,
        max_tokens: this.maxTokens,
        temperature: this.temperature,
      });

      const choice = response.choices[0];
      if (!choice?.message) {
        throw new Error('No response from OpenAI');
      }

      const assistantMessage = choice.message;

      // Check if there are tool calls to process
      if (assistantMessage.tool_calls && assistantMessage.tool_calls.length > 0) {
        // Add assistant message with tool calls to history
        this.historyManager.addAssistantMessage(
          assistantMessage.content,
          assistantMessage.tool_calls.map((tc) => ({
            id: tc.id,
            type: 'function' as const,
            function: {
              name: tc.function.name,
              arguments: tc.function.arguments,
            },
          }))
        );

        // Execute each tool call
        for (const toolCall of assistantMessage.tool_calls) {
          const toolName = toolCall.function.name;
          toolsUsed.push(toolName);

          try {
            // Parse arguments
            const args = JSON.parse(toolCall.function.arguments);
            console.log("TOOL args", args);
            // Get and execute the tool
            const tool = this.historyManager.getTool(toolName);
            console.log("TOOL", tool);
            if (!tool) {
              throw new Error(`Unknown tool: ${toolName}`);
            }

            const result = await tool.execute(args);
            console.log("TOOL result", result);
            // Add tool result to history
            this.historyManager.addToolResult(
              toolCall.id,
              JSON.stringify(result)
            );
          } catch (error) {
            // Add error result to history
            this.historyManager.addToolResult(
              toolCall.id,
              JSON.stringify({
                success: false,
                error: error instanceof Error ? error.message : 'Tool execution failed',
              })
            );
          }
        }

        // Continue loop to get next response with tool results
        continue;
      }

      // No tool calls - this is the final response
      const finalMessage = assistantMessage.content || 'I apologize, but I could not generate a response.';

      // Add final assistant message to history
      this.historyManager.addAssistantMessage(finalMessage);

      return {
        message: finalMessage,
        toolsUsed: [...new Set(toolsUsed)], // Unique tools used
        iterations,
      };
    }

    // Max iterations reached
    return {
      message: 'I apologize, but I reached the maximum number of processing steps. Please try a simpler question.',
      toolsUsed: [...new Set(toolsUsed)],
      iterations,
    };
  }

  /**
   * Clear conversation history for a new session
   */
  clearHistory(): void {
    this.historyManager.clearHistory();
  }

  /**
   * Get current conversation history
   */
  getHistory() {
    return this.historyManager.getHistory();
  }
}

// Export history manager for standalone use
export { HistoryManager };

