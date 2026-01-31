import Anthropic from '@anthropic-ai/sdk';

export interface CompletionOptions {
  maxTokens?: number;
  temperature?: number;
  stopSequences?: string[];
}

export class AnthropicClient {
  private client: Anthropic;
  private model: string;

  constructor(apiKey: string, model: string = 'claude-sonnet-4-5-20250929') {
    this.client = new Anthropic({ apiKey });
    this.model = model;
  }

  /**
   * Generate a completion from Claude
   */
  async generateCompletion(
    systemPrompt: string,
    userPrompt: string,
    options: CompletionOptions = {}
  ): Promise<string> {
    const {
      maxTokens = 2000,
      temperature = 1.0,
      stopSequences = [],
    } = options;

    try {
      const response = await this.client.messages.create({
        model: this.model,
        max_tokens: maxTokens,
        temperature,
        stop_sequences: stopSequences.length > 0 ? stopSequences : undefined,
        system: systemPrompt,
        messages: [{ role: 'user', content: userPrompt }],
      });

      // Extract text from response
      const content = response.content[0];
      if (content.type === 'text') {
        return content.text;
      }

      throw new Error('Unexpected response type from Claude');
    } catch (error) {
      if (error instanceof Anthropic.APIError) {
        throw new Error(
          `Claude API Error (${error.status}): ${error.message}`
        );
      }
      throw error;
    }
  }

  /**
   * Generate a structured JSON response from Claude
   * Parses and validates the JSON
   */
  async generateStructuredCompletion<T>(
    systemPrompt: string,
    userPrompt: string,
    options: CompletionOptions = {}
  ): Promise<T> {
    const response = await this.generateCompletion(
      systemPrompt,
      userPrompt,
      options
    );

    try {
      // Try to extract JSON from response (may be wrapped in markdown)
      const jsonMatch = response.match(/```json\n([\s\S]*?)\n```/) ||
                        response.match(/```\n([\s\S]*?)\n```/);

      const jsonStr = jsonMatch ? jsonMatch[1] : response;
      return JSON.parse(jsonStr);
    } catch (error) {
      throw new Error(
        `Failed to parse JSON from Claude response: ${error}\nResponse: ${response}`
      );
    }
  }

  /**
   * Test the client connection
   */
  async test(): Promise<boolean> {
    try {
      await this.generateCompletion(
        'You are a test assistant.',
        'Respond with "OK" if you can hear me.',
        { maxTokens: 10 }
      );
      return true;
    } catch (error) {
      console.error('Anthropic client test failed:', error);
      return false;
    }
  }
}
