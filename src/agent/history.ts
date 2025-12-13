/**
 * Conversation History Manager
 * Stores messages and tool declarations for the agent
 */

import type OpenAI from 'openai';

type ChatCompletionMessageParam = OpenAI.Chat.ChatCompletionMessageParam;
type ChatCompletionTool = OpenAI.Chat.ChatCompletionTool;

export interface ToolDeclaration {
  schema: ChatCompletionTool;
  execute: (args: Record<string, unknown>) => Promise<unknown>;
}

export class HistoryManager {
  private messages: ChatCompletionMessageParam[] = [];
  private systemInstruction: string | null = null;
  private tools: Map<string, ToolDeclaration> = new Map();

  /**
   * Set the system instruction
   */
  setSystemInstruction(instruction: string): void {
    this.systemInstruction = instruction;
  }

  /**
   * Get the system instruction
   */
  getSystemInstruction(): string | null {
    return this.systemInstruction;
  }

  /**
   * Register a tool with its schema and execution function
   */
  registerTool(name: string, declaration: ToolDeclaration): void {
    this.tools.set(name, declaration);
  }

  /**
   * Get all registered tools
   */
  getTools(): ToolDeclaration[] {
    return Array.from(this.tools.values());
  }

  /**
   * Get tool schemas for OpenAI API
   */
  getToolSchemas(): ChatCompletionTool[] {
    return Array.from(this.tools.values()).map((t) => t.schema);
  }

  /**
   * Get a tool by name
   */
  getTool(name: string): ToolDeclaration | undefined {
    return this.tools.get(name);
  }

  /**
   * Add a user message to history
   */
  addUserMessage(content: string): void {
    this.messages.push({
      role: 'user',
      content,
    });
  }

  /**
   * Add an assistant message to history
   */
  addAssistantMessage(content: string | null, toolCalls?: Array<{
    id: string;
    type: 'function';
    function: { name: string; arguments: string };
  }>): void {
    const message: ChatCompletionMessageParam = {
      role: 'assistant',
      content,
    };

    if (toolCalls && toolCalls.length > 0) {
      (message as any).tool_calls = toolCalls;
    }

    this.messages.push(message);
  }

  /**
   * Add a tool result message to history
   */
  addToolResult(toolCallId: string, result: string): void {
    this.messages.push({
      role: 'tool',
      tool_call_id: toolCallId,
      content: result,
    });
  }

  /**
   * Get messages formatted for OpenAI API
   */
  getMessagesForAPI(): ChatCompletionMessageParam[] {
    const result: ChatCompletionMessageParam[] = [];

    // Add system message if present
    if (this.systemInstruction) {
      result.push({
        role: 'system',
        content: this.systemInstruction,
      });
    }

    // Add all conversation messages
    result.push(...this.messages);

    return result;
  }

  /**
   * Clear conversation history (keeps tools and system instruction)
   */
  clearHistory(): void {
    this.messages = [];
  }

  /**
   * Get the full conversation history
   */
  getHistory(): ChatCompletionMessageParam[] {
    return [...this.messages];
  }

  /**
   * Get conversation length
   */
  getLength(): number {
    return this.messages.length;
  }
}

