import type { CloudFocus } from './lib/diagram/schema';

export interface ProjectRow {
  id: string;
  name: string;
  cloud_focus: CloudFocus;
  description: string;
  created_at: string;
  updated_at: string;
  diagrams: { count: number }[];
}

export interface DiagramRow {
  id: string;
  project_id: string;
  title: string;
  mode: 'manual' | 'ai';
  data: unknown;
  chat: unknown;
  created_at: string;
  updated_at: string;
}
