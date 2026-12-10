import { MarkerType, type Edge, type Node } from '@xyflow/react';
import { NODE_H, NODE_W } from './layout';
import type { DiagramData, DiagramEdge, GroupType } from './schema';

export type CloudNodeData = { label: string; kind: string; description?: string; props?: Record<string, string> };
export type GroupNodeData = { label: string; groupType: GroupType; description?: string };
export type FlowEdgeData = { label?: string; protocol?: string; direction: 'forward' | 'reverse' | 'both'; speed?: number };

export function markersFor(direction: DiagramEdge['direction']) {
  const m = { type: MarkerType.ArrowClosed, color: '#64748B', width: 16, height: 16 };
  return {
    markerEnd: direction !== 'reverse' ? m : undefined,
    markerStart: direction !== 'forward' ? m : undefined,
  };
}

const sizeOfNode = (n: Node) =>
  n.type === 'group'
    ? {
        w: n.width ?? n.measured?.width ?? (Number(n.style?.width) || 240),
        h: n.height ?? n.measured?.height ?? (Number(n.style?.height) || 140),
      }
    : { w: NODE_W, h: NODE_H };

/** Keeps parents before children, as React Flow requires for sub-flows. */
export function sortNodesForFlow<T extends Node>(nodes: T[]): T[] {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const depth = (n: Node): number => {
    let d = 0;
    let cur = n.parentId ? byId.get(n.parentId) : undefined;
    while (cur && d < 20) { d++; cur = cur.parentId ? byId.get(cur.parentId) : undefined; }
    return d;
  };
  return nodes
    .map((n, i) => ({ n, i, d: depth(n) }))
    .sort((a, b) => a.d - b.d || a.i - b.i)
    .map((x) => x.n);
}

export function toFlow(d: DiagramData): { nodes: Node[]; edges: Edge[] } {
  const pos = new Map<string, { x: number; y: number; w: number; h: number; parent?: string | null }>();
  d.groups.forEach((g) => pos.set(g.id, { ...(g.position ?? { x: 0, y: 0 }), w: g.size?.w ?? 240, h: g.size?.h ?? 140, parent: g.parentId }));
  d.nodes.forEach((n) => pos.set(n.id, { ...(n.position ?? { x: 0, y: 0 }), w: NODE_W, h: NODE_H, parent: n.parentId }));
  const abs = (id: string) => {
    let x = 0, y = 0, cur: string | null | undefined = id, hops = 0;
    while (cur && hops < 20) { const p = pos.get(cur); if (!p) break; x += p.x; y += p.y; cur = p.parent; hops++; }
    const self = pos.get(id)!;
    return { cx: x + self.w / 2, cy: y + self.h / 2 };
  };

  const nodes: Node[] = [
    ...d.groups.map((g): Node => ({
      id: g.id,
      type: 'group',
      position: g.position ?? { x: 0, y: 0 },
      parentId: g.parentId ?? undefined,
      style: { width: g.size?.w ?? 240, height: g.size?.h ?? 140 },
      data: { label: g.label, groupType: g.groupType, description: g.description } satisfies GroupNodeData,
    })),
    ...d.nodes.map((n): Node => ({
      id: n.id,
      type: 'cloud',
      position: n.position ?? { x: 0, y: 0 },
      parentId: n.parentId ?? undefined,
      data: { label: n.label, kind: n.kind, description: n.description, props: n.props } satisfies CloudNodeData,
    })),
  ];

  const edges: Edge[] = d.edges.map((e) => {
    let sh = e.sourceHandle, th = e.targetHandle;
    if (!sh || !th) {
      const a = abs(e.source), b = abs(e.target);
      const dx = b.cx - a.cx, dy = b.cy - a.cy;
      [sh, th] = Math.abs(dx) >= Math.abs(dy) * 0.6 ? (dx >= 0 ? ['r', 'l'] : ['l', 'r']) : dy >= 0 ? ['b', 't'] : ['t', 'b'];
    }
    return {
      id: e.id,
      type: 'flow',
      source: e.source,
      target: e.target,
      sourceHandle: sh,
      targetHandle: th,
      data: { label: e.label, protocol: e.protocol, direction: e.direction, speed: e.speed } satisfies FlowEdgeData,
      ...markersFor(e.direction),
    };
  });

  return { nodes: sortNodesForFlow(nodes), edges };
}

export function fromFlow(
  nodes: Node[],
  edges: Edge[],
  meta: { notes: string[]; assumptions: string[] },
): DiagramData {
  const r = (n: number) => Math.round(n);
  return {
    groups: nodes.filter((n) => n.type === 'group').map((n) => {
      const d = n.data as GroupNodeData;
      const s = sizeOfNode(n);
      return { id: n.id, label: d.label, groupType: d.groupType, parentId: n.parentId ?? null, description: d.description, position: { x: r(n.position.x), y: r(n.position.y) }, size: { w: r(s.w), h: r(s.h) } };
    }),
    nodes: nodes.filter((n) => n.type === 'cloud').map((n) => {
      const d = n.data as CloudNodeData;
      return { id: n.id, label: d.label, kind: d.kind, parentId: n.parentId ?? null, description: d.description, props: d.props, position: { x: r(n.position.x), y: r(n.position.y) } };
    }),
    edges: edges.map((e) => {
      const d = (e.data ?? {}) as FlowEdgeData;
      const h = (v?: string | null) => (v === 'l' || v === 'r' || v === 't' || v === 'b' ? v : undefined);
      return { id: e.id, source: e.source, target: e.target, label: d.label, protocol: d.protocol, direction: d.direction ?? 'forward', speed: d.speed, sourceHandle: h(e.sourceHandle), targetHandle: h(e.targetHandle) };
    }),
    notes: meta.notes,
    assumptions: meta.assumptions,
  };
}
