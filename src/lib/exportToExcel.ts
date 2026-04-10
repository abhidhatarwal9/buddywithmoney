import * as XLSX from 'xlsx';
import type { SalaryBudget, IncomingRow, OutgoingRow, Transaction } from '@/hooks/useBudgetData';

export function exportAllToExcel(
  budget: SalaryBudget[],
  incoming: IncomingRow[],
  outgoing: OutgoingRow[],
  transactions: Transaction[],
  actualMap: Record<string, number>,
) {
  const wb = XLSX.utils.book_new();

  const budgetData = budget.map(r => ({
    Source: r.source,
    Planned: Number(r.planned),
    Actual: actualMap[r.source] || 0,
    Variance: Number(r.planned) - (actualMap[r.source] || 0),
  }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(budgetData), 'Budget');

  const incomingData = incoming.map(r => ({ Source: r.source, Amount: Number(r.amount) }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(incomingData), 'Incoming');

  const outgoingData = outgoing.map(r => ({ Category: r.category, Amount: Number(r.amount) }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(outgoingData), 'Outgoing');

  const txData = transactions.map(t => ({
    Date: t.date,
    Category: t.category_name,
    Amount: Number(t.amount),
    'Payment Method': t.payment_method,
    Notes: t.notes || '',
  }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(txData), 'Transactions');

  XLSX.writeFile(wb, 'SmartBudget_Export.xlsx');
}
