import { ensureSchema } from './_lib/db.js';
import { getSessionUserId } from './_lib/auth.js';

function mapRecurring(row) {
  return {
    id: row.id,
    type: row.type,
    title: row.title,
    amount: Number(row.amount),
    category: row.category,
    dayOfMonth: Number(row.day_of_month) || 1,
    paymentMethod: row.payment_method || 'promptpay',
    note: row.note || '',
    active: row.active !== false,
    lastAppliedMonth: row.last_applied_month || '',
  };
}

export async function GET(request) {
  try {
    const uid = getSessionUserId(request);
    if (!uid) {
      return Response.json({ error: 'UNAUTHORIZED', message: 'กรุณาเข้าสู่ระบบก่อน' }, { status: 401 });
    }

    const sql = await ensureSchema();
    const rows = await sql`
      SELECT id, type, title, amount, category, day_of_month, payment_method, note, active, last_applied_month
      FROM recurring_transactions
      WHERE user_id = ${uid}
      ORDER BY day_of_month ASC, created_at DESC
    `;

    return Response.json({ ok: true, recurring: rows.map(mapRecurring) });
  } catch (err) {
    console.error('Recurring GET error:', err);
    return Response.json(
      { error: 'DB_ERROR', message: 'ไม่สามารถโหลดรายการประจำได้' },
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

    // Bulk import local recurring templates on login
    if (Array.isArray(body.importItems)) {
      for (const item of body.importItems) {
        const amount = Number(item?.amount);
        if (!item?.id || !item?.title || !(amount > 0)) continue;
        const type = item.type === 'income' ? 'income' : 'expense';
        const day = Math.min(31, Math.max(1, parseInt(item.dayOfMonth, 10) || 1));
        await sql`
          INSERT INTO recurring_transactions (
            id, user_id, type, title, amount, category, day_of_month, payment_method, note, active, last_applied_month
          )
          VALUES (
            ${String(item.id)},
            ${uid},
            ${type},
            ${String(item.title).trim()},
            ${amount},
            ${String(item.category || (type === 'income' ? 'other_income' : 'other_expense'))},
            ${day},
            ${String(item.paymentMethod || 'promptpay')},
            ${String(item.note || '')},
            ${item.active !== false},
            ${String(item.lastAppliedMonth || '')}
          )
          ON CONFLICT (user_id, id) DO NOTHING
        `;
      }
      const rows = await sql`
        SELECT id, type, title, amount, category, day_of_month, payment_method, note, active, last_applied_month
        FROM recurring_transactions
        WHERE user_id = ${uid}
        ORDER BY day_of_month ASC, created_at DESC
      `;
      return Response.json({ ok: true, recurring: rows.map(mapRecurring) });
    }

    // Mark a recurring item as applied for a given YYYY-MM month
    if (body.action === 'markApplied' && body.id && typeof body.month === 'string') {
      await sql`
        UPDATE recurring_transactions
        SET last_applied_month = ${body.month}
        WHERE id = ${String(body.id)} AND user_id = ${uid}
      `;
      return Response.json({ ok: true });
    }

    // Upsert recurring item
    const id = String(body.id || `rec-${Date.now()}`);
    const type = body.type === 'income' ? 'income' : 'expense';
    const title = String(body.title || '').trim();
    const amount = Number(body.amount);
    const category = String(body.category || (type === 'income' ? 'other_income' : 'other_expense'));
    const dayOfMonth = Math.min(31, Math.max(1, parseInt(body.dayOfMonth, 10) || 1));
    const paymentMethod = String(body.paymentMethod || 'promptpay');
    const note = String(body.note || '');
    const active = body.active !== false;
    const lastAppliedMonth = String(body.lastAppliedMonth || '');

    if (!title || !(amount > 0)) {
      return Response.json(
        { error: 'INVALID_RECURRING', message: 'กรุณาระบุชื่อรายการและจำนวนเงินที่ถูกต้อง' },
        { status: 400 }
      );
    }

    const rows = await sql`
      INSERT INTO recurring_transactions (
        id, user_id, type, title, amount, category, day_of_month, payment_method, note, active, last_applied_month
      )
      VALUES (
        ${id}, ${uid}, ${type}, ${title}, ${amount}, ${category}, ${dayOfMonth}, ${paymentMethod}, ${note}, ${active}, ${lastAppliedMonth}
      )
      ON CONFLICT (user_id, id) DO UPDATE SET
        type = EXCLUDED.type,
        title = EXCLUDED.title,
        amount = EXCLUDED.amount,
        category = EXCLUDED.category,
        day_of_month = EXCLUDED.day_of_month,
        payment_method = EXCLUDED.payment_method,
        note = EXCLUDED.note,
        active = EXCLUDED.active,
        last_applied_month = EXCLUDED.last_applied_month
      RETURNING id, type, title, amount, category, day_of_month, payment_method, note, active, last_applied_month
    `;

    return Response.json({ ok: true, item: mapRecurring(rows[0]) });
  } catch (err) {
    console.error('Recurring POST error:', err);
    return Response.json(
      { error: 'DB_ERROR', message: 'ไม่สามารถบันทึกรายการประจำได้' },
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
    const id = url.searchParams.get('id');
    if (!id) {
      return Response.json({ error: 'MISSING_ID', message: 'ไม่พบรหัสรายการประจำ' }, { status: 400 });
    }

    const sql = await ensureSchema();
    await sql`DELETE FROM recurring_transactions WHERE id = ${id} AND user_id = ${uid}`;
    return Response.json({ ok: true, deletedId: id });
  } catch (err) {
    console.error('Recurring DELETE error:', err);
    return Response.json(
      { error: 'DB_ERROR', message: 'ไม่สามารถลบรายการประจำได้' },
      { status: 500 }
    );
  }
}
