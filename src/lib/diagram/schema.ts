import { z } from 'zod';

export const PROVIDERS = ['aws', 'azure', 'gcp', 'generic', 'onprem'] as const;
export const GROUP_TYPES = ['account', 'region', 'vpc', 'vnet', 'subnet', 'security', 'onprem', 'generic'] as const;
export type GroupType = (typeof GROUP_TYPES)[number];
export type CloudFocus = 'aws' | 'azure' | 'gcp' | 'multi';

const id = z.string().min(1).max(64).regex(/^[A-Za-z0-9_\-:.]+$/, 'ids may only contain letters, digits and _-:.');
const pos = z.object({ x: z.number().finite(), y: z.number().finite() });
const handle = z.enum(['l', 'r', 't', 'b']);

export const groupSchema = z.object({
  id,
  label: z.string().min(1).max(80),
  groupType: z.enum(GROUP_TYPES).catch('generic'),
  parentId: id.nullish(),
  description: z.string().max(400).optional(),
  position: pos.optional(),
  size: z.object({ w: z.number().finite().min(80).max(6000), h: z.number().finite().min(60).max(6000) }).optional(),
});

export const nodeSchema = z.object({
  id,
  label: z.string().min(1).max(80),
  kind: z.string().min(1).max(48).default('gen-service'),
  parentId: id.nullish(),
  description: z.string().max(400).optional(),
  props: z.record(z.string().max(60), z.string().max(200)).optional(),
  position: pos.optional(),
});

export const edgeSchema = z.object({
  id,
  source: id,
  target: id,
  label: z.string().max(80).optional(),
  protocol: z.string().max(40).optional(),
  direction: z.enum(['forward', 'reverse', 'both']).catch('forward').default('forward'),
  speed: z.number().min(0.25).max(4).optional(),
  sourceHandle: handle.optional(),
  targetHandle: handle.optional(),
});

export const diagramSchema = z.object({
  groups: z.array(groupSchema).max(60).default([]),
  nodes: z.array(nodeSchema).max(200).default([]),
  edges: z.array(edgeSchema).max(400).default([]),
  notes: z.array(z.string().max(500)).max(30).default([]),
  assumptions: z.array(z.string().max(500)).max(30).default([]),
});

export const aiResponseSchema = z.object({
  reply: z.string().max(4000),
  diagram: diagramSchema,
});

export type DiagramData = z.infer<typeof diagramSchema>;
export type DiagramGroup = z.infer<typeof groupSchema>;
export type DiagramNode = z.infer<typeof nodeSchema>;
export type DiagramEdge = z.infer<typeof edgeSchema>;

export const emptyDiagram = (): DiagramData => ({ groups: [], nodes: [], edges: [], notes: [], assumptions: [] });

export const chatMessageSchema = z.object({
  id: z.string(),
  role: z.enum(['user', 'assistant']),
  content: z.string(),
  files: z.array(z.string()).optional(),
  notes: z.array(z.string()).optional(),
  assumptions: z.array(z.string()).optional(),
  error: z.boolean().optional(),
  ts: z.number(),
});
export type ChatMessage = z.infer<typeof chatMessageSchema>;
