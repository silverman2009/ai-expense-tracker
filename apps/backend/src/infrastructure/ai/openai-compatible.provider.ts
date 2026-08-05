import type { AIProviderConfig, AIModel, ExecutionPlan } from '@et/shared';
import { IAIProvider } from './ai-provider.interface.js';

/**
 * Safely extracts and parses the first JSON object from text
 * that may contain trailing content or multiple JSON chunks.
 */
function safeJsonParse(text: string): unknown {
  const trimmed = text.trim();
  // Find first balanced JSON object
  let depth = 0;
  let start = -1;
  for (let i = 0; i < trimmed.length; i++) {
    if (trimmed[i] === '{') {
      if (depth === 0) start = i;
      depth++;
    } else if (trimmed[i] === '}') {
      depth--;
      if (depth === 0 && start !== -1) {
        return JSON.parse(trimmed.slice(start, i + 1));
      }
    }
  }
  throw new Error('No valid JSON object found in response');
}

/**
 * OpenAI-Compatible Provider
 *
 * Responsibility: Implements IAIProvider for OpenAI-compatible APIs.
 * Works with OpenAI, OpenRouter, and any provider using the OpenAI API format.
 *
 * Dependencies: IAIProvider interface, fetch API
 *
 * Usage: Instantiated by AIProviderFactory based on user configuration.
 */
export class OpenAICompatibleProvider implements IAIProvider {
  readonly providerType = 'openai-compatible';
  private config: AIProviderConfig | null = null;

  configure(config: AIProviderConfig): void {
    this.config = config;
  }

  async testConnection(): Promise<boolean> {
    if (!this.config) throw new Error('Provider not configured');
    const response = await fetch(`${this.config.baseUrl || 'https://api.openai.com/v1'}/models`, {
      headers: {
        Authorization: `Bearer ${this.config.apiKey}`,
      },
    });
    return response.ok;
  }

  async getModels(): Promise<AIModel[]> {
    if (!this.config) throw new Error('Provider not configured');
    const response = await fetch(`${this.config.baseUrl || 'https://api.openai.com/v1'}/models`, {
      headers: {
        Authorization: `Bearer ${this.config.apiKey}`,
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch models: ${response.statusText}`);
    }

    const text = await response.text();
    const data = safeJsonParse(text) as { data: { id: string }[] };
    return data.data.map((m) => ({
      id: m.id,
      name: m.id,
      provider: this.config!.provider,
    }));
  }

  async generatePlan(userRequest: string, availableTools: string[], history: { role: 'user' | 'assistant'; content: string }[] = []): Promise<ExecutionPlan> {
    if (!this.config) throw new Error('Provider not configured');

    const systemPrompt = this.buildPlannerPrompt(availableTools);

    // Build messages: system + history + current user request
    const messages = [
      { role: 'system', content: systemPrompt },
      ...history.map((m) => ({ role: m.role, content: m.content })),
      { role: 'user', content: userRequest },
    ];

    const response = await fetch(`${this.config.baseUrl  || 'https://api.openai.com/v1'}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        "Authorization": `Bearer ${this.config.apiKey}`,
      },
      body: JSON.stringify({
        model: this.config.model,
        messages,
        temperature: 0.1,
      }),
    });

    if (!response.ok) {
      throw new Error(`AI request failed: ${response.statusText}`);
    }

    const text = await response.text();
    const data = safeJsonParse(text) as {
      choices: { message: { content: string } }[];
    };

    console.log("data::::")
    console.log(JSON.stringify(data));

    const content = data.choices[0]?.message?.content || '{}';
    return this.parsePlan(content);
  }

  async generateResponse(userRequest: string, plan: ExecutionPlan, result: unknown, history: { role: 'user' | 'assistant'; content: string }[] = []): Promise<string> {
    if (!this.config) throw new Error('Provider not configured');

    // Build messages: system + history + current user request with tool result
    const messages = [
      {
        role: 'system',
        content:
          'You are a helpful Persian-speaking financial assistant. Respond in Persian (Farsi) with proper formatting. Be concise and friendly.',
      },
      ...history.map((m) => ({ role: m.role, content: m.content })),
      {
        role: 'user',
        content: `User request: ${userRequest}\nExecuted tool: ${plan.tool}\nResult: ${JSON.stringify(result)}\n\nProvide a brief, helpful response in Persian.`,
      },
    ];

    const response = await fetch(`${this.config.baseUrl || 'https://api.openai.com/v1'}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.config.apiKey}`,
      },
      body: JSON.stringify({
        model: this.config.model,
        messages,
        temperature: 0.7,
      }),
    });

    if (!response.ok) {
      return 'عملیات با موفقیت انجام شد.';
    }

    const text = await response.text();
    const data = safeJsonParse(text) as {
      choices: { message: { content: string } }[];
    };

    return data.choices[0]?.message?.content || 'عملیات با موفقیت انجام شد.';
  }

  private buildPlannerPrompt(availableTools: string[]): string {

    const today = new Date().toISOString().split('T')[0];

    return `You are an AI planner for an expense management system.
     The currency is Toman (تومان).
Today's date is ${today}.  use ISO format or "today".
Available tools: ${availableTools.join(', ')}

Analyze the user's request and return a JSON object with this exact structure:
{
  "intent": "descriptive intent name",
  "tool": "exactToolName",
  "arguments": { /* tool-specific arguments */ },
  "confidence": 0.95
}

Predefined expense/budget categories (choose the closest match from this list):
- غذا (food)
- حمل و نقل (transport)
- مسکن (housing)
- پزشکی (medical)
- سرگرمی (entertainment)
- خرید (shopping)
- آموزش (education)
- سفر (travel)
- خدمات (services)
- سایر (other)

Tool argument schemas:
- createExpense: { amount: number (in Toman), category: string, description: string, date: string (ISO or "today") }
- createIncome: { amount: number (in Toman), source: string, description: string, date: string }
- updateExpense: { id: number, amount?: number, category?: string, description?: string, date?: string }
- deleteExpense: { id: number }
- listExpenses: { category?: string, startDate?: string, endDate?: string }
- listIncome: {}
- searchTransactions: { query: string }
- calculateTotal: { type: "expenses" | "income", startDate?: string, endDate?: string }
- calculateCategoryTotal: { category: string } // Returns total expenses for a specific category
- getCategoryTotals: {} // Returns total expenses for ALL categories (summary report)
- comparePeriods: { period1Start: string, period1End: string, period2Start: string, period2End: string }
- createBudget: { category: string, amount: number, period: "monthly" | "weekly" | "yearly", startDate: string, endDate: string }
- showRemainingBudget: {}
- findHighestExpenseCategory: {}

Date handling rules:
- "today" → set startDate and endDate to today's date
- "yesterday" → set startDate and endDate to yesterday's date
- "this week" → set startDate to Monday of this week, endDate to today
- "this month" → set startDate to 1st of this month, endDate to today
- "last month" → set startDate to 1st of last month, endDate to last day of last month
- When user asks about a single day with no start/end, use both startDate and endDate as that day
- Always use ISO format (YYYY-MM-DD)

Respond ONLY with the JSON object, no markdown, no explanation.`;
  }

  private parsePlan(content: string): ExecutionPlan {
    try {
      // Extract JSON from potential markdown code blocks
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      const jsonStr = jsonMatch ? jsonMatch[0] : content;
      const parsed = JSON.parse(jsonStr);

      return {
        intent: parsed.intent || 'Unknown',
        tool: parsed.tool || 'unknown',
        arguments: parsed.arguments || {},
        confidence: parsed.confidence || 0.5,
      };
    } catch {
      return {
        intent: 'Unknown',
        tool: 'unknown',
        arguments: {},
        confidence: 0,
      };
    }
  }
}
