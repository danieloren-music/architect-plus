'use client';
import { FileText, ImageIcon, Loader2, Paperclip, Send, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { FILE_ACCEPT, detectFileKind, validateFiles } from '@/lib/files/constraints';
import type { ChatMessage } from '@/lib/diagram/schema';

const SUGGESTIONS = [
  'Design a highly available three-tier web app on AWS with a private database.',
  'Build a secure Google Cloud platform with GKE, Cloud SQL, Cloud Armor and Cloud Monitoring.',
  'Event-driven order pipeline with queues, functions and a data warehouse.',
];

interface Props { messages: ChatMessage[]; busy: boolean; onSend: (text: string, files: File[]) => void }

export function ChatPanel({ messages, busy, onSend }: Props) {
  const [text, setText] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, busy]);

  function addFiles(list: FileList | null) {
    if (!list) return;
    const next = [...files, ...Array.from(list)];
    const err = validateFiles(next);
    if (err) return toast.error(err);
    setFiles(next);
    if (inputRef.current) inputRef.current.value = '';
  }

  function submit() {
    if (busy || (!text.trim() && !files.length)) return;
    onSend(text.trim() || 'Build an architecture from the attached file(s).', files);
    setText('');
    setFiles([]);
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex-1 space-y-4 overflow-y-auto p-4 text-sm">
        {messages.length === 0 && (
          <div>
            <p className="font-semibold">Describe what you need</p>
            <p className="mt-1 text-muted">The assistant builds the diagram on the canvas and revises it as you chat. Attach CSV, Word, Excel or image files for it to analyse.</p>
            <div className="mt-3 space-y-2">
              {SUGGESTIONS.map((s) => <button key={s} className="block w-full rounded-md border border-line bg-white p-2.5 text-left text-[13px] hover:border-cobalt hover:bg-cobalt-soft/40" onClick={() => setText(s)}>{s}</button>)}
            </div>
          </div>
        )}
        {messages.map((m) => (
          <div key={m.id} className={m.role === 'user' ? 'ml-8' : 'mr-4'}>
            <div className={`rounded-lg px-3 py-2 ${m.role === 'user' ? 'bg-cobalt text-white' : m.error ? 'border border-red-200 bg-red-50 text-red-800' : 'border border-line bg-white'}`}>
              <p className="whitespace-pre-wrap">{m.content}</p>
              {m.files?.length ? <p className="mt-1.5 text-xs opacity-80">Attached: {m.files.join(', ')}</p> : null}
            </div>
            {!!m.notes?.length && <Details title={`Notes (${m.notes.length})`} items={m.notes} />}
            {!!m.assumptions?.length && <Details title={`Assumptions (${m.assumptions.length})`} items={m.assumptions} />}
          </div>
        ))}
        {busy && <div className="flex items-center gap-2 text-muted"><Loader2 size={15} className="animate-spin" /> Designing the architecture…</div>}
        <div ref={endRef} />
      </div>

      <div className="border-t border-line p-3">
        {files.length > 0 && (
          <div className="mb-2 flex flex-wrap gap-1.5">
            {files.map((f, i) => {
              const Icon = ['png', 'jpg'].includes(detectFileKind(f.name, f.type) ?? '') ? ImageIcon : FileText;
              return (
                <span key={i} className="inline-flex items-center gap-1 rounded-md border border-line bg-slate-50 py-1 pl-2 pr-1 text-xs">
                  <Icon size={13} /> <span className="max-w-[140px] truncate">{f.name}</span>
                  <button aria-label={`Remove ${f.name}`} className="rounded p-0.5 hover:bg-slate-200" onClick={() => setFiles(files.filter((_, j) => j !== i))}><X size={12} /></button>
                </span>
              );
            })}
          </div>
        )}
        <div className="flex items-end gap-2">
          <input ref={inputRef} type="file" multiple hidden accept={FILE_ACCEPT} onChange={(e) => addFiles(e.target.files)} />
          <button className="btn !p-2" aria-label="Attach files" title="Attach CSV, DOCX, XLSX, XLS, PNG or JPG" onClick={() => inputRef.current?.click()}><Paperclip size={16} /></button>
          <textarea className="input max-h-40 flex-1 resize-none" rows={2} placeholder="Describe your architecture or ask for a change" value={text} onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit(); } }} maxLength={4000} />
          <button className="btn btn-primary !p-2" aria-label="Send" onClick={submit} disabled={busy}><Send size={16} /></button>
        </div>
      </div>
    </div>
  );
}

function Details({ title, items }: { title: string; items: string[] }) {
  return (
    <details className="mt-1.5 rounded-md border border-line bg-white px-3 py-1.5 text-[13px]">
      <summary className="cursor-pointer font-medium text-muted">{title}</summary>
      <ul className="mt-1.5 list-disc space-y-1 pl-4">{items.map((t, i) => <li key={i}>{t}</li>)}</ul>
    </details>
  );
}
