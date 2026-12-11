import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getDiagramProvider } from '@/lib/ai';
import { DiagramGenerationError } from '@/lib/ai/provider';
import { diagramSchema } from '@/lib/diagram/schema';
import { detectFileKind, validateFiles } from '@/lib/files/constraints';
import { parseFiles } from '@/lib/files/parse';
import { createClient } from '@/lib/supabase/server';

export const runtime = 'nodejs';
export const maxDuration = 60;

const bodySchema = z.object({
  message: z.string().trim().min(1, 'Type a message first.').max(4000, 'Message is too long.'),
  cloudFocus: z.enum(['aws', 'azure', 'gcp', 'multi']).default('multi'),
  diagramId: z.string().uuid().optional(),
});
const historySchema = z.array(z.object({ role: z.enum(['user', 'assistant']), content: z.string().max(6000) })).max(20);

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

export async function POST(req: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return fail('Sign in to continue.', 401);

  let form: FormData;
  try { form = await req.formData(); } catch { return fail('Invalid request.', 400); }

  const body = bodySchema.safeParse({
    message: form.get('message'),
    cloudFocus: form.get('cloudFocus') ?? undefined,
    diagramId: form.get('diagramId') || undefined,
  });
  if (!body.success) return fail(body.error.issues[0]?.message ?? 'Invalid request.', 400);

  let history: z.infer<typeof historySchema> = [];
  let currentDiagram;
  try {
    const h = form.get('history');
    if (typeof h === 'string' && h) history = historySchema.parse(JSON.parse(h));
    const c = form.get('currentDiagram');
    if (typeof c === 'string' && c) currentDiagram = diagramSchema.parse(JSON.parse(c));
  } catch {
    return fail('The conversation state was invalid. Reload the page and try again.', 400);
  }

  const files = form.getAll('files').filter((f): f is File => typeof f !== 'string');
  const fileError = validateFiles(files);
  if (fileError) return fail(fileError, 400);

  if (body.data.diagramId) {
    const { data } = await supabase.from('diagrams').select('id').eq('id', body.data.diagramId).maybeSingle(); // RLS: own rows only
    if (!data) return fail('Diagram not found.', 404);
  }

  try {
    const parsed = await parseFiles(files);
    if (files.length && !parsed.documents.length && !parsed.images.length) {
      return fail(parsed.warnings[0] ?? 'None of the attached files could be read.', 400);
    }
    const input = {
      prompt: body.data.message,
      history,
      currentDiagram,
      cloudFocus: body.data.cloudFocus,
      documents: parsed.documents,
      images: parsed.images,
    };

    const encoder = new TextEncoder();
    let closed = false;
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        const send = (event: unknown) => {
          if (!closed) controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`));
        };
        void (async () => {
          try {
            const result = await getDiagramProvider().generate(input, (text) => send({ type: 'chunk', text }));
            if (body.data.diagramId && files.length) {
              await supabase.from('diagram_files').insert(
                files.filter((f) => detectFileKind(f.name, f.type)).map((f) => ({
                  diagram_id: body.data.diagramId!,
                  file_name: f.name.slice(0, 255),
                  mime_type: f.type || 'application/octet-stream',
                  size_bytes: f.size,
                })),
              );
            }
            send({ type: 'done', ...result, warnings: parsed.warnings });
          } catch (e) {
            if (e instanceof DiagramGenerationError) send({ type: 'error', error: e.message });
            else {
              console.error('AI generation failed', e);
              send({ type: 'error', error: 'Something went wrong while generating the diagram. Try again.' });
            }
          } finally {
            if (!closed) {
              closed = true;
              controller.close();
            }
          }
        })();
      },
      cancel() { closed = true; },
    });
    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
        'X-Accel-Buffering': 'no',
      },
    });
  } catch (e) {
    if (e instanceof DiagramGenerationError) return fail(e.message, 502);
    console.error('AI generation failed', e);
    return fail('Something went wrong while generating the diagram. Try again.', 500);
  }
}
