'use client';
import {
  Background, BackgroundVariant, ConnectionMode, Controls, MiniMap, Panel, ReactFlow, ReactFlowProvider,
  addEdge, useEdgesState, useNodesState, useReactFlow, useViewport, type Connection, type Edge, type Node,
} from '@xyflow/react';
import { ArrowLeft, Bot, ChevronDown, Download, LayoutGrid, Loader2, Maximize, PanelRight, Shapes, SlidersHorizontal, Zap } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Logo } from '@/components/shell/Logo';
import { ThemeToggle } from '@/components/theme/ThemeProvider';
import { fromFlow, markersFor, sortNodesForFlow, toFlow, type FlowEdgeData } from '@/lib/diagram/flow';
import { NODE_H, NODE_W, layoutDiagram, mergeOrLayout } from '@/lib/diagram/layout';
import { normalizeDiagram, stripLayout } from '@/lib/diagram/normalize';
import { chatMessageSchema, diagramSchema, emptyDiagram, type ChatMessage, type CloudFocus } from '@/lib/diagram/schema';
import { createClient } from '@/lib/supabase/client';
import type { DiagramRow } from '@/types';
import { ChatPanel } from './ChatPanel';
import { FlowEdge, MotionContext } from './FlowEdge';
import { Inspector } from './Inspector';
import { CloudNode, GroupNode } from './nodes';
import { DRAG_MIME, Palette, type PaletteItem } from './Palette';
import { downloadPdf, downloadPng } from './export';
import { downloadGif } from './exportGif';

const nodeTypes = { cloud: CloudNode, group: GroupNode };
const edgeTypes = { flow: FlowEdge };
const uid = () => crypto.randomUUID().slice(0, 8);

function completeObjects(text: string, key: 'groups' | 'nodes' | 'edges'): unknown[] {
  const match = new RegExp(`"${key}"\\s*:\\s*\\[`).exec(text);
  if (!match) return [];
  const items: unknown[] = [];
  let i = match.index + match[0].length;
  while (i < text.length) {
    while (i < text.length && /[\s,]/.test(text[i])) i++;
    if (text[i] !== '{') break;
    const start = i;
    let depth = 0;
    let inString = false;
    let escaped = false;
    for (; i < text.length; i++) {
      const char = text[i];
      if (inString) {
        if (escaped) escaped = false;
        else if (char === '\\') escaped = true;
        else if (char === '"') inString = false;
      } else if (char === '"') inString = true;
      else if (char === '{') depth++;
      else if (char === '}' && --depth === 0) {
        try { items.push(JSON.parse(text.slice(start, i + 1))); } catch { return items; }
        i++;
        break;
      }
    }
    if (depth !== 0) break;
  }
  return items;
}

function partialDiagram(text: string) {
  const parsed = diagramSchema.safeParse({
    groups: completeObjects(text, 'groups'),
    nodes: completeObjects(text, 'nodes'),
    edges: completeObjects(text, 'edges'),
    notes: [],
    assumptions: [],
  });
  return parsed.success ? normalizeDiagram(parsed.data) : null;
}

interface Props { diagram: DiagramRow; project: { id: string; name: string; cloud_focus: CloudFocus } }

export function DiagramEditor(props: Props) {
  return <ReactFlowProvider><Editor {...props} /></ReactFlowProvider>;
}

function Editor({ diagram, project }: Props) {
  const rf = useReactFlow();
  const supabase = useMemo(() => createClient(), []);
  const wrapper = useRef<HTMLDivElement>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const initial = useMemo(() => {
    const parsed = diagramSchema.safeParse(diagram.data);
    const data = normalizeDiagram(parsed.success ? parsed.data : emptyDiagram());
    const needsLayout = data.groups.some((g) => !g.position || !g.size) || data.nodes.some((n) => !n.position);
    return needsLayout ? layoutDiagram(data) : data;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const flow0 = useMemo(() => toFlow(initial), [initial]);

  const [nodes, setNodes, onNodesChange] = useNodesState<Node>(flow0.nodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>(flow0.edges);
  const [meta, setMeta] = useState({ notes: initial.notes, assumptions: initial.assumptions });
  const [title, setTitle] = useState(diagram.title);
  const [chat, setChat] = useState<ChatMessage[]>(() => {
    const parsed = chatMessageSchema.array().safeParse(diagram.chat);
    return parsed.success ? parsed.data : [];
  });
  const [motionOn, setMotionOn] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [showPalette, setShowPalette] = useState(diagram.mode === 'manual');
  const [right, setRight] = useState<'assistant' | 'properties'>(diagram.mode === 'ai' ? 'assistant' : 'properties');
  const [rightOpen, setRightOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [exporting, setExporting] = useState<null | 'png' | 'pdf' | 'gif'>(null);
  const [menu, setMenu] = useState(false);
  const [saveState, setSaveState] = useState<'saved' | 'saving' | 'error'>('saved');
  const lastSaved = useRef('');

  /* ---------- autosave ---------- */
  useEffect(() => {
    const body = JSON.stringify({ title, data: fromFlow(nodes, edges, meta), chat });
    if (!lastSaved.current) { lastSaved.current = body; return; }
    if (body === lastSaved.current) return;
    setSaveState('saving');
    const t = setTimeout(async () => {
      saveTimer.current = null;
      const parsed = JSON.parse(body);
      const { error } = await supabase.from('diagrams').update({ title: parsed.title.trim() || 'Untitled architecture', data: parsed.data, chat: parsed.chat }).eq('id', diagram.id);
      if (error) { setSaveState('error'); toast.error('Changes could not be saved. We will retry on your next edit.'); }
      else { lastSaved.current = body; setSaveState('saved'); }
    }, 1200);
    saveTimer.current = t;
    return () => {
      clearTimeout(t);
      if (saveTimer.current === t) saveTimer.current = null;
    };
  }, [nodes, edges, meta, title, chat, diagram.id, supabase]);

  /* ---------- helpers ---------- */
  async function saveBeforeLeaving(e: React.MouseEvent<HTMLAnchorElement>) {
    e.preventDefault();
    const href = e.currentTarget.href;
    if (saveTimer.current) {
      clearTimeout(saveTimer.current);
      saveTimer.current = null;
    }
    const body = JSON.stringify({ title, data: fromFlow(nodes, edges, meta), chat });
    if (body !== lastSaved.current) {
      setSaveState('saving');
      const parsed = JSON.parse(body);
      const { error } = await supabase.from('diagrams')
        .update({ title: parsed.title.trim() || 'Untitled architecture', data: parsed.data, chat: parsed.chat })
        .eq('id', diagram.id);
      if (error) {
        setSaveState('error');
        toast.error('Changes could not be saved. Stay on this page and try again.');
        return;
      }
      lastSaved.current = body;
      setSaveState('saved');
    }
    window.location.assign(href);
  }

  const absOf = useCallback((id: string) => rf.getInternalNode(id)?.internals.positionAbsolute ?? { x: 0, y: 0 }, [rf]);
  const sizeOf = (n: Node) => ({
    w: n.measured?.width ?? n.width ?? (Number(n.style?.width) || NODE_W),
    h: n.measured?.height ?? n.height ?? (Number(n.style?.height) || NODE_H),
  });

  const descendantsOf = useCallback((id: string, list: Node[]) => {
    const out = new Set([id]);
    let grew = true;
    while (grew) { grew = false; for (const n of list) if (n.parentId && out.has(n.parentId) && !out.has(n.id)) { out.add(n.id); grew = true; } }
    return out;
  }, []);

  /** Smallest boundary containing `point`, ignoring `exclude`. */
  const findParent = useCallback((point: { x: number; y: number }, exclude: Set<string>) => {
    let best: { id: string; abs: { x: number; y: number }; area: number } | null = null;
    for (const g of rf.getNodes()) {
      if (g.type !== 'group' || exclude.has(g.id)) continue;
      const abs = absOf(g.id);
      const { w, h } = sizeOf(g);
      if (point.x >= abs.x && point.x <= abs.x + w && point.y >= abs.y && point.y <= abs.y + h && (!best || w * h < best.area)) best = { id: g.id, abs, area: w * h };
    }
    return best;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rf, absOf]);

  const addItem = useCallback((item: PaletteItem, at: { x: number; y: number }) => {
    const isGroup = item.type === 'group';
    const id = `${isGroup ? 'grp' : 'n'}-${uid()}`;
    const w = isGroup ? 300 : NODE_W;
    const h = isGroup ? 200 : NODE_H;
    const topLeft = { x: at.x - w / 2, y: at.y - h / 2 };
    const parent = findParent(at, new Set([id]));
    const node: Node = isGroup
      ? { id, type: 'group', position: parent ? { x: topLeft.x - parent.abs.x, y: topLeft.y - parent.abs.y } : topLeft, parentId: parent?.id, style: { width: w, height: h }, data: { label: item.label, groupType: item.groupType } }
      : { id, type: 'cloud', position: parent ? { x: topLeft.x - parent.abs.x, y: topLeft.y - parent.abs.y } : topLeft, parentId: parent?.id, data: { label: item.label, kind: item.type === 'node' ? item.kind : 'gen-service' } };
    setNodes((ns) => sortNodesForFlow([...ns.map((n) => ({ ...n, selected: false })), { ...node, selected: true }]));
  }, [findParent, setNodes]);

  const centerPoint = () => {
    const r = wrapper.current?.getBoundingClientRect();
    const j = () => (Math.random() - 0.5) * 60;
    return rf.screenToFlowPosition({ x: (r ? r.left + r.width / 2 : 600) + j(), y: (r ? r.top + r.height / 2 : 400) + j() });
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const raw = e.dataTransfer.getData(DRAG_MIME);
    if (!raw) return;
    try { addItem(JSON.parse(raw) as PaletteItem, rf.screenToFlowPosition({ x: e.clientX, y: e.clientY })); } catch { /* ignore malformed drops */ }
  };

  const onConnect = useCallback((c: Connection) => {
    setEdges((eds) => addEdge({ ...c, id: `e-${uid()}`, type: 'flow', data: { direction: 'forward' } satisfies FlowEdgeData, ...markersFor('forward') }, eds));
  }, [setEdges]);

  const onNodeDragStop = useCallback((_: unknown, node: Node) => {
    const abs = absOf(node.id);
    const { w, h } = sizeOf(node);
    const exclude = descendantsOf(node.id, rf.getNodes());
    const p = findParent({ x: abs.x + w / 2, y: abs.y + h / 2 }, exclude);
    if ((p?.id ?? undefined) === (node.parentId ?? undefined)) return;
    setNodes((ns) => sortNodesForFlow(ns.map((n) => (n.id === node.id ? { ...n, parentId: p?.id, position: p ? { x: abs.x - p.abs.x, y: abs.y - p.abs.y } : abs } : n))));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [absOf, descendantsOf, findParent, rf, setNodes]);

  /** When a boundary is deleted, its children are kept and re-parented to the boundary's parent. */
  const onNodesDelete = useCallback((deleted: Node[]) => {
    const gone = new Map(deleted.map((n) => [n.id, n]));
    setNodes((ns) => ns.map((n) => {
      if (!n.parentId || !gone.has(n.parentId)) return n;
      let { x, y } = n.position;
      let parent: string | undefined = n.parentId;
      while (parent && gone.has(parent)) { const g: Node = gone.get(parent)!; x += g.position.x; y += g.position.y; parent = g.parentId; }
      return { ...n, parentId: parent, position: { x, y } };
    }));
  }, [setNodes]);

  const patchNode = (id: string, patch: Record<string, unknown>) =>
    setNodes((ns) => ns.map((n) => (n.id === id ? { ...n, data: { ...n.data, ...patch } } : n)));
  const patchEdge = (id: string, patch: Partial<FlowEdgeData>) =>
    setEdges((es) => es.map((e) => {
      if (e.id !== id) return e;
      const data = { ...(e.data as FlowEdgeData), ...patch };
      return { ...e, data, ...(patch.direction ? markersFor(patch.direction) : {}) };
    }));

  const selectedNode = nodes.find((n) => n.selected);
  const selectedEdge = !selectedNode ? edges.find((e) => e.selected) : undefined;
  const deleteSelected = () => {
    if (selectedNode) { onNodesDelete([selectedNode]); setNodes((ns) => ns.filter((n) => n.id !== selectedNode.id)); setEdges((es) => es.filter((e) => e.source !== selectedNode.id && e.target !== selectedNode.id)); }
    else if (selectedEdge) setEdges((es) => es.filter((e) => e.id !== selectedEdge.id));
  };

  const autoLayout = () => {
    const laid = layoutDiagram(fromFlow(nodes, edges, meta));
    const f = toFlow({ ...laid, edges: laid.edges });
    setNodes(f.nodes); setEdges(f.edges);
    setTimeout(() => rf.fitView({ padding: 0.15, duration: 300 }), 50);
  };

  /* ---------- AI ---------- */
  async function sendChat(text: string, files: File[]) {
    const userMsg: ChatMessage = { id: uid(), role: 'user', content: text, files: files.map((f) => f.name), ts: Date.now() };
    setChat((c) => [...c, userMsg]);
    setBusy(true);
    const current = fromFlow(nodes, edges, meta);
    const fd = new FormData();
    fd.set('message', text);
    fd.set('cloudFocus', project.cloud_focus);
    fd.set('diagramId', diagram.id);
    fd.set('history', JSON.stringify(chat.slice(-12).map((m) => ({ role: m.role, content: m.content }))));
    if (current.nodes.length) fd.set('currentDiagram', JSON.stringify(stripLayout(current)));
    files.forEach((f) => fd.append('files', f));

    try {
      const res = await fetch('/api/ai/generate', { method: 'POST', body: fd });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        throw new Error(json.error ?? 'The request failed.');
      }
      if (!res.body) throw new Error('The response stream was unavailable. Try again.');

      let modelText = '';
      let pendingText = '';
      let lastPreview = '';
      let lastPreviewAt = 0;
      let previewFitted = false;
      const outcome: { value: { reply: string; diagram: unknown; warnings?: string[] } | null } = { value: null };
      const publishPreview = (force = false) => {
        const now = Date.now();
        if (!force && now - lastPreviewAt < 100) return;
        const partial = partialDiagram(pendingText);
        if (!partial) return;
        const signature = JSON.stringify(partial);
        if (signature === lastPreview) return;
        lastPreview = signature;
        lastPreviewAt = now;
        const merge = <T extends { id: string }>(before: T[], updates: T[]) => {
          const byId = new Map(before.map((item) => [item.id, item]));
          updates.forEach((item) => byId.set(item.id, item));
          return [...byId.values()];
        };
        const draft = normalizeDiagram({
          ...partial,
          groups: merge(current.groups, partial.groups),
          nodes: merge(current.nodes, partial.nodes),
          edges: merge(current.edges, partial.edges),
          notes: current.notes,
          assumptions: current.assumptions,
        });
        const flow = toFlow(mergeOrLayout(draft, current));
        setNodes(flow.nodes);
        setEdges(flow.edges);
        if (!previewFitted && !current.nodes.length && flow.nodes.some((node) => node.type === 'cloud')) {
          previewFitted = true;
          setTimeout(() => rf.fitView({ padding: 0.15, duration: 250 }), 50);
        }
      };

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      const readEvents = (input: string) => {
        buffer += input;
        const events: string[] = [];
        let boundary = buffer.indexOf('\n\n');
        while (boundary >= 0) {
          events.push(buffer.slice(0, boundary));
          buffer = buffer.slice(boundary + 2);
          boundary = buffer.indexOf('\n\n');
        }
        for (const eventText of events) {
          const dataLine = eventText.split('\n').find((line) => line.startsWith('data:'));
          if (!dataLine) continue;
          const event = JSON.parse(dataLine.slice(5).trim()) as {
            type: 'chunk' | 'done' | 'error';
            text?: string;
            error?: string;
            reply?: string;
            diagram?: unknown;
            warnings?: string[];
          };
          if (event.type === 'chunk' && event.text) {
            modelText += event.text;
            pendingText = modelText;
            publishPreview();
          } else if (event.type === 'done') outcome.value = event as { reply: string; diagram: unknown; warnings?: string[] };
          else if (event.type === 'error') throw new Error(event.error ?? 'The request failed.');
        }
      };
      while (true) {
        const { value, done } = await reader.read();
        readEvents(decoder.decode(value, { stream: !done }));
        if (done) break;
      }
      if (!outcome.value) throw new Error('The response ended before the diagram was complete. Try again.');
      publishPreview(true);

      const result = outcome.value;
      const parsed = diagramSchema.parse(result.diagram);
      const next = mergeOrLayout(normalizeDiagram(parsed), current);
      const f = toFlow(next);
      setNodes(f.nodes); setEdges(f.edges);
      setMeta({ notes: next.notes, assumptions: next.assumptions });
      setChat((c) => [...c, { id: uid(), role: 'assistant', content: result.reply, notes: next.notes, assumptions: next.assumptions, ts: Date.now() }]);
      result.warnings?.forEach((w) => toast.warning(w));
      setTimeout(() => rf.fitView({ padding: 0.15, duration: 400 }), 60);
    } catch (e) {
      const message = e instanceof Error ? e.message : 'The request failed.';
      setChat((c) => [...c, { id: uid(), role: 'assistant', content: message, error: true, ts: Date.now() }]);
    } finally {
      setBusy(false);
    }
  }

  /* ---------- export ---------- */
  async function doExport(kind: 'png' | 'pdf' | 'gif') {
    setMenu(false);
    if (!nodes.length) return toast.info('Add something to the canvas before exporting.');
    setExporting(kind);
    try {
      const bounds = rf.getNodesBounds(rf.getNodes());
      if (kind === 'gif') await downloadGif(bounds, title, speed, edges);
      else if (kind === 'png') await downloadPng(bounds, title, motionOn);
      else await downloadPdf(bounds, title, project.name, motionOn);
    } catch {
      toast.error('Export failed. Try again, or reduce the diagram size.');
    } finally {
      setExporting(null);
    }
  }

  const motion = useMemo(() => ({ on: motionOn, speed }), [motionOn, speed]);
  const selectedId = selectedNode?.id ?? selectedEdge?.id;
  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 1024px)');
    const syncPanel = () => setRightOpen(desktop.matches);
    syncPanel();
    desktop.addEventListener('change', syncPanel);
    return () => desktop.removeEventListener('change', syncPanel);
  }, []);
  useEffect(() => {
    if (selectedId) {
      setRight('properties');
      if (window.matchMedia('(min-width: 1024px)').matches) setRightOpen(true);
    }
  }, [selectedId]);

  const rightTab = (key: 'assistant' | 'properties', Icon: typeof Bot, label: string) => (
    <button onClick={() => setRight(key)} className={`flex flex-1 items-center justify-center gap-1.5 px-3 py-2.5 text-sm font-medium ${right === key ? 'border-b-2 border-cobalt text-cobalt' : 'text-muted hover:text-ink'}`}><Icon size={15} /> {label}</button>
  );
  const tool = (Icon: typeof Bot, label: string, onClick: () => void, active = false) => (
    <button onClick={onClick} title={label} aria-label={label} aria-pressed={active} className={`grid h-9 w-9 place-items-center rounded-lg ${active ? 'bg-cobalt-soft text-cobalt' : 'text-muted hover:bg-slate-100 hover:text-ink'}`}><Icon size={18} /></button>
  );

  return (
    <div className="flex h-screen flex-col bg-white">
      <header className="flex h-14 shrink-0 items-center gap-3 border-b border-line px-4">
        <a href={`/projects/${project.id}`} onClick={saveBeforeLeaving} className="btn btn-ghost !p-1.5" aria-label="Back to project"><ArrowLeft size={18} /></a>
        <span className="hidden md:block"><Logo size={18} /></span>
        <input className="w-64 max-w-[30vw] rounded-md border border-transparent px-2 py-1 text-sm font-semibold hover:border-line focus:border-cobalt" value={title} maxLength={160} onChange={(e) => setTitle(e.target.value)} aria-label="Architecture title" />
        <span className="text-xs text-muted" aria-live="polite">{saveState === 'saving' ? 'Saving…' : saveState === 'error' ? 'Not saved' : 'Saved'}</span>

        <div className="ml-auto flex items-center gap-2">
          <ThemeToggle />
          <button onClick={() => setMotionOn((v) => !v)} role="switch" aria-checked={motionOn} className={`btn ${motionOn ? '!border-cobalt !bg-cobalt-soft !text-cobalt' : ''}`}>
            <Zap size={15} /> Live Motion
            <span className={`relative h-4 w-7 rounded-full transition-colors ${motionOn ? 'bg-cobalt' : 'bg-slate-300'}`}><span className={`absolute top-0.5 h-3 w-3 rounded-full bg-white transition-all ${motionOn ? 'left-3.5' : 'left-0.5'}`} /></span>
          </button>
          {motionOn && (
            <select className="input !w-auto !py-1.5" aria-label="Live Motion speed" value={speed} onChange={(e) => setSpeed(Number(e.target.value))}>
              <option value={0.5}>Slow</option><option value={1}>Normal</option><option value={2}>Fast</option>
            </select>
          )}
          <div className="relative">
            <button className="btn btn-primary" onClick={() => setMenu((m) => !m)} disabled={!!exporting} aria-haspopup="menu" aria-expanded={menu}>
              {exporting ? <Loader2 size={15} className="animate-spin" /> : <Download size={15} />} Export <ChevronDown size={14} />
            </button>
            {menu && (
              <div role="menu" className="absolute right-0 z-30 mt-1 w-48 overflow-hidden rounded-md border border-line bg-white py-1 shadow-lg">
                <button role="menuitem" className="block w-full px-3 py-2 text-left text-sm hover:bg-slate-50" onClick={() => doExport('png')}>Download PNG</button>
                <button role="menuitem" className="block w-full px-3 py-2 text-left text-sm hover:bg-slate-50" onClick={() => doExport('pdf')}>Download PDF</button>
                <button role="menuitem" className="block w-full px-3 py-2 text-left text-sm hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50" disabled={!motionOn} onClick={() => doExport('gif')}>
                  Download GIF{!motionOn && <span className="block text-xs text-muted">Turn on Live Motion first</span>}
                </button>
              </div>
            )}
          </div>
          <button className={`btn !px-2 ${rightOpen ? '!bg-slate-100' : ''}`} onClick={() => setRightOpen((o) => !o)} aria-label="Toggle side panel" aria-pressed={rightOpen}><PanelRight size={16} /></button>
        </div>
      </header>

      <div className="relative flex min-h-0 flex-1">
        <div ref={wrapper} className="relative min-w-0 flex-1" onDrop={onDrop} onDragOver={(e) => { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; }}>
          <MotionContext.Provider value={motion}>
            <ReactFlow
              nodes={nodes} edges={edges}
              onNodesChange={onNodesChange} onEdgesChange={onEdgesChange} onConnect={onConnect}
              onNodeDragStop={onNodeDragStop} onNodesDelete={onNodesDelete}
              nodeTypes={nodeTypes} edgeTypes={edgeTypes}
              connectionMode={ConnectionMode.Loose}
              defaultEdgeOptions={{ type: 'flow' }}
              snapToGrid snapGrid={[12, 12]}
              minZoom={0.15} maxZoom={2}
              deleteKeyCode={['Backspace', 'Delete']}
              fitView fitViewOptions={{ padding: 0.15 }}
            >
              <Background variant={BackgroundVariant.Dots} gap={20} size={1.2} color="#E2E8F0" />
              <Controls showInteractive={false} position="bottom-right" />
              <MiniMap pannable zoomable position="bottom-left" className="!hidden md:!block" />
              <Panel position="top-right"><ZoomBadge /></Panel>
            </ReactFlow>
          </MotionContext.Provider>

          <div className="absolute left-3 top-3 z-10 flex flex-col gap-1 rounded-xl border border-line bg-white p-1 shadow-md">
            {tool(Shapes, 'Components', () => setShowPalette((v) => !v), showPalette)}
            {tool(Bot, 'AI assistant', () => { setRight('assistant'); setRightOpen(true); }, rightOpen && right === 'assistant')}
            <div className="mx-1 my-0.5 h-px bg-line" />
            {tool(LayoutGrid, 'Auto-layout', autoLayout)}
            {tool(Maximize, 'Fit to screen', () => rf.fitView({ padding: 0.15, duration: 300 }))}
          </div>
          {showPalette && (
            <div className="absolute bottom-3 left-16 top-3 z-10 w-72 overflow-hidden rounded-xl border border-line bg-white shadow-lg">
              <Palette onAdd={(item) => addItem(item, centerPoint())} />
            </div>
          )}
          {nodes.length === 0 && (
            <div className="pointer-events-none absolute inset-0 grid place-items-center">
              <div className="max-w-xs text-center"><p className="font-semibold">Your canvas is empty</p><p className="mt-1 text-sm text-muted">Open Components to drag in a service, or describe your system to the assistant.</p></div>
            </div>
          )}
        </div>

        {rightOpen && (
          <aside className="absolute inset-x-0 bottom-0 z-20 flex h-[min(45vh,380px)] w-full flex-col border-t border-line bg-white shadow-xl lg:static lg:z-auto lg:h-auto lg:w-[380px] lg:shrink-0 lg:border-l lg:border-t-0 lg:shadow-none">
            <div className="flex border-b border-line">{rightTab('assistant', Bot, 'Assistant')}{rightTab('properties', SlidersHorizontal, 'Properties')}</div>
            <div className="min-h-0 flex-1 overflow-y-auto">
              {right === 'assistant'
                ? <ChatPanel messages={chat} busy={busy} onSend={sendChat} />
                : <Inspector node={selectedNode} edge={selectedEdge} notes={meta.notes} assumptions={meta.assumptions} onNode={patchNode} onEdge={patchEdge} onDelete={deleteSelected} />}
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}

function ZoomBadge() {
  const { zoom } = useViewport();
  return <span className="rounded-md border border-line bg-white px-2 py-1 text-xs text-muted">{Math.round(zoom * 100)}%</span>;
}
