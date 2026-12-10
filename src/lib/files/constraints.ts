// Shared by the browser (early feedback) and the server (authoritative check).
export type FileKind = 'csv' | 'docx' | 'xlsx' | 'xls' | 'png' | 'jpg';

export const FILE_ACCEPT = '.csv,.docx,.xlsx,.xls,.png,.jpg,.jpeg';
export const MAX_FILES = 5;
export const MAX_FILE_BYTES = 4 * 1024 * 1024; // Vercel serverless request bodies are capped at 4.5 MB
export const MAX_TOTAL_BYTES = 4_200_000;

const RULES: Record<FileKind, { exts: string[]; mimes: string[] }> = {
  csv: { exts: ['csv'], mimes: ['text/csv', 'application/csv', 'text/plain', 'application/vnd.ms-excel'] },
  docx: { exts: ['docx'], mimes: ['application/vnd.openxmlformats-officedocument.wordprocessingml.document'] },
  xlsx: { exts: ['xlsx'], mimes: ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'] },
  xls: { exts: ['xls'], mimes: ['application/vnd.ms-excel'] },
  png: { exts: ['png'], mimes: ['image/png'] },
  jpg: { exts: ['jpg', 'jpeg'], mimes: ['image/jpeg'] },
};

export function detectFileKind(name: string, mime: string): FileKind | null {
  const ext = name.toLowerCase().split('.').pop() ?? '';
  for (const [kind, rule] of Object.entries(RULES) as [FileKind, (typeof RULES)[FileKind]][]) {
    if (!rule.exts.includes(ext)) continue;
    if (mime && mime !== 'application/octet-stream' && !rule.mimes.includes(mime)) return null;
    return kind;
  }
  return null;
}

export function validateFiles(files: { name: string; size: number; type: string }[]): string | null {
  if (files.length > MAX_FILES) return `Attach at most ${MAX_FILES} files at a time.`;
  let total = 0;
  for (const f of files) {
    if (!detectFileKind(f.name, f.type)) return `"${f.name}" is not supported. Use CSV, DOCX, XLSX, XLS, PNG or JPG.`;
    if (f.size === 0) return `"${f.name}" is empty.`;
    if (f.size > MAX_FILE_BYTES) return `"${f.name}" is larger than ${MAX_FILE_BYTES / 1024 / 1024} MB.`;
    total += f.size;
  }
  if (total > MAX_TOTAL_BYTES) return 'The attached files are too large in total (limit 4 MB).';
  return null;
}
