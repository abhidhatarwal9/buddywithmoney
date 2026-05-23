import * as XLSX from 'xlsx';
import type { SalaryBudget, IncomingRow, OutgoingRow, Transaction } from '@/hooks/useBudgetData';

export interface LedgerExport {
  ledger: string;
  side: 'in' | 'out';
  entries: any[];
}

export function exportAllToExcel(
  budget: SalaryBudget[],
  incoming: IncomingRow[],
  outgoing: OutgoingRow[],
  transactions: Transaction[],
  actualMap: Record<string, number>,
  ledgers: LedgerExport[] = [],
) {
  const wb = XLSX.utils.book_new();

  const budgetData = budget.map(r => ({
    Source: r.source, Planned: Number(r.planned), Actual: actualMap[r.source] || 0, Variance: Number(r.planned) - (actualMap[r.source] || 0),
  }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(budgetData), 'Budget');

  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(incoming.map(r => ({ Source: r.source, Amount: Number(r.amount) }))), 'Incoming');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(outgoing.map(r => ({ Category: r.category, Amount: Number(r.amount) }))), 'Outgoing');

  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(transactions.map(t => ({
    Date: t.date, Category: t.category_name, Amount: Number(t.amount), 'Payment Method': t.payment_method,
    'Deduct From': t.deduct_from_name || '', 'To Be Paid': t.to_be_paid_name || '', Notes: t.notes || '',
  }))), 'Transactions');

  // Detailed ledgers — one sheet per ledger (sheet names <=31 chars)
  ledgers.forEach(l => {
    if (!l.entries.length) return;
    const sheetName = `${l.side === 'in' ? 'IN' : 'OUT'} ${l.ledger}`.slice(0, 31);
    const rows = l.entries.map(e => ({
      Date: e.date, Person: e.person_name, Amount: Number(e.amount), Notes: e.notes || '', Settled: e.is_settled ? 'Yes' : 'No', Group: e.group_name || '',
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), sheetName);
  });

  XLSX.writeFile(wb, 'BuddyWithMoney_Export.xlsx');
}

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

  const ledgerSections = ledgers.filter(l => l.entries.length).map(l => `
    <h3 style="margin-top:18px;color:${l.side === 'in' ? '#0a7f5f' : '#b23a2a'};">${l.side === 'in' ? '⬇' : '⬆'} ${l.ledger}</h3>
    <table><tr><th>Date</th><th>Person</th><th>Amount</th><th>Notes</th><th>Settled</th></tr>
    ${l.entries.map(e => `<tr><td>${e.date}</td><td>${e.person_name}</td><td>${Number(e.amount).toLocaleString()}</td><td>${e.notes || ''}</td><td>${e.is_settled ? 'Yes' : 'No'}</td></tr>`).join('')}
    <tr class="total"><td colspan="2">Total</td><td colspan="3">${l.entries.reduce((s, e) => s + (e.is_settled ? 0 : Number(e.amount)), 0).toLocaleString()}</td></tr>
    </table>`).join('');

  const html = `
    <html><head><title>Buddy with Money - Report</title>
    <style>
      body { font-family: Arial, sans-serif; padding: 40px 40px 80px; color: #333; }
      h1 { color: #3b82f6; } h2 { color: #555; margin-top: 24px; }
      table { width: 100%; border-collapse: collapse; margin: 12px 0; }
      th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
      th { background: #f5f5f5; } .total { font-weight: bold; background: #f0f8ff; }
      .summary { display: flex; gap: 20px; flex-wrap: wrap; margin: 16px 0; }
      .summary-card { padding: 16px; background: #f8f9fa; border-radius: 8px; min-width: 150px; }
      .topbar { position: fixed; top: 0; left: 0; right: 0; background: #3b82f6; color: #fff; padding: 12px 20px; display: flex; justify-content: space-between; align-items: center; z-index: 9999; box-shadow: 0 2px 8px rgba(0,0,0,0.15); }
      .topbar button { background: #fff; color: #3b82f6; border: 0; padding: 8px 14px; border-radius: 8px; font-weight: 600; cursor: pointer; font-size: 14px; }
      @media print { .topbar { display: none; } body { padding-top: 40px; } }
      .body-wrap { padding-top: 60px; }
    </style></head><body>
    <div class="topbar">
      <span>📄 BWM Report</span>
      <div style="display:flex; gap:8px;">
        <button onclick="window.print()">🖨 Print / Save PDF</button>
        <button onclick="window.close(); window.history.back();">← Back to App</button>
      </div>
    </div>
    <div class="body-wrap">
    <h1>💰 Buddy with Money - Financial Report</h1>
    <div class="summary">
      <div class="summary-card"><strong>Total Income</strong><br>${totalIncoming.toLocaleString()}</div>
      <div class="summary-card"><strong>Total Outgoing</strong><br>${totalOutgoing.toLocaleString()}</div>
      <div class="summary-card"><strong>Remaining</strong><br>${(totalIncoming - totalOutgoing).toLocaleString()}</div>
      <div class="summary-card"><strong>Total Budget</strong><br>${totalPlanned.toLocaleString()}</div>
      <div class="summary-card"><strong>Total Spent</strong><br>${totalActual.toLocaleString()}</div>
    </div>
    <h2>Budget</h2><table><tr><th>Source</th><th>Planned</th><th>Actual</th><th>Variance</th></tr>
    ${budget.map(r => `<tr><td>${r.source}</td><td>${Number(r.planned).toLocaleString()}</td><td>${(actualMap[r.source] || 0).toLocaleString()}</td><td>${(Number(r.planned) - (actualMap[r.source] || 0)).toLocaleString()}</td></tr>`).join('')}
    </table>
    <h2>Transactions</h2><table><tr><th>Date</th><th>Category</th><th>Amount</th><th>Method</th><th>Deduct From</th><th>To Be Paid</th><th>Notes</th></tr>
    ${transactions.map(t => `<tr><td>${t.date}</td><td>${t.category_name}</td><td>${Number(t.amount).toLocaleString()}</td><td>${t.payment_method}</td><td>${t.deduct_from_name || ''}</td><td>${t.to_be_paid_name || ''}</td><td>${t.notes || ''}</td></tr>`).join('')}
    </table>
    <h2>Detailed Ledgers</h2>
    ${ledgerSections || '<p>No ledger entries.</p>'}
    <p style="margin-top:40px;color:#999;text-align:center;">Made by Abhishek Dhatarwal for Buddies</p>
    </div>
    </body></html>`;

  const printWindow = window.open('', '_blank');
  if (printWindow) {
    printWindow.document.write(html);
    printWindow.document.close();
  }
}
