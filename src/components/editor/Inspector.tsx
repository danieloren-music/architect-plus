'use client';
import type { Edge, Node } from '@xyflow/react';
import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import { GROUP_STYLE, SERVICES, getService } from '@/lib/catalog';
import type { CloudNodeData, FlowEdgeData, GroupNodeData } from '@/lib/diagram/flow';
import { GROUP_TYPES, type GroupType } from '@/lib/diagram/schema';

interface Props {
  node?: Node;
  edge?: Edge;
  notes: string[];
  assumptions: string[];
  onNode: (id: string, patch: Record<string, unknown>) => void;
  onEdge: (id: string, patch: Partial<FlowEdgeData>) => void;
  onDelete: () => void;
}

const propsToText = (p?: Record<string, string>) => Object.entries(p ?? {}).map(([k, v]) => `${k}: ${v}`).join('\n');
const textToProps = (t: string) => {
  const out: Record<string, string> = {};
  t.split('\n').slice(0, 30).forEach((line) => {
    const i = line.indexOf(':');
    if (i > 0) out[line.slice(0, i).trim().slice(0, 60)] = line.slice(i + 1).trim().slice(0, 200);
  });
  return out;
};

export function Inspector({ node, edge, notes, assumptions, onNode, onEdge, onDelete }: Props) {
  if (node?.type === 'cloud') {
    const d = node.data as CloudNodeData;
    return (
      <Panel title="Component" onDelete={onDelete} key={node.id}>
        <Field label="Name"><input className="input" value={d.label} maxLength={80} onChange={(e) => onNode(node.id, { label: e.target.value })} /></Field>
        <Field label="Service">
          <select className="input" value={d.kind} onChange={(e) => onNode(node.id, { kind: e.target.value })}>
            {!SERVICES.some((s) => s.key === d.kind) && <option value={d.kind}>{getService(d.kind).label}</option>}
            {SERVICES.map((s) => <option key={s.key} value={s.key}>{s.label} ({s.provider})</option>)}
          </select>
        </Field>
        <Field label="Description"><textarea className="input" rows={3} maxLength={400} value={d.description ?? ''} onChange={(e) => onNode(node.id, { description: e.target.value })} /></Field>
        <PropsField initial={propsToText(d.props)} onCommit={(t) => onNode(node.id, { props: textToProps(t) })} />
      </Panel>
    );
  }
  if (node?.type === 'group') {
    const d = node.data as GroupNodeData;
    return (
      <Panel title="Boundary" onDelete={onDelete} key={node.id}>
        <Field label="Name"><input className="input" value={d.label} maxLength={80} onChange={(e) => onNode(node.id, { label: e.target.value })} /></Field>
        <Field label="Type">
          <select className="input" value={d.groupType} onChange={(e) => onNode(node.id, { groupType: e.target.value as GroupType })}>
            {GROUP_TYPES.map((g) => <option key={g} value={g}>{GROUP_STYLE[g].label}</option>)}
          </select>
        </Field>
        <Field label="Description"><textarea className="input" rows={3} maxLength={400} value={d.description ?? ''} onChange={(e) => onNode(node.id, { description: e.target.value })} /></Field>
        <p className="text-xs text-muted">Drag the handles on the selected boundary to resize it.</p>
      </Panel>
    );
  }
  if (edge) {
    const d = (edge.data ?? { direction: 'forward' }) as FlowEdgeData;
    return (
      <Panel title="Connection" onDelete={onDelete} key={edge.id}>
        <Field label="Label"><input className="input" value={d.label ?? ''} maxLength={80} onChange={(e) => onEdge(edge.id, { label: e.target.value })} placeholder="Orders" /></Field>
        <Field label="Protocol / port"><input className="input" value={d.protocol ?? ''} maxLength={40} onChange={(e) => onEdge(edge.id, { protocol: e.target.value })} placeholder="HTTPS 443" /></Field>
        <Field label="Flow direction">
          <select className="input" value={d.direction} onChange={(e) => onEdge(edge.id, { direction: e.target.value as FlowEdgeData['direction'] })}>
            <option value="forward">Source to target</option><option value="reverse">Target to source</option><option value="both">Both ways</option>
          </select>
        </Field>
        <Field label="Live Motion speed">
          <select className="input" value={d.speed ?? 1} onChange={(e) => onEdge(edge.id, { speed: Number(e.target.value) })}>
            <option value={0.5}>Slower</option><option value={1}>Normal</option><option value={2}>Faster</option>
          </select>
        </Field>
      </Panel>
    );
  }
  return (
    <div className="p-4 text-sm">
      <h2 className="font-semibold">Inspector</h2>
      <p className="mt-1 text-muted">Select a component, boundary or connection to edit it. Drag between the dots on two components to connect them.</p>
      {notes.length > 0 && <List title="Architecture notes" items={notes} />}
      {assumptions.length > 0 && <List title="Assumptions" items={assumptions} />}
    </div>
  );
}

function List({ title, items }: { title: string; items: string[] }) {
  return (
    <section className="mt-5">
      <h3 className="text-xs font-semibold text-muted">{title}</h3>
      <ul className="mt-1.5 list-disc space-y-1.5 pl-4 text-[13px]">{items.map((t, i) => <li key={i}>{t}</li>)}</ul>
    </section>
  );
}

function Panel({ title, onDelete, children }: { title: string; onDelete: () => void; children: React.ReactNode }) {
  return (
    <div className="space-y-3 p-4 text-sm">
      <div className="flex items-center justify-between"><h2 className="font-semibold">{title}</h2><button className="btn btn-danger !px-2 !py-1" onClick={onDelete}><Trash2 size={14} /> Delete</button></div>
      {children}
    </div>
  );
}

const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <label className="block"><span className="label !text-xs !text-muted">{label}</span>{children}</label>
);

function PropsField({ initial, onCommit }: { initial: string; onCommit: (t: string) => void }) {
  const [text, setText] = useState(initial);
  return (
    <Field label="Properties (key: value per line)">
      <textarea className="input font-mono !text-xs" rows={4} value={text} onChange={(e) => setText(e.target.value)} onBlur={() => onCommit(text)} placeholder={'instance type: m6i.large\nmin instances: 2'} />
    </Field>
  );
}
