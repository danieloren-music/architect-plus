import 'server-only';
import { GoogleGenAI, type Content, type Part } from '@google/genai';
import { buildSystemPrompt, buildUserText, parseModelJson } from './prompt';
import { DiagramGenerationError, type AiDiagramProvider, type GenerateInput, type GenerateResult } from './provider';

export class GeminiDiagramProvider implements AiDiagramProvider {
  readonly name = 'gemini';
  private readonly ai: GoogleGenAI;
  private readonly model: string;

  constructor() {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) throw new DiagramGenerationError('The AI service is not configured (missing GEMINI_API_KEY).');
    this.ai = new GoogleGenAI({ apiKey });
    this.model = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
  }

  async generate(input: GenerateInput, onTextChunk?: (text: string) => void): Promise<GenerateResult> {
    const history: Content[] = input.history.map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }));
    const lastParts: Part[] = [
      { text: buildUserText(input) },
      ...input.images.map((i): Part => ({ inlineData: { mimeType: i.mimeType, data: i.base64 } })),
    ];
    const contents: Content[] = [...history, { role: 'user', parts: lastParts }];

    let lastError = '';
    for (let attempt = 0; attempt < 2; attempt++) {
      let text = '';
      try {
        const stream = await this.ai.models.generateContentStream({
          model: this.model,
          contents,
          config: {
            systemInstruction: buildSystemPrompt(input.cloudFocus),
            responseMimeType: 'application/json',
            temperature: 0.3,
            maxOutputTokens: 16384,
          },
        });
        for await (const chunk of stream) {
          const part = chunk.text ?? '';
          text += part;
          if (part) onTextChunk?.(part);
        }
        return parseModelJson(text);
      } catch (e) {
        lastError = e instanceof Error ? e.message : String(e);
        if (!text) {
          const apiKey = process.env.GEMINI_API_KEY;
          console.error('Gemini request failed', {
            model: this.model,
            error: apiKey ? lastError.split(apiKey).join('[redacted]') : lastError,
          });
          throw new DiagramGenerationError(
            'Gemini did not return a response. Check GEMINI_API_KEY, GEMINI_MODEL, and your Google AI Studio quota; see the server logs for the provider error.',
          );
        }
        contents.push(
          { role: 'model', parts: [{ text }] },
          { role: 'user', parts: [{ text: `That JSON failed validation: ${lastError.slice(0, 600)}. Return the corrected JSON object only.` }] },
        );
      }
    }
    throw new DiagramGenerationError('The AI returned a diagram that could not be validated. Try rephrasing or simplifying the request.');
  }
}
