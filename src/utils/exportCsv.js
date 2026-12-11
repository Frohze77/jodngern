import { getCategoryById, PAYMENT_METHODS } from '../data/mockData';

function escapeCsvCell(value) {
  let str = String(value ?? '');
  // Neutralize spreadsheet formula injection
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportTransactionsCsv(transactions, periodLabel = 'all') {
  if (!Array.isArray(transactions) || transactions.length === 0) {
    return false;
  }

  const headers = [
    'วันที่',
    'ประเภท',
    'ชื่อรายการ',
    'หมวดหมู่',
    'จำนวนเงิน (บาท)',
    'ช่องทางชำระเงิน',
    'หมายเหตุ',
  ];

  const rows = transactions.map((tx) => {
    const cat = getCategoryById(tx.category);
    const pm =
      PAYMENT_METHODS.find((m) => m.id === tx.paymentMethod)?.label ||
      tx.paymentMethod ||
      '';
    const signedAmount =
      tx.type === 'income' ? Number(tx.amount).toFixed(2) : (-Number(tx.amount)).toFixed(2);

    return [
      tx.date || '',
      tx.type === 'income' ? 'รายรับ' : 'รายจ่าย',
      tx.title || '',
      cat?.label || tx.category || '',
      signedAmount,
      pm,
      tx.note || '',
    ].map(escapeCsvCell);
  });

  // UTF-8 BOM so Microsoft Excel renders Thai characters properly
  const csvContent =
    '\uFEFF' + [headers.map(escapeCsvCell).join(','), ...rows.map((r) => r.join(','))].join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const safeLabel = String(periodLabel || 'all').replace(/[^a-zA-Z0-9_-]/g, '_');
  const link = document.createElement('a');
  link.href = url;
  link.download = `jodngern_${safeLabel}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}
