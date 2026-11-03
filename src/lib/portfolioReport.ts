// Rich, colorful Portfolio PDF report: gradient cover band, stat cards,
// donut charts, bar & trend charts and a styled past-months table.
// Charts are drawn to canvases (2x scale) and placed into a jsPDF A4 doc.

import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

const PALETTE = ['#6366f1', '#a855f7', '#ec4899', '#f97316', '#f59e0b', '#10b981', '#14b8a6', '#3b82f6', '#8b5cf6', '#ef4444'];

export interface PortfolioReportData {
  periodLabel: string;
  cvOn: boolean;
  total: number;
  originalTotal: number;
  topTypeName: string;
  holdingsCount: number;
  pieByType: { name: string; value: number }[];
  pieByName: { name: string; value: number }[];
  lineData: { label: string; Invested: number }[];
  byMonth: { label: string; total: number; orig: number }[];
  formatAmount: (n: number) => string;
  symbol: string;
}

// ---------- canvas helpers ---------------------------------------------------

function mkCanvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w * 2;
  c.height = h * 2;
  const ctx = c.getContext('2d')!;
  ctx.scale(2, 2);
  return { c, ctx };
}

function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function hgrad(stops: Array<[number, string]>, x = 0, y = 0, w = 1, h = 0) {
  const g = mkCanvas(1, 1).ctx.createLinearGradient(x, y, x + w, y + h);
  stops.forEach(([p, c]) => g.addColorStop(p, c));
  return g;
}

function compact(n: number, symbol: string) {
  const abs = Math.abs(n);
  const sign = n < 0 ? '-' : '';
  if (abs >= 1e6) return `${sign}${symbol}${(abs / 1e6).toFixed(1)}M`;
  if (abs >= 1e3) return `${sign}${symbol}${(abs / 1e3).toFixed(abs >= 1e4 ? 0 : 1)}K`;
  return `${sign}${symbol}${Math.round(abs)}`;
}

function fmtDate(d: Date) {
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

// ---------- chart pieces -----------------------------------------------------

function headerBand(periodLabel: string, generated: string) {
  const W = 760, H = 150;
  const { c, ctx } = mkCanvas(W, H);
  ctx.fillStyle = hgrad([[0, '#4f46e5'], [0.5, '#9333ea'], [1, '#db2777']], 0, 0, W, H);
  ctx.fillRect(0, 0, W, H);
  // decorative bubbles
  ctx.fillStyle = 'rgba(255,255,255,0.09)';
  ctx.beginPath(); ctx.arc(W - 60, 30, 70, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(W - 160, 120, 46, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath(); ctx.arc(60, 130, 26, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.font = '600 14px "DM Sans", sans-serif';
  ctx.fillText('BUDDY WITH MONEY', 32, 36);
  ctx.font = '700 36px "DM Sans", sans-serif';
  ctx.fillText('Portfolio Report', 32, 84);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '400 15px "DM Sans", sans-serif';
  ctx.fillText(`${periodLabel}  ·  Generated ${generated}`, 32, 116);
  return { c, mmW: 210, mmH: (H / W) * 210 };
}

function totalCard(total: number, originalTotal: number, cvOn: boolean, label: string, fmt: (n: number) => string) {
  const W = 760, H = 130;
  const { c, ctx } = mkCanvas(W, H);
  rr(ctx, 6, 6, W - 12, H - 12, 24);
  ctx.fillStyle = hgrad([[0, '#eef2ff'], [1, '#fdf4ff']], 6, 6, W - 12, H - 12);
  ctx.fill();
  ctx.strokeStyle = '#e0e7ff';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#64748b';
  ctx.font = '600 14px "DM Sans", sans-serif';
  ctx.fillText(label.toUpperCase(), 32, 42);
  const g = ctx.createLinearGradient(32, 0, 620, 0);
  g.addColorStop(0, '#4f46e5');
  g.addColorStop(1, '#db2777');
  ctx.fillStyle = g;
  ctx.font = '800 50px "DM Sans", sans-serif';
  ctx.fillText(fmt(total), 32, 96);
  if (cvOn) {
    ctx.fillStyle = '#94a3b8';
    ctx.font = '400 15px "DM Sans", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`Original invested  ${fmt(originalTotal)}`, W - 32, 96);
    ctx.textAlign = 'left';
  }
  return { c, mmW: 178, mmH: (H / W) * 178 };
}

function statCard(value: string, label: string, tint: [string, string], accent: string) {
  const W = 240, H = 104;
  const { c, ctx } = mkCanvas(W, H);
  rr(ctx, 4, 4, W - 8, H - 8, 18);
  ctx.fillStyle = hgrad([[0, tint[0]], [1, tint[1]]], 4, 4, W - 8, H - 8);
  ctx.fill();
  ctx.fillStyle = '#64748b';
  ctx.font = '600 12px "DM Sans", sans-serif';
  ctx.fillText(label.toUpperCase(), 18, 30);
  ctx.fillStyle = accent;
  ctx.font = '800 26px "DM Sans", sans-serif';
  ctx.fillText(value, 18, 66);
  return { c, mmW: 55, mmH: (H / W) * 55 };
}

function pieChart(data: { name: string; value: number }[], size: number, centerLabel?: string) {
  const { c, ctx } = mkCanvas(size, size);
  const cx = size / 2, cy = size / 2;
  const outer = size / 2 - 6, inner = outer * 0.55;
  const sum = data.reduce((s, d) => s + d.value, 0);
  let start = -Math.PI / 2;
  data.forEach((d, i) => {
    const angle = sum > 0 ? (d.value / sum) * Math.PI * 2 : (Math.PI * 2) / Math.max(data.length, 1);
    const end = start + angle;
    ctx.beginPath();
    ctx.fillStyle = PALETTE[i % PALETTE.length];
    ctx.moveTo(cx + Math.cos(start) * inner, cy + Math.sin(start) * inner);
    ctx.arc(cx, cy, outer, start, end);
    ctx.lineTo(cx + Math.cos(end) * inner, cy + Math.sin(end) * inner);
    ctx.arc(cx, cy, inner, end, start, true);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.stroke();
    start = end;
  });
  if (centerLabel) {
    ctx.fillStyle = '#334155';
    ctx.font = '700 22px "DM Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(centerLabel, cx, cy + 2);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '400 12px "DM Sans", sans-serif';
    ctx.fillText('total', cx, cy + 22);
    ctx.textAlign = 'left';
  }
  return { c, mmW: 70, mmH: 70 };
}

function barChart(data: { name: string; value: number }[], symbol: string) {
  const W = 740, H = 260;
  const { c, ctx } = mkCanvas(W, H);
  const pad = { l: 64, r: 16, t: 24, b: 34 };
  const max = Math.max(...data.map(d => d.value), 1);
  const plotW = W - pad.l - pad.r;
  const plotH = H - pad.t - pad.b;
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 1;
  ctx.fillStyle = '#94a3b8';
  ctx.font = '400 11px "DM Sans", sans-serif';
  ctx.textAlign = 'right';
  for (let i = 0; i <= 3; i++) {
    const v = (max / 3) * i;
    const y = pad.t + plotH - (v / max) * plotH;
    ctx.beginPath();
    ctx.moveTo(pad.l, y);
    ctx.lineTo(W - pad.r, y);
    ctx.stroke();
    ctx.fillText(compact(v, symbol), pad.l - 8, y + 4);
  }
  ctx.textAlign = 'center';
  const n = data.length;
  const slot = plotW / n;
  const barW = Math.min(slot * 0.6, 64);
  data.forEach((d, i) => {
    const x = pad.l + slot * i + (slot - barW) / 2;
    const bh = (d.value / max) * plotH;
    const y = pad.t + plotH - bh;
    const g = ctx.createLinearGradient(0, y, 0, pad.t + plotH);
    const col = PALETTE[i % PALETTE.length];
    g.addColorStop(0, col);
    g.addColorStop(1, col + '55');
    rr(ctx, x, y, barW, bh, 6);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.fillStyle = '#475569';
    ctx.font = '400 11px "DM Sans", sans-serif';
    const nm = d.name.length > 9 ? d.name.slice(0, 8) + '…' : d.name;
    ctx.fillText(nm, x + barW / 2, H - 12);
    if (bh > 18) {
      ctx.fillStyle = '#334155';
      ctx.fillText(compact(d.value, symbol), x + barW / 2, y - 6);
    }
  });
  ctx.textAlign = 'left';
  return { c, mmW: 178, mmH: (H / W) * 178 };
}

function lineChart(data: { label: string; Invested: number }[], symbol: string) {
  const W = 740, H = 280;
  const { c, ctx } = mkCanvas(W, H);
  const pad = { l: 64, r: 20, t: 20, b: 34 };
  const vals = data.map(d => d.Invested);
  const max = Math.max(...vals, 1);
  const min = Math.min(...vals, 0);
  const plotW = W - pad.l - pad.r;
  const plotH = H - pad.t - pad.b;
  const px = (i: number) => pad.l + (i / Math.max(data.length - 1, 1)) * plotW;
  const py = (v: number) => pad.t + plotH - ((v - min) / (max - min || 1)) * plotH;
  ctx.strokeStyle = '#e2e8f0';
  ctx.fillStyle = '#94a3b8';
  ctx.font = '400 11px "DM Sans", sans-serif';
  ctx.textAlign = 'right';
  for (let i = 0; i <= 3; i++) {
    const v = min + ((max - min) / 3) * i;
    const y = py(v);
    ctx.beginPath();
    ctx.moveTo(pad.l, y);
    ctx.lineTo(W - pad.r, y);
    ctx.stroke();
    ctx.fillText(compact(v, symbol), pad.l - 8, y + 4);
  }
  // area gradient
  const g = ctx.createLinearGradient(0, pad.t, 0, pad.t + plotH);
  g.addColorStop(0, 'rgba(99,102,241,0.35)');
  g.addColorStop(1, 'rgba(99,102,241,0)');
  ctx.beginPath();
  ctx.moveTo(px(0), py(vals[0]));
  vals.forEach((v, i) => ctx.lineTo(px(i), py(v)));
  ctx.lineTo(px(vals.length - 1), pad.t + plotH);
  ctx.lineTo(px(0), pad.t + plotH);
  ctx.closePath();
  ctx.fillStyle = g;
  ctx.fill();
  // line
  ctx.beginPath();
  ctx.moveTo(px(0), py(vals[0]));
  vals.forEach((v, i) => ctx.lineTo(px(i), py(v)));
  ctx.strokeStyle = '#6366f1';
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  ctx.stroke();
  // dots + x labels
  ctx.textAlign = 'center';
  const step = Math.ceil(data.length / 8);
  data.forEach((d, i) => {
    ctx.beginPath();
    ctx.arc(px(i), py(vals[i]), 4, 0, Math.PI * 2);
    ctx.fillStyle = '#6366f1';
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.stroke();
    if (i % step === 0 || i === data.length - 1) {
      ctx.fillStyle = '#64748b';
      ctx.font = '400 10px "DM Sans", sans-serif';
      ctx.fillText(d.label, px(i), H - 12);
    }
  });
  ctx.textAlign = 'left';
  return { c, mmW: 178, mmH: (H / W) * 178 };
}

// ---------- doc composition --------------------------------------------------

function sectionTitle(doc: jsPDF, text: string, y: number): number {
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(49, 46, 129);
  doc.text(text, 16, y);
  doc.setDrawColor(224, 231, 255);
  doc.setLineWidth(0.8);
  doc.line(16, y + 2.5, 194, y + 2.5);
  return y + 9;
}

function footer(doc: jsPDF, page: number, generated: string) {
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(148, 163, 184);
  doc.text(`Buddy with Money · Portfolio Report · ${generated}`, 16, 290);
  doc.text(`Page ${page}`, 194, 290, { align: 'right' });
}

export async function exportPortfolioReport(d: PortfolioReportData) {
  const generated = fmtDate(new Date());
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const fmt = d.formatAmount;
  const label = d.cvOn ? 'Total Invested · Current Value' : 'Total Invested';

  // Page 1
  const band = headerBand(d.periodLabel, generated);
  doc.addImage(band.c.toDataURL('image/png'), 'PNG', 0, 0, band.mmW, band.mmH);

  let y = band.mmH + 8;
  const card = totalCard(d.total, d.originalTotal, d.cvOn, label, fmt);
  doc.addImage(card.c.toDataURL('image/png'), 'PNG', 16, y, card.mmW, card.mmH);
  y += card.mmH + 5;

  const top = d.pieByType[0];
  const statW = 55, gap = (178 - 3 * statW) / 2;
  const s1 = statCard(fmt(d.originalTotal), 'Original invested', ['#ecfdf5', '#d1fae5'], '#059669');
  const s2 = statCard(top ? compact(top.value, d.symbol) : '—', `Top · ${top ? top.name : 'None'}`, ['#fffbeb', '#fef3c7'], '#d97706');
  const s3 = statCard(String(d.holdingsCount), 'Holdings', ['#eef2ff', '#e0e7ff'], '#4f46e5');
  [s1, s2, s3].forEach((s, i) => {
    doc.addImage(s.c.toDataURL('image/png'), 'PNG', 16 + i * (statW + gap), y, s.mmW, s.mmH);
  });
  y += s1.mmH + 7;

  if (d.pieByType.length > 0) {
    y = sectionTitle(doc, 'Allocation by Type', y);
    const pie = pieChart(d.pieByType, 300, compact(d.total, d.symbol));
    doc.addImage(pie.c.toDataURL('image/png'), 'PNG', 20, y, pie.mmW, pie.mmH);
    // legend
    let ly = y + 6;
    const sum = d.pieByType.reduce((s, x) => s + x.value, 0);
    d.pieByType.slice(0, 9).forEach((row, i) => {
      if (ly > y + 68) return;
      doc.setFillColor(PALETTE[i % PALETTE.length]);
      doc.roundedRect(100, ly - 3, 4, 4, 1, 1, 'F');
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(51, 65, 85);
      const pct = sum > 0 ? ((row.value / sum) * 100).toFixed(1) : '0';
      doc.text(`${row.name} — ${fmt(row.value)} (${pct}%)`, 108, ly);
      ly += 7.2;
    });
    y += pie.mmH + 8;
  }

  footer(doc, 1, generated);

  // Page 2 — top holdings + bar
  doc.addPage();
  y = sectionTitle(doc, 'Top Holdings', 20);
  if (d.pieByName.length > 0) {
    const pie = pieChart(d.pieByName, 300);
    doc.addImage(pie.c.toDataURL('image/png'), 'PNG', 20, y, pie.mmW, pie.mmH);
    let ly = y + 6;
    d.pieByName.slice(0, 9).forEach((row, i) => {
      if (ly > y + 68) return;
      doc.setFillColor(PALETTE[(i + 2) % PALETTE.length]);
      doc.roundedRect(100, ly - 3, 4, 4, 1, 1, 'F');
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(51, 65, 85);
      doc.text(`${row.name} — ${fmt(row.value)}`, 108, ly);
      ly += 7.2;
    });
    y += pie.mmH + 8;
  } else {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(148, 163, 184);
    doc.text('No holdings yet.', 16, y);
    y += 12;
  }

  if (d.pieByType.length > 0) {
    y = sectionTitle(doc, 'Invested by Type', y);
    const bars = barChart(d.pieByType, d.symbol);
    doc.addImage(bars.c.toDataURL('image/png'), 'PNG', 16, y, bars.mmW, bars.mmH);
    y += bars.mmH + 6;
  }
  footer(doc, 2, generated);

  // Page 3 — trend + past months table
  doc.addPage();
  y = 20;
  if (d.lineData.length > 1) {
    y = sectionTitle(doc, 'Monthly Invested Trend', y);
    const line = lineChart(d.lineData, d.symbol);
    doc.addImage(line.c.toDataURL('image/png'), 'PNG', 16, y, line.mmW, line.mmH);
    y += line.mmH + 6;
  }

  if (d.byMonth.length > 0) {
    y = sectionTitle(doc, 'Past Months', Math.max(y, 20));
    const body = [...d.byMonth].reverse().map(m => {
      const base = [m.label, fmt(m.total)];
      return d.cvOn ? [...base, fmt(m.orig)] : base;
    });
    const head = d.cvOn ? [['Period', 'Invested (Current)', 'Original']] : [['Period', 'Invested']];
    autoTable(doc, {
      startY: y,
      head,
      body,
      theme: 'grid',
      styles: { font: 'helvetica', fontSize: 9, cellPadding: 2.2, textColor: [51, 65, 85], lineColor: [226, 232, 240], lineWidth: 0.2 },
      headStyles: { fillColor: [79, 70, 229], textColor: 255, fontStyle: 'bold' },
      alternateRowStyles: { fillColor: [248, 250, 252] },
      columnStyles: { 0: { cellWidth: 45 } },
      margin: { left: 16, right: 16 },
      didDrawPage: () => footer(doc, doc.getNumberOfPages(), generated),
    });
    const afterY = (doc as any).lastAutoTable?.finalY ?? y;
    const grand = d.byMonth.reduce((s, m) => s + m.total, 0);
    const grandOrig = d.byMonth.reduce((s, m) => s + m.orig, 0);
    doc.setFillColor(237, 233, 254);
    doc.roundedRect(16, afterY + 4, 178, d.cvOn ? 14 : 10, 3, 3, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(91, 33, 182);
    doc.text('Grand Total', 22, afterY + 4 + (d.cvOn ? 9 : 6.8));
    doc.text(fmt(grand), 188, afterY + 4 + (d.cvOn ? 9 : 6.8), { align: 'right' });
    if (d.cvOn) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(148, 163, 184);
      doc.text(`Original: ${fmt(grandOrig)}`, 188, afterY + 12.5, { align: 'right' });
    }
  }
  footer(doc, doc.getNumberOfPages(), generated);

  doc.save(`portfolio-report-${new Date().toISOString().slice(0, 10)}.pdf`);
}
