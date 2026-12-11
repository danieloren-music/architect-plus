import { toPng } from 'html-to-image';

export interface ExportBounds { x: number; y: number; width: number; height: number }

export const PAD = 60;
export const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'architecture';

/** Renders the whole diagram (not just the visible viewport) to a PNG data URL. */
export async function renderDiagramPng(bounds: ExportBounds, motionOn = false) {
  const el = document.querySelector<HTMLElement>('.react-flow__viewport');
  if (!el) throw new Error('Canvas is not ready.');
  const w = Math.ceil(bounds.width + PAD * 2);
  const h = Math.ceil(bounds.height + PAD * 2);
  const pixelRatio = Math.max(1, Math.min(3, 8192 / Math.max(w, h)));
  const markers: SVGCircleElement[] = [];
  try {
    if (motionOn) {
      el.querySelectorAll<SVGGElement>('.react-flow__edge').forEach((edge) => {
        const pulse = edge.querySelector<SVGGElement>('.edge-pulse');
        if (!pulse) return;
        const path = edge.querySelector<SVGPathElement>('.react-flow__edge-path');
        if (!path) return;
        const length = path.getTotalLength();
        const direction = pulse.dataset.direction;
        const colors = direction === 'both'
          ? ['#2347C5', '#0F766E']
          : direction === 'reverse'
            ? ['#0F766E', '#0F766E']
            : ['#2347C5', '#2347C5'];
        for (const [index, offset] of [0.35, 0.65].entries()) {
          const point = path.getPointAtLength(length * offset);
          const marker = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
          marker.setAttribute('cx', String(point.x));
          marker.setAttribute('cy', String(point.y));
          marker.setAttribute('r', '4');
          marker.setAttribute('fill', colors[index]);
          marker.setAttribute('opacity', '0.95');
          edge.appendChild(marker);
          markers.push(marker);
        }
      });
    }

    const dataUrl = await toPng(el, {
      backgroundColor: '#ffffff',
      width: w,
      height: h,
      pixelRatio,
      style: { width: `${w}px`, height: `${h}px`, transform: `translate(${-bounds.x + PAD}px, ${-bounds.y + PAD}px) scale(1)` },
      filter: (n: HTMLElement) => {
        const c = n.classList;
        if (!c) return true;
        return !(c.contains('react-flow__handle') || c.contains('react-flow__resize-control'));
      },
    });
    return { dataUrl, width: w, height: h };
  } finally {
    markers.forEach((marker) => marker.remove());
  }
}

export function download(href: string, filename: string) {
  const a = document.createElement('a');
  a.href = href;
  a.download = filename;
  a.click();
}

export async function downloadPng(bounds: ExportBounds, title: string, motionOn = false) {
  const { dataUrl } = await renderDiagramPng(bounds, motionOn);
  download(dataUrl, `${slug(title)}.png`);
}

export async function downloadPdf(bounds: ExportBounds, title: string, projectName: string, motionOn = false) {
  const [{ dataUrl, width, height }, { jsPDF }] = await Promise.all([renderDiagramPng(bounds, motionOn), import('jspdf')]);
  const margin = 36;
  const header = 62;
  const scale = 0.75; // CSS px -> pt
  const imgW = width * scale;
  const imgH = height * scale;
  const pageW = Math.max(imgW + margin * 2, 595);
  const pageH = imgH + header + margin * 2;
  const pdf = new jsPDF({ orientation: pageW >= pageH ? 'landscape' : 'portrait', unit: 'pt', format: [pageW, pageH] });
  const latin = (s: string) => s.replace(/[^\x20-\xFF]/g, '?');

  pdf.setProperties({ title: latin(title), subject: `Architecture diagram - ${latin(projectName)}`, creator: 'Architect+' });
  pdf.setFont('helvetica', 'bold').setFontSize(18).setTextColor(15, 23, 42).text(latin(title), margin, margin + 16);
  pdf.setFont('helvetica', 'normal').setFontSize(10).setTextColor(71, 85, 105)
    .text(`${latin(projectName)}  |  Exported ${new Date().toLocaleDateString()}  |  Architect+`, margin, margin + 34);
  pdf.setDrawColor(219, 225, 234).line(margin, margin + 44, pageW - margin, margin + 44);
  pdf.addImage(dataUrl, 'PNG', (pageW - imgW) / 2, margin + header, imgW, imgH);
  pdf.save(`${slug(title)}.pdf`);
}
