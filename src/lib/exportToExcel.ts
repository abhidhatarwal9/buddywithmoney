import * as XLSX from 'xlsx';
import type { SalaryBudget, IncomingRow, OutgoingRow, Transaction } from '@/hooks/useBudgetData';

export interface LedgerExport {
  ledger: string;
  side: 'in' | 'out';
  entries: any[];
}

// ---------- Excel: single sheet with all sections ----------
export function exportAllToExcel(
  budget: SalaryBudget[],
  incoming: IncomingRow[],
  outgoing: OutgoingRow[],
  transactions: Transaction[],
  actualMap: Record<string, number>,
  ledgers: LedgerExport[] = [],
) {
  const wb = XLSX.utils.book_new();
  const ws: any = {};
  const rows: (string | number)[][] = [];

  const totalIncoming = incoming.reduce((s, r) => s + Number(r.amount), 0);
  const totalOutgoing = outgoing.reduce((s, r) => s + Number(r.amount), 0);
  const totalPlanned = budget.reduce((s, r) => s + Number(r.planned), 0);
  const totalActual = Object.values(actualMap).reduce((s, v) => s + v, 0);

  const push = (...r: (string | number)[][]) => r.forEach(x => rows.push(x));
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
    rows.push(['Date', 'Person', 'Amount', 'Notes', 'Settled', 'Group']);
    l.entries.forEach(e => rows.push([e.date, e.person_name, Number(e.amount), e.notes || '', e.is_settled ? 'Yes' : 'No', e.group_name || '']));
    const open = l.entries.reduce((s, e) => s + (e.is_settled ? 0 : Number(e.amount)), 0);
    rows.push(['OPEN TOTAL', '', open]);
  });

  const sheet = XLSX.utils.aoa_to_sheet(rows);
  sheet['!cols'] = [{ wch: 22 }, { wch: 16 }, { wch: 16 }, { wch: 14 }, { wch: 22 }, { wch: 22 }, { wch: 24 }];
  XLSX.utils.book_append_sheet(wb, sheet, 'Report');
  XLSX.writeFile(wb, 'BuddyWithMoney_Export.xlsx');
}

// ---------- PDF: single styled document ----------
export function exportAllToPDF(
  budget: SalaryBudget[],
  incoming: IncomingRow[],
  outgoing: OutgoingRow[],
  transactions: Transaction[],
  actualMap: Record<string, number>,
  ledgers: LedgerExport[] = [],
) {
  const totalIncoming = incoming.reduce((s, r) => s + Number(r.amount), 0);
  const totalOutgoing = outgoing.reduce((s, r) => s + Number(r.amount), 0);
  const totalPlanned = budget.reduce((s, r) => s + Number(r.planned), 0);
  const totalActual = Object.values(actualMap).reduce((s, v) => s + v, 0);

  const fmt = (n: number) => n.toLocaleString(undefined, { maximumFractionDigits: 3 });

  const sectionTable = (title: string, headers: string[], body: string[][], totalRow?: string[]) => `
    <h2>${title}</h2>
    <table>
      <thead><tr>${headers.map(h => `<th>${h}</th>`).join('')}</tr></thead>
      <tbody>
        ${body.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}
        ${totalRow ? `<tr class="total">${totalRow.map(c => `<td>${c}</td>`).join('')}</tr>` : ''}
      </tbody>
    </table>`;

  const ledgerHTML = ledgers.filter(l => l.entries.length).map(l => sectionTable(
    `${l.side === 'in' ? '⬇ Lended' : '⬆ Borrowed'} — ${l.ledger}`,
    ['Date', 'Person', 'Amount', 'Notes', 'Settled'],
    l.entries.map(e => [e.date, e.person_name, fmt(Number(e.amount)), e.notes || '', e.is_settled ? 'Yes' : 'No']),
    ['Open', '', fmt(l.entries.reduce((s, e) => s + (e.is_settled ? 0 : Number(e.amount)), 0)), '', ''],
  )).join('');

  const html = `<!doctype html><html><head><title>BWM Report</title>
    <style>
      *{box-sizing:border-box}
      body{font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;padding:20px 28px 80px;color:#222;font-size:12px}
      h1{color:#3b82f6;margin:0 0 4px;font-size:22px}
      h2{color:#1e3a8a;margin:18px 0 6px;font-size:14px;border-bottom:2px solid #e5e7eb;padding-bottom:3px}
      table{width:100%;border-collapse:collapse;margin:6px 0 14px;font-size:11px}
      th,td{border:1px solid #e5e7eb;padding:5px 7px;text-align:left}
      th{background:#f3f4f6;font-weight:600;color:#374151}
      tr.total{background:#eff6ff;font-weight:700;color:#1e40af}
      tr:nth-child(even) td{background:#fafafa}
      .grid{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:10px 0 4px}
      .card{padding:10px 12px;background:linear-gradient(135deg,#eff6ff,#fdf4ff);border:1px solid #dbeafe;border-radius:10px}
      .card .l{font-size:10px;color:#6b7280;text-transform:uppercase;letter-spacing:.04em}
      .card .v{font-size:16px;font-weight:700;color:#1e293b;margin-top:2px}
      .topbar{position:fixed;top:0;left:0;right:0;background:#3b82f6;color:#fff;padding:10px 18px;display:flex;justify-content:space-between;align-items:center;z-index:9999;box-shadow:0 2px 8px rgba(0,0,0,.15)}
      .topbar button{background:#fff;color:#3b82f6;border:0;padding:7px 12px;border-radius:8px;font-weight:600;cursor:pointer;font-size:12px;margin-left:6px}
      @media print{.topbar{display:none}body{padding-top:20px}tr{break-inside:avoid}h2{break-after:avoid}}
      .wrap{padding-top:50px}
      footer{margin-top:30px;text-align:center;color:#9ca3af;font-size:10px}
    </style></head><body>
    <div class="topbar">
      <span>📄 BWM Report</span>
      <div>
        <button onclick="window.print()">🖨 Print / Save PDF</button>
        <button onclick="window.close()">← Back to App</button>
      </div>
    </div>
    <div class="wrap">
      <h1>💰 Buddy with Money — Financial Report</h1>
      <div style="color:#6b7280;font-size:11px">Generated ${new Date().toLocaleString()}</div>
      <div class="grid">
        <div class="card"><div class="l">Total Income</div><div class="v">${fmt(totalIncoming)}</div></div>
        <div class="card"><div class="l">Total Outgoing</div><div class="v">${fmt(totalOutgoing)}</div></div>
        <div class="card"><div class="l">Remaining</div><div class="v">${fmt(totalIncoming - totalOutgoing)}</div></div>
        <div class="card"><div class="l">Total Budget</div><div class="v">${fmt(totalPlanned)}</div></div>
        <div class="card"><div class="l">Total Spent</div><div class="v">${fmt(totalActual)}</div></div>
        <div class="card"><div class="l">Budget Left</div><div class="v">${fmt(totalPlanned - totalActual)}</div></div>
      </div>
      ${sectionTable('Budget', ['Source', 'Planned', 'Actual', 'Variance'],
        budget.map(r => [r.source, fmt(Number(r.planned)), fmt(actualMap[r.source] || 0), fmt(Number(r.planned) - (actualMap[r.source] || 0))]),
        ['Total', fmt(totalPlanned), fmt(totalActual), fmt(totalPlanned - totalActual)])}
      ${sectionTable('Incoming', ['Source', 'Amount'], incoming.map(r => [r.source, fmt(Number(r.amount))]), ['Total', fmt(totalIncoming)])}
      ${sectionTable('Outgoing', ['Category', 'Amount'], outgoing.map(r => [r.category, fmt(Number(r.amount))]), ['Total', fmt(totalOutgoing)])}
      ${sectionTable('Transactions', ['Date', 'Category', 'Amount', 'Method', 'Deduct From', 'To Be Paid', 'Notes'],
        transactions.map(t => [t.date, t.category_name, fmt(Number(t.amount)), t.payment_method, t.deduct_from_name || '', t.to_be_paid_name || '', t.notes || '']))}
      ${ledgerHTML || ''}
      <footer>Made by Abhishek Dhatarwal for Buddies</footer>
    </div>
    </body></html>`;

  const w = window.open('', '_blank');
  if (w) { w.document.write(html); w.document.close(); }
}
