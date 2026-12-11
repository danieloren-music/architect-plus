import 'server-only';
import { aiResponseSchema } from '@/lib/diagram/schema';
import { normalizeDiagram } from '@/lib/diagram/normalize';
import { DiagramGenerationError, type AiDiagramProvider, type GenerateInput, type GenerateResult } from './provider';

/**
 * Forwards the same GenerateInput to your own service on EC2 (which calls AWS Bedrock).
 * Contract: POST {BEDROCK_SERVICE_URL}/v1/diagram  body = GenerateInput JSON  ->  { reply, diagram }
 * The service can reuse buildSystemPrompt/buildUserText/parseModelJson from this repo.
 */
export class BedrockDiagramProvider implements AiDiagramProvider {
  readonly name = 'bedrock';
  private readonly url: string;
  private readonly token: string;

  constructor() {
    this.url = process.env.BEDROCK_SERVICE_URL ?? '';
    this.token = process.env.BEDROCK_SERVICE_TOKEN ?? '';
    if (!this.url) throw new DiagramGenerationError('The Bedrock service is not configured (missing BEDROCK_SERVICE_URL).');
  }

  async generate(input: GenerateInput, onTextChunk?: (text: string) => void): Promise<GenerateResult> {
    const res = await fetch(`${this.url.replace(/\/$/, '')}/v1/diagram`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${this.token}` },
      body: JSON.stringify(input),
      signal: AbortSignal.timeout(55_000),
    });
    if (!res.ok) throw new DiagramGenerationError(`The Bedrock service returned ${res.status}.`);
    const parsed = aiResponseSchema.safeParse(await res.json());
    if (!parsed.success) throw new DiagramGenerationError('The Bedrock service returned an invalid diagram.');
    const result = { reply: parsed.data.reply, diagram: normalizeDiagram(parsed.data.diagram) };
    onTextChunk?.(JSON.stringify(result));
    return result;
  }
}
