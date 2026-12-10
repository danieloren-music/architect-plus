import 'server-only';
import mammoth from 'mammoth';
import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import { detectFileKind, type FileKind } from './constraints';

export interface ParsedDocument { name: string; text: string }
export interface ParsedImage { name: string; mimeType: 'image/png' | 'image/jpeg'; base64: string }
export interface ParsedFiles { documents: ParsedDocument[]; images: ParsedImage[]; warnings: string[] }

const MAX_DOC_CHARS = 30_000;
const MAX_TOTAL_CHARS = 80_000;

function startsWith(buf: Buffer, sig: number[]) {
  return sig.every((b, i) => buf[i] === b);
}

/** Verifies file bytes match the claimed type (extension and MIME can be spoofed). */
function signatureOk(kind: FileKind, buf: Buffer): boolean {
  switch (kind) {
    case 'png': return startsWith(buf, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    case 'jpg': return startsWith(buf, [0xff, 0xd8, 0xff]);
    case 'docx':
    case 'xlsx': return startsWith(buf, [0x50, 0x4b, 0x03, 0x04]);
    case 'xls': return startsWith(buf, [0xd0, 0xcf, 0x11, 0xe0]) || startsWith(buf, [0x50, 0x4b, 0x03, 0x04]);
    case 'csv': return !buf.subarray(0, 4096).includes(0);
  }
}

/** Strips control characters and neutralises anything that could close our untrusted-document wrapper. */
export function sanitizeText(raw: string): string {
  return raw
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/<\/?\s*untrusted_document[^>]*>/gi, '[removed tag]')
    .replace(/[ \t]{3,}/g, '  ')
    .replace(/\n{4,}/g, '\n\n\n')
    .trim();
}

async function extract(kind: FileKind, buf: Buffer): Promise<string> {
  if (kind === 'csv') {
    const text = buf.toString('utf8').replace(/^\uFEFF/, '');
    const res = Papa.parse<string[]>(text, { skipEmptyLines: true });
    return res.data.slice(0, 1000).map((r) => r.join(' | ')).join('\n');
  }
  if (kind === 'docx') {
    const { value } = await mammoth.extractRawText({ buffer: buf });
    return value;
  }
  // xlsx / xls
  const wb = XLSX.read(buf, { type: 'buffer', cellFormula: false, cellHTML: false, sheetRows: 500 });
  return wb.SheetNames.slice(0, 10)
    .map((name) => `### Sheet: ${name}\n${XLSX.utils.sheet_to_csv(wb.Sheets[name], { FS: ' | ', blankrows: false })}`)
    .join('\n\n');
}

export async function parseFiles(files: File[]): Promise<ParsedFiles> {
  const out: ParsedFiles = { documents: [], images: [], warnings: [] };
  let budget = MAX_TOTAL_CHARS;

  for (const file of files) {
    const kind = detectFileKind(file.name, file.type);
    if (!kind) { out.warnings.push(`Skipped ${file.name}: unsupported type.`); continue; }
    const buf = Buffer.from(await file.arrayBuffer());
    if (!signatureOk(kind, buf)) { out.warnings.push(`Skipped ${file.name}: contents do not match a ${kind.toUpperCase()} file.`); continue; }

    const safeName = file.name.replace(/[^\w.\- ]/g, '_').slice(0, 80);
    if (kind === 'png' || kind === 'jpg') {
      out.images.push({ name: safeName, mimeType: kind === 'png' ? 'image/png' : 'image/jpeg', base64: buf.toString('base64') });
      continue;
    }
    try {
      let text = sanitizeText(await extract(kind, buf));
      if (!text) { out.warnings.push(`${safeName} contained no readable text.`); continue; }
      const limit = Math.min(MAX_DOC_CHARS, budget);
      if (limit <= 0) { out.warnings.push(`Skipped ${safeName}: too much text already attached.`); continue; }
      if (text.length > limit) { text = text.slice(0, limit); out.warnings.push(`${safeName} was truncated to fit.`); }
      budget -= text.length;
      out.documents.push({ name: safeName, text });
    } catch {
      out.warnings.push(`Could not read ${safeName}. The file may be corrupted or password-protected.`);
    }
  }
  return out;
}
