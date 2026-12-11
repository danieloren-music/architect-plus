import type { Edge } from '@xyflow/react';
import { GIFEncoder, applyPalette, quantize } from 'gifenc';
import { getFontEmbedCSS, toCanvas } from 'html-to-image';
import type { FlowEdgeData } from '@/lib/diagram/flow';
import { PAD, download, slug, type ExportBounds } from './export';

const FPS = 15;
const MAX_FRAMES = 48;
const MAX_SIDE = 1600;
const TRANSPARENT = 255;

/** Records one seamless Live Motion loop of the whole diagram as an animated GIF. */
export async function downloadGif(bounds: ExportBounds, title: string, speed: number, edges: Edge[]) {
  const el = document.querySelector<HTMLElement>('.react-flow__viewport');
  if (!el) throw new Error('Canvas is not ready.');
  const w = Math.ceil(bounds.width + PAD * 2);
  const h = Math.ceil(bounds.height + PAD * 2);
  const loop = 2.6 / speed; // seconds, matches FlowEdge
  const frames = Math.min(MAX_FRAMES, Math.round(loop * FPS));
  const delay = Math.round((loop * 1000) / frames / 10) * 10; // GIF timing is in 10 ms steps

  const added: SVGElement[] = [];
  const restore: (() => void)[] = [];
  const animated = [...el.querySelectorAll<SVGGElement>('.react-flow__edge')].flatMap((node) => {
    const path = node.querySelector<SVGPathElement>('.react-flow__edge-path');
    if (!path) return [];
    const data = edges.find((e) => e.id === node.dataset.id)?.data as FlowEdgeData | undefined;
    const direction = data?.direction ?? 'forward';
    // Whole number of half-cycles per loop, so the last frame joins the first.
    const steps = Math.max(1, Math.round(2 * (data?.speed ?? 1)));
    const ways = direction === 'both' ? ['fwd', 'rev'] : [direction === 'reverse' ? 'rev' : 'fwd'];
    const dots = ways.flatMap((way) => [0, 0.5].map((offset) => {
      const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      dot.setAttribute('r', '4');
      dot.setAttribute('fill', way === 'fwd' ? '#2347C5' : '#0F766E');
      dot.setAttribute('opacity', '0.9');
      node.appendChild(dot);
      added.push(dot);
      return { dot, offset, way };
    }));
    const { animation, strokeDashoffset } = path.style;
    path.style.animation = 'none';
    restore.push(() => Object.assign(path.style, { animation, strokeDashoffset }));
    return [{ path, direction, steps, dots, length: path.getTotalLength() }];
  });

  try {
    const options = {
      backgroundColor: document.documentElement.classList.contains('dark') ? '#0f172a' : '#ffffff',
      width: w,
      height: h,
      pixelRatio: Math.min(1.5, MAX_SIDE / Math.max(w, h)),
      style: { width: `${w}px`, height: `${h}px`, transform: `translate(${-bounds.x + PAD}px, ${-bounds.y + PAD}px) scale(1)` },
      filter: (n: HTMLElement) => !['react-flow__handle', 'react-flow__resize-control', 'edge-pulse'].some((c) => n.classList?.contains(c)),
    };
    const fontEmbedCSS = await getFontEmbedCSS(el, options);
    const gif = GIFEncoder();
    let palette: number[][] = [];
    let previous: Uint8Array | null = null;

    for (let f = 0; f < frames; f++) {
      const t = f / frames;
      for (const { path, direction, steps, dots, length } of animated) {
        if (direction !== 'both') path.style.strokeDashoffset = String((direction === 'reverse' ? 1 : -1) * 12 * ((t * steps * 2) % 1));
        for (const { dot, offset, way } of dots) {
          const p = (t * steps * 0.5 + offset) % 1;
          const point = path.getPointAtLength(length * (way === 'rev' ? 1 - p : p));
          dot.setAttribute('cx', String(point.x));
          dot.setAttribute('cy', String(point.y));
        }
      }
      const canvas = await toCanvas(el, { ...options, fontEmbedCSS });
      const { data } = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height);
      if (!f) palette = quantize(data, TRANSPARENT);
      const index = applyPalette(data, palette);
      // Only store pixels that changed since the previous frame to keep the file small.
      const output = previous ? index.map((v, i) => (v === previous![i] ? TRANSPARENT : v)) : index;
      const full = [...palette];
      while (full.length <= TRANSPARENT) full.push([0, 0, 0]);
      gif.writeFrame(output, canvas.width, canvas.height, {
        palette: f ? undefined : full,
        delay,
        dispose: 1,
        transparent: f > 0,
        transparentIndex: TRANSPARENT,
      });
      previous = index;
    }

    gif.finish();
    const url = URL.createObjectURL(new Blob([new Uint8Array(gif.bytes())], { type: 'image/gif' }));
    download(url, `${slug(title)}.gif`);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } finally {
    added.forEach((n) => n.remove());
    restore.forEach((fn) => fn());
  }
}
