import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { SalaryBudget, IncomingRow, OutgoingRow, Transaction } from '@/hooks/useBudgetData';

export interface LedgerExport {
  ledger: string;
  side: 'in' | 'out';
  entries: any[];
}

const fmt = (n: number) => Number(n || 0).toLocaleString(undefined, { maximumFractionDigits: 3, minimumFractionDigits: 0 });

// ---------- Excel: single rich workbook ----------
export function exportAllToExcel(
  budget: SalaryBudget[],
  incoming: IncomingRow[],
  outgoing: OutgoingRow[],
  transactions: Transaction[],
  actualMap: Record<string, number>,
  ledgers: LedgerExport[] = [],
) {
  const wb = XLSX.utils.book_new();
  const rows: (string | number)[][] = [];

  const totalIncoming = incoming.reduce((s, r) => s + Number(r.amount), 0);
  const totalOutgoing = outgoing.reduce((s, r) => s + Number(r.amount), 0);
  const totalPlanned = budget.reduce((s, r) => s + Number(r.planned), 0);
  const totalActual = Object.values(actualMap).reduce((s, v) => s + v, 0);

  const blank = () => rows.push(['']);
  const section = (title: string) => { blank(); rows.push([title]); };

  rows.push(['Buddy with Money — Financial Report']);
  rows.push(['Generated', new Date().toLocaleString()]);
  blank();
  rows.push(['SUMMARY']);
  rows.push(['Total Income', totalIncoming, 'Total Outgoing', totalOutgoing, 'Remaining', totalIncoming - totalOutgoing]);
  rows.push(['Total Budget', totalPlanned, 'Total Spent', totalActual, 'Budget Left', totalPlanned - totalActual]);

  section('BUDGET');
  rows.push(['Source', 'Planned', 'Actual', 'Variance']);
  budget.forEach(r => rows.push([r.source, Number(r.planned), actualMap[r.source] || 0, Number(r.planned) - (actualMap[r.source] || 0)]));
  rows.push(['TOTAL', totalPlanned, totalActual, totalPlanned - totalActual]);

  section('INCOMING');
  rows.push(['Source', 'Amount']);
  incoming.forEach(r => rows.push([r.source, Number(r.amount)]));
  rows.push(['TOTAL', totalIncoming]);

  section('OUTGOING');
  rows.push(['Category', 'Amount']);
  outgoing.forEach(r => rows.push([r.category, Number(r.amount)]));
  rows.push(['TOTAL', totalOutgoing]);

  section('TRANSACTIONS');
  rows.push(['Date', 'Category', 'Amount', 'Method', 'Deduct From', 'To Be Paid', 'Notes']);
  transactions.forEach(t => rows.push([t.date, t.category_name, Number(t.amount), t.payment_method, t.deduct_from_name || '', t.to_be_paid_name || '', t.notes || '']));

  ledgers.filter(l => l.entries.length).forEach(l => {
    section(`LEDGER — ${l.side === 'in' ? 'LENDED' : 'BORROWED'}: ${l.ledger}`);
    rows.push(['Date', 'Person', 'Amount', 'Notes', 'Settled']);
    l.entries.forEach(e => rows.push([e.date, e.person_name, Number(e.amount), e.notes || '', e.is_settled ? 'Yes' : 'No']));
    const open = l.entries.reduce((s, e) => s + (e.is_settled ? 0 : Number(e.amount)), 0);
    rows.push(['OPEN TOTAL', '', open]);
  });

  const sheet = XLSX.utils.aoa_to_sheet(rows);
  sheet['!cols'] = [{ wch: 24 }, { wch: 18 }, { wch: 18 }, { wch: 16 }, { wch: 22 }, { wch: 22 }, { wch: 26 }];
  XLSX.utils.book_append_sheet(wb, sheet, 'Report');
  XLSX.writeFile(wb, `BWM_Report_${new Date().toISOString().split('T')[0]}.xlsx`);
}

// ---------- PDF: real downloadable PDF via jsPDF ----------
export function exportAllToPDF(
  budget: SalaryBudget[],
  incoming: IncomingRow[],
  outgoing: OutgoingRow[],
  transactions: Transaction[],
  actualMap: Record<string, number>,
  ledgers: LedgerExport[] = [],
) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();

  const totalIncoming = incoming.reduce((s, r) => s + Number(r.amount), 0);
  const totalOutgoing = outgoing.reduce((s, r) => s + Number(r.amount), 0);
  const totalPlanned = budget.reduce((s, r) => s + Number(r.planned), 0);
  const totalActual = Object.values(actualMap).reduce((s, v) => s + v, 0);

  // Header band
  doc.setFillColor(59, 130, 246);
  doc.rect(0, 0, pageWidth, 60, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold').setFontSize(20);
  doc.text('Buddy with Money', 32, 32);
  doc.setFontSize(11).setFont('helvetica', 'normal');
  doc.text('Financial Report', 32, 50);
  doc.setFontSize(9);
  doc.text(`Generated ${new Date().toLocaleString()}`, pageWidth - 32, 50, { align: 'right' });

  // Summary cards
  const cardY = 80;
  const cardW = (pageWidth - 64 - 16) / 3;
  const cards = [
    { label: 'Total Income', value: totalIncoming, color: [16, 185, 129] },
    { label: 'Total Outgoing', value: totalOutgoing, color: [244, 63, 94] },
    { label: 'Remaining', value: totalIncoming - totalOutgoing, color: [99, 102, 241] },
    { label: 'Total Budget', value: totalPlanned, color: [139, 92, 246] },
    { label: 'Total Spent', value: totalActual, color: [251, 146, 60] },
    { label: 'Budget Left', value: totalPlanned - totalActual, color: [14, 165, 233] },
  ];
  cards.forEach((c, i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const x = 32 + col * (cardW + 8);
    const y = cardY + row * 60;
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(x, y, cardW, 52, 6, 6, 'FD');
    doc.setFillColor(c.color[0], c.color[1], c.color[2]);
    doc.roundedRect(x, y, 4, 52, 2, 2, 'F');
    doc.setTextColor(100, 116, 139).setFont('helvetica', 'normal').setFontSize(8);
    doc.text(c.label.toUpperCase(), x + 12, y + 18);
    doc.setTextColor(15, 23, 42).setFont('helvetica', 'bold').setFontSize(13);
    doc.text(fmt(c.value), x + 12, y + 38);
  });

  let cursorY = cardY + 60 * 2 + 16;

  const table = (title: string, head: string[], body: any[][], totalRow?: any[]) => {
    if (cursorY > 720) { doc.addPage(); cursorY = 40; }
    doc.setTextColor(30, 58, 138).setFont('helvetica', 'bold').setFontSize(13);
    doc.text(title, 32, cursorY);
    cursorY += 6;
    autoTable(doc, {
      head: [head],
      body: totalRow ? [...body, totalRow] : body,
      startY: cursorY,
      margin: { left: 32, right: 32 },
      styles: { fontSize: 9, cellPadding: 5, lineColor: [226, 232, 240], lineWidth: 0.5 },
      headStyles: { fillColor: [59, 130, 246], textColor: 255, fontStyle: 'bold' },
      alternateRowStyles: { fillColor: [248, 250, 252] },
      didParseCell: (data) => {
        if (totalRow && data.row.index === body.length && data.section === 'body') {
          data.cell.styles.fillColor = [239, 246, 255];
          data.cell.styles.fontStyle = 'bold';
          data.cell.styles.textColor = [30, 64, 175];
        }
      },
    });
    cursorY = (doc as any).lastAutoTable.finalY + 18;
  };

  table('Budget', ['Source', 'Planned', 'Actual', 'Variance'],
    budget.map(r => [r.source, fmt(Number(r.planned)), fmt(actualMap[r.source] || 0), fmt(Number(r.planned) - (actualMap[r.source] || 0))]),
    ['TOTAL', fmt(totalPlanned), fmt(totalActual), fmt(totalPlanned - totalActual)]);

  table('Incoming', ['Source', 'Amount'],
    incoming.map(r => [r.source, fmt(Number(r.amount))]),
    ['TOTAL', fmt(totalIncoming)]);

  table('Outgoing', ['Category', 'Amount'],
    outgoing.map(r => [r.category, fmt(Number(r.amount))]),
    ['TOTAL', fmt(totalOutgoing)]);

  table('Transactions', ['Date', 'Category', 'Amount', 'Method', 'Deduct From', 'To Be Paid', 'Notes'],
    transactions.map(t => [t.date, t.category_name, fmt(Number(t.amount)), t.payment_method, t.deduct_from_name || '-', t.to_be_paid_name || '-', t.notes || '']));

  ledgers.filter(l => l.entries.length).forEach(l => {
    const open = l.entries.reduce((s, e) => s + (e.is_settled ? 0 : Number(e.amount)), 0);
    table(`${l.side === 'in' ? 'Lended' : 'Borrowed'} — ${l.ledger}`,
      ['Date', 'Person', 'Amount', 'Notes', 'Settled'],
      l.entries.map(e => [e.date, e.person_name, fmt(Number(e.amount)), e.notes || '', e.is_settled ? 'Yes' : 'No']),
      ['OPEN', '', fmt(open), '', '']);
  });

  // Footer on each page
  const pageCount = (doc as any).internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setTextColor(148, 163, 184).setFontSize(8).setFont('helvetica', 'normal');
    doc.text('Made by Abhishek Dhatarwal for Buddies', pageWidth / 2, doc.internal.pageSize.getHeight() - 16, { align: 'center' });
    doc.text(`Page ${i} / ${pageCount}`, pageWidth - 32, doc.internal.pageSize.getHeight() - 16, { align: 'right' });
  }

  doc.save(`BWM_Report_${new Date().toISOString().split('T')[0]}.pdf`);
}
