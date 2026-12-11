import { ensureSchema } from './_lib/db.js';
import { getSessionUserId } from './_lib/auth.js';

function mapTx(row) {
  return {
    id: row.id,
    type: row.type,
    title: row.title,
    amount: Number(row.amount),
    category: row.category,
    date: row.date,
    paymentMethod: row.payment_method,
    note: row.note || '',
  };
}

function sanitizeCategoryBudgets(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out = {};
  for (const [key, val] of Object.entries(raw)) {
    const num = Number(val);
    if (typeof key === 'string' && key.length <= 40 && Number.isFinite(num) && num > 0) {
      out[key] = Math.round(num * 100) / 100;
    }
  }
  return out;
}

export async function GET(request) {
  try {
    const uid = getSessionUserId(request);
    if (!uid) {
      return Response.json({ error: 'UNAUTHORIZED', message: 'กรุณาเข้าสู่ระบบก่อน' }, { status: 401 });
    }

    const sql = await ensureSchema();
    const [txRows, userRows] = await Promise.all([
      sql`
        SELECT id, type, title, amount, category, date, payment_method, note
        FROM transactions
        WHERE user_id = ${uid}
        ORDER BY date DESC, created_at DESC
      `,
      sql`SELECT monthly_budget, category_budgets FROM users WHERE id = ${uid} LIMIT 1`,
    ]);

    return Response.json({
      ok: true,
      transactions: txRows.map(mapTx),
      monthlyBudget: Number(userRows[0]?.monthly_budget) || 40000,
      categoryBudgets: sanitizeCategoryBudgets(userRows[0]?.category_budgets),
    });
  } catch (err) {
    console.error('Transactions GET error:', err);
    return Response.json(
      { error: 'DB_ERROR', message: 'ไม่สามารถโหลดข้อมูลจากฐานข้อมูลได้' },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const uid = getSessionUserId(request);
    if (!uid) {
      return Response.json({ error: 'UNAUTHORIZED', message: 'กรุณาเข้าสู่ระบบก่อน' }, { status: 401 });
    }

    const body = await request.json().catch(() => null);
    if (!body) {
      return Response.json({ error: 'INVALID_REQUEST', message: 'ข้อมูลไม่ถูกต้อง' }, { status: 400 });
    }

    const sql = await ensureSchema();

    // Update monthly budget preference
    if (body.monthlyBudget !== undefined) {
      const budget = Number(body.monthlyBudget);
      if (!(budget > 0)) {
        return Response.json({ error: 'INVALID_BUDGET', message: 'งบประมาณต้องมากกว่า 0' }, { status: 400 });
      }
      await sql`UPDATE users SET monthly_budget = ${budget} WHERE id = ${uid}`;
      return Response.json({ ok: true, monthlyBudget: budget });
    }

    // Update category budgets preference
    if (body.categoryBudgets !== undefined) {
      const clean = sanitizeCategoryBudgets(body.categoryBudgets);
      await sql`
        UPDATE users
        SET category_budgets = ${JSON.stringify(clean)}::jsonb
        WHERE id = ${uid}
      `;
      return Response.json({ ok: true, categoryBudgets: clean });
    }

    // Bulk import from localStorage
    if (Array.isArray(body.importItems)) {
      let imported = 0;
      for (const item of body.importItems) {
        const amount = Number(item?.amount);
        if (!item?.id || !item?.title || !(amount > 0)) continue;
        const type = item.type === 'income' ? 'income' : 'expense';
        const res = await sql`
          INSERT INTO transactions (id, user_id, type, title, amount, category, date, payment_method, note)
          VALUES (
            ${String(item.id)},
            ${uid},
            ${type},
            ${String(item.title).trim()},
            ${amount},
            ${String(item.category || (type === 'income' ? 'other_income' : 'other_expense'))},
            ${String(item.date || new Date().toISOString().slice(0, 10))},
            ${String(item.paymentMethod || 'promptpay')},
            ${String(item.note || '')}
          )
          ON CONFLICT (user_id, id) DO NOTHING
          RETURNING id
        `;
        if (res.length > 0) imported += 1;
      }

      const rows = await sql`
        SELECT id, type, title, amount, category, date, payment_method, note
        FROM transactions
        WHERE user_id = ${uid}
        ORDER BY date DESC, created_at DESC
      `;
      return Response.json({ ok: true, imported, transactions: rows.map(mapTx) });
    }

    // Upsert single transaction
    const id = String(body.id || `tx-${Date.now()}`);
    const type = body.type === 'income' ? 'income' : 'expense';
    const title = String(body.title || '').trim();
    const amount = Number(body.amount);
    const category = String(body.category || (type === 'income' ? 'other_income' : 'other_expense'));
    const date = String(body.date || new Date().toISOString().slice(0, 10));
    const paymentMethod = String(body.paymentMethod || 'promptpay');
    const note = String(body.note || '');

    if (!title || !(amount > 0)) {
      return Response.json(
        { error: 'INVALID_TRANSACTION', message: 'กรุณาระบุชื่อรายการและจำนวนเงินที่ถูกต้อง' },
        { status: 400 }
      );
    }

    const rows = await sql`
      INSERT INTO transactions (id, user_id, type, title, amount, category, date, payment_method, note)
      VALUES (${id}, ${uid}, ${type}, ${title}, ${amount}, ${category}, ${date}, ${paymentMethod}, ${note})
      ON CONFLICT (user_id, id) DO UPDATE SET
        type = EXCLUDED.type,
        title = EXCLUDED.title,
        amount = EXCLUDED.amount,
        category = EXCLUDED.category,
        date = EXCLUDED.date,
        payment_method = EXCLUDED.payment_method,
        note = EXCLUDED.note
      RETURNING id, type, title, amount, category, date, payment_method, note
    `;

    return Response.json({ ok: true, transaction: mapTx(rows[0]) });
  } catch (err) {
    console.error('Transactions POST error:', err);
    return Response.json(
      { error: 'DB_ERROR', message: 'ไม่สามารถบันทึกลงฐานข้อมูลได้' },
      { status: 500 }
    );
  }
}

export async function DELETE(request) {
  try {
    const uid = getSessionUserId(request);
    if (!uid) {
      return Response.json({ error: 'UNAUTHORIZED', message: 'กรุณาเข้าสู่ระบบก่อน' }, { status: 401 });
    }

    const url = new URL(request.url);
    const clearAll = url.searchParams.get('all') === '1';
    const id = url.searchParams.get('id');

    const sql = await ensureSchema();

    if (clearAll) {
      await sql`DELETE FROM transactions WHERE user_id = ${uid}`;
      return Response.json({ ok: true, cleared: true });
    }

    if (!id) {
      return Response.json({ error: 'MISSING_ID', message: 'ไม่พบรหัสรายการ' }, { status: 400 });
    }

    await sql`DELETE FROM transactions WHERE id = ${id} AND user_id = ${uid}`;
    return Response.json({ ok: true, deletedId: id });
  } catch (err) {
    console.error('Transactions DELETE error:', err);
    return Response.json(
      { error: 'DB_ERROR', message: 'ไม่สามารถลบรายการจากฐานข้อมูลได้' },
      { status: 500 }
    );
  }
}
