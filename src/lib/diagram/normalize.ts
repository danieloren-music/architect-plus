import type { DiagramData } from './schema';

/** Repairs structural problems (duplicate ids, dangling parents/edges, cycles) so the canvas never receives a broken graph. */
export function normalizeDiagram(input: DiagramData): DiagramData {
  const used = new Set<string>();
  const groups = input.groups.filter((g) => (used.has(g.id) ? false : (used.add(g.id), true))).map((g) => ({ ...g }));
  const groupIds = new Set(groups.map((g) => g.id));

  for (const g of groups) {
    if (g.parentId && (!groupIds.has(g.parentId) || g.parentId === g.id)) g.parentId = null;
  }
  for (const g of groups) {
    let cur = g.parentId ?? null;
    let hops = 0;
    while (cur && hops < 15) {
      if (cur === g.id) { g.parentId = null; break; }
      cur = groups.find((x) => x.id === cur)?.parentId ?? null;
      hops++;
    }
    if (hops >= 15) g.parentId = null;
  }

  const nodes = input.nodes
    .filter((n) => (used.has(n.id) ? false : (used.add(n.id), true)))
    .map((n) => ({ ...n, kind: n.kind.toLowerCase(), parentId: n.parentId && groupIds.has(n.parentId) ? n.parentId : null }));
  const nodeIds = new Set(nodes.map((n) => n.id));

  const edgeIds = new Set<string>();
  const edges = input.edges
    .filter((e) => nodeIds.has(e.source) && nodeIds.has(e.target) && e.source !== e.target)
    .map((e, i) => {
      let eid = e.id;
      while (edgeIds.has(eid)) eid = `${e.id}-${i}`;
      edgeIds.add(eid);
      return { ...e, id: eid };
    });

  return { groups, nodes, edges, notes: input.notes, assumptions: input.assumptions };
}

/** Removes layout info so the AI only reasons about structure (fewer tokens, no stale coordinates). */
export function stripLayout(d: DiagramData): DiagramData {
  return {
    ...d,
    groups: d.groups.map(({ position: _p, size: _s, ...g }) => g),
    nodes: d.nodes.map(({ position: _p, ...n }) => n),
    edges: d.edges.map(({ sourceHandle: _a, targetHandle: _b, ...e }) => e),
  };
}
