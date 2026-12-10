import { toPng } from 'html-to-image';

export interface ExportBounds { x: number; y: number; width: number; height: number }

const PAD = 60;
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'architecture';

/** Renders the whole diagram (not just the visible viewport) to a PNG data URL. */
export async function renderDiagramPng(bounds: ExportBounds) {
  const el = document.querySelector<HTMLElement>('.react-flow__viewport');
  if (!el) throw new Error('Canvas is not ready.');
  const w = Math.ceil(bounds.width + PAD * 2);
  const h = Math.ceil(bounds.height + PAD * 2);
  const pixelRatio = Math.max(1, Math.min(3, 8192 / Math.max(w, h)));
  const dataUrl = await toPng(el, {
    backgroundColor: '#ffffff',
    width: w,
    height: h,
    pixelRatio,
    style: { width: `${w}px`, height: `${h}px`, transform: `translate(${-bounds.x + PAD}px, ${-bounds.y + PAD}px) scale(1)` },
    filter: (n: HTMLElement) => {
      const c = n.classList;
      if (!c) return true;
      return !(c.contains('react-flow__handle') || c.contains('react-flow__resize-control') || c.contains('edge-pulse'));
    },
  });
  return { dataUrl, width: w, height: h };
}

function download(href: string, filename: string) {
  const a = document.createElement('a');
  a.href = href;
  a.download = filename;
  a.click();
}

export async function downloadPng(bounds: ExportBounds, title: string) {
  const { dataUrl } = await renderDiagramPng(bounds);
  download(dataUrl, `${slug(title)}.png`);
}

export async function downloadPdf(bounds: ExportBounds, title: string, projectName: string) {
  const [{ dataUrl, width, height }, { jsPDF }] = await Promise.all([renderDiagramPng(bounds), import('jspdf')]);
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
