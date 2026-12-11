import type { CloudFocus, DiagramData } from '@/lib/diagram/schema';

export interface GenerateInput {
  prompt: string;
  history: { role: 'user' | 'assistant'; content: string }[];
  /** Current diagram without layout data, if the user is iterating. */
  currentDiagram?: DiagramData;
  cloudFocus: CloudFocus;
  documents: { name: string; text: string }[];
  images: { name: string; mimeType: 'image/png' | 'image/jpeg'; base64: string }[];
}

export interface GenerateResult {
  reply: string;
  diagram: DiagramData;
}

/** Everything the UI knows about AI generation. Swap implementations without touching the canvas or chat. */
export interface AiDiagramProvider {
  readonly name: string;
  generate(input: GenerateInput, onTextChunk?: (text: string) => void): Promise<GenerateResult>;
}

export class DiagramGenerationError extends Error {}
