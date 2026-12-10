import dagre from '@dagrejs/dagre';
import type { DiagramData } from './schema';

export const NODE_W = 120;
export const NODE_H = 92;
const PAD = 24;
const HEAD = 34;
const GAP = 24;

type Item = { kind: 'group' | 'node'; id: string };

/** Lays children out in a grid inside each group, then arranges top-level items left-to-right with dagre. */
export function layoutDiagram(d: DiagramData): DiagramData {
  const kids = new Map<string | null, Item[]>();
  const add = (p: string | null | undefined, it: Item) => {
    const k = p ?? null;
    kids.set(k, [...(kids.get(k) ?? []), it]);
  };
  d.groups.forEach((g) => add(g.parentId, { kind: 'group', id: g.id }));
  d.nodes.forEach((n) => add(n.parentId, { kind: 'node', id: n.id }));

  const size = new Map<string, { w: number; h: number }>();
  const rel = new Map<string, { x: number; y: number }>();

  const sizeOf = (it: Item): { w: number; h: number } => {
    const hit = size.get(it.id);
    if (hit) return hit;
    if (it.kind === 'node') {
      const s = { w: NODE_W, h: NODE_H };
      size.set(it.id, s);
      return s;
    }
    const items = kids.get(it.id) ?? [];
    if (!items.length) {
      const s = { w: 240, h: 140 };
      size.set(it.id, s);
      return s;
    }
    const sizes = items.map(sizeOf);
    const cols = items.length <= 3 ? items.length : Math.ceil(Math.sqrt(items.length * 1.4));
    const rows = Math.ceil(items.length / cols);
    const colW: number[] = Array(cols).fill(0);
    const rowH: number[] = Array(rows).fill(0);
    items.forEach((_, i) => {
      colW[i % cols] = Math.max(colW[i % cols], sizes[i].w);
      rowH[Math.floor(i / cols)] = Math.max(rowH[Math.floor(i / cols)], sizes[i].h);
    });
    const xs: number[] = [];
    const ys: number[] = [];
    let x = PAD;
    colW.forEach((w) => { xs.push(x); x += w + GAP; });
    let y = HEAD + PAD / 2;
    rowH.forEach((h) => { ys.push(y); y += h + GAP; });
    items.forEach((m, i) => rel.set(m.id, { x: xs[i % cols], y: ys[Math.floor(i / cols)] }));
    const s = { w: x - GAP + PAD, h: y - GAP + PAD };
    size.set(it.id, s);
    return s;
  };

  const top = kids.get(null) ?? [];
  top.forEach(sizeOf);

  const parentOf = new Map<string, string | null>();
  d.groups.forEach((g) => parentOf.set(g.id, g.parentId ?? null));
  d.nodes.forEach((n) => parentOf.set(n.id, n.parentId ?? null));
  const topOf = (id: string) => {
    let cur = id;
    for (let i = 0; i < 20; i++) {
      const p = parentOf.get(cur);
      if (!p) return cur;
      cur = p;
    }
    return cur;
  };

  const g = new dagre.graphlib.Graph();
  g.setGraph({ rankdir: 'LR', nodesep: 48, ranksep: 110, marginx: 0, marginy: 0 });
  g.setDefaultEdgeLabel(() => ({}));
  top.forEach((it) => g.setNode(it.id, { width: sizeOf(it).w, height: sizeOf(it).h }));
  d.edges.forEach((e) => {
    const a = topOf(e.source);
    const b = topOf(e.target);
    if (a !== b && g.hasNode(a) && g.hasNode(b)) g.setEdge(a, b);
  });
  dagre.layout(g);
  top.forEach((it) => {
    const n = g.node(it.id);
    const s = sizeOf(it);
    rel.set(it.id, { x: Math.round(n.x - s.w / 2), y: Math.round(n.y - s.h / 2) });
  });

  return {
    ...d,
    groups: d.groups.map((x) => ({ ...x, position: rel.get(x.id) ?? { x: 0, y: 0 }, size: size.get(x.id) ?? { w: 240, h: 140 } })),
    nodes: d.nodes.map((x) => ({ ...x, position: rel.get(x.id) ?? { x: 0, y: 0 } })),
    edges: d.edges.map(({ sourceHandle: _a, targetHandle: _b, ...e }) => e),
  };
}

/** Reuses positions from `prev` for items that kept their id and parent; falls back to a full layout when something is new. */
export function mergeOrLayout(next: DiagramData, prev: DiagramData): DiagramData {
  const pg = new Map(prev.groups.map((g) => [g.id, g]));
  const pn = new Map(prev.nodes.map((n) => [n.id, n]));
  let allKnown = true;
  const groups = next.groups.map((g) => {
    const p = pg.get(g.id);
    if (!p || (p.parentId ?? null) !== (g.parentId ?? null) || !p.position || !p.size) { allKnown = false; return g; }
    return { ...g, position: p.position, size: p.size };
  });
  const nodes = next.nodes.map((n) => {
    const p = pn.get(n.id);
    if (!p || (p.parentId ?? null) !== (n.parentId ?? null) || !p.position) { allKnown = false; return n; }
    return { ...n, position: p.position };
  });
  return allKnown ? { ...next, groups, nodes } : layoutDiagram(next);
}
