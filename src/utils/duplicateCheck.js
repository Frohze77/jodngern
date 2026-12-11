function extractRefTokens(text = '') {
  const matches = String(text).match(/[A-Za-z0-9]{8,}/g) || [];
  return matches.map((m) => m.toLowerCase());
}

function normalizeText(str = '') {
  return String(str)
    .toLowerCase()
    .replace(/[\s\-_.,()[\]]+/g, '')
    .trim();
}

/**
 * Checks whether a parsed slip/transaction looks like a duplicate of an existing one.
 * Returns { match, reason } or null.
 */
export function findDuplicateTransaction(candidate, existingList = []) {
  if (!candidate || !Array.isArray(existingList) || existingList.length === 0) {
    return null;
  }

  const candAmount = Number(candidate.amount) || 0;
  const candDate = String(candidate.date || '').trim();
  const candType = candidate.type === 'income' ? 'income' : 'expense';
  const candTitle = normalizeText(candidate.title);
  const candRefs = extractRefTokens(`${candidate.title || ''} ${candidate.note || ''}`);

  for (const tx of existingList) {
    if (!tx) continue;
    if (candidate.id && tx.id === candidate.id) continue;

    // 1. Exact reference code match inside note/title
    if (candRefs.length > 0) {
      const txRefs = extractRefTokens(`${tx.title || ''} ${tx.note || ''}`);
      const refHit = candRefs.find((r) => txRefs.includes(r));
      if (refHit && Math.abs((Number(tx.amount) || 0) - candAmount) < 0.01) {
        return {
          match: tx,
          reason: `เลขอ้างอิง (${refHit}) และยอดเงินตรงกับรายการเดิม`,
        };
      }
    }

    // 2. Same date + same type + exact same amount
    const sameAmount = Math.abs((Number(tx.amount) || 0) - candAmount) < 0.01;
    const sameDate = candDate && tx.date === candDate;
    const sameType = tx.type === candType;

    if (sameAmount && sameDate && sameType && candAmount > 0) {
      const txTitle = normalizeText(tx.title);
      const titleSimilar =
        candTitle &&
        txTitle &&
        (candTitle === txTitle || candTitle.includes(txTitle) || txTitle.includes(candTitle));

      return {
        match: tx,
        reason: titleSimilar
          ? 'ชื่อรายการ ยอดเงิน และวันที่ตรงกับรายการเดิม'
          : 'ยอดเงินและวันที่ตรงกับรายการเดิมที่มีอยู่แล้ว',
      };
    }
  }

  return null;
}
