import 'server-only';
import { BedrockDiagramProvider } from './bedrock';
import { GeminiDiagramProvider } from './gemini';
import type { AiDiagramProvider } from './provider';

/** The only place that knows which provider is active. Set AI_PROVIDER=bedrock to switch. */
export function getDiagramProvider(): AiDiagramProvider {
  switch ((process.env.AI_PROVIDER ?? 'gemini').toLowerCase()) {
    case 'bedrock': return new BedrockDiagramProvider();
    default: return new GeminiDiagramProvider();
  }
}
