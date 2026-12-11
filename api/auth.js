import crypto from 'node:crypto';
import { ensureSchema } from './_lib/db.js';
import {
  hashPassword,
  verifyPassword,
  getSessionUserId,
  buildSessionCookie,
  buildClearSessionCookie,
} from './_lib/auth.js';

function sanitizeUser(row) {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    monthlyBudget: Number(row.monthly_budget) || 40000,
    categoryBudgets:
      row.category_budgets && typeof row.category_budgets === 'object' && !Array.isArray(row.category_budgets)
        ? row.category_budgets
        : {},
  };
}

export async function GET(request) {
  try {
    const uid = getSessionUserId(request);
    if (!uid) {
      return Response.json({ user: null });
    }
    const sql = await ensureSchema();
    const rows = await sql`
      SELECT id, email, name, monthly_budget, category_budgets
      FROM users
      WHERE id = ${uid}
      LIMIT 1
    `;
    if (rows.length === 0) {
      return Response.json(
        { user: null },
        { headers: { 'Set-Cookie': buildClearSessionCookie(request) } }
      );
    }
    return Response.json({ user: sanitizeUser(rows[0]) });
  } catch (err) {
    console.error('Auth GET error:', err);
    return Response.json(
      { error: 'AUTH_ERROR', message: 'ไม่สามารถตรวจสอบสถานะผู้ใช้ได้' },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const body = await request.json().catch(() => null);
    if (!body || !body.action) {
      return Response.json(
        { error: 'INVALID_REQUEST', message: 'คำขอไม่ถูกต้อง' },
        { status: 400 }
      );
    }

    if (body.action === 'logout') {
      return Response.json(
        { ok: true, user: null },
        { headers: { 'Set-Cookie': buildClearSessionCookie(request) } }
      );
    }

    if (body.action === 'updateProfile') {
      const uid = getSessionUserId(request);
      if (!uid) {
        return Response.json({ error: 'UNAUTHORIZED', message: 'กรุณาเข้าสู่ระบบก่อน' }, { status: 401 });
      }
      const name = String(body.name || '').trim();
      if (!name || name.length > 80) {
        return Response.json(
          { error: 'INVALID_NAME', message: 'กรุณากรอกชื่อที่แสดง (1–80 ตัวอักษร)' },
          { status: 400 }
        );
      }
      const sql = await ensureSchema();
      const rows = await sql`
        UPDATE users
        SET name = ${name}
        WHERE id = ${uid}
        RETURNING id, email, name, monthly_budget, category_budgets
      `;
      if (rows.length === 0) {
        return Response.json({ error: 'NOT_FOUND', message: 'ไม่พบบัญชีผู้ใช้' }, { status: 404 });
      }
      return Response.json({ ok: true, user: sanitizeUser(rows[0]) });
    }

    if (body.action === 'changePassword') {
      const uid = getSessionUserId(request);
      if (!uid) {
        return Response.json({ error: 'UNAUTHORIZED', message: 'กรุณาเข้าสู่ระบบก่อน' }, { status: 401 });
      }
      const currentPassword = String(body.currentPassword || '');
      const newPassword = String(body.newPassword || '');
      if (!currentPassword) {
        return Response.json(
          { error: 'INVALID_PASSWORD', message: 'กรุณากรอกรหัสผ่านปัจจุบัน' },
          { status: 400 }
        );
      }
      if (newPassword.length < 6) {
        return Response.json(
          { error: 'INVALID_PASSWORD', message: 'รหัสผ่านใหม่ต้องมีอย่างน้อย 6 ตัวอักษร' },
          { status: 400 }
        );
      }

      const sql = await ensureSchema();
      const rows = await sql`
        SELECT id, password_hash
        FROM users
        WHERE id = ${uid}
        LIMIT 1
      `;
      if (rows.length === 0 || !verifyPassword(currentPassword, rows[0].password_hash)) {
        return Response.json(
          { error: 'INVALID_CREDENTIALS', message: 'รหัสผ่านปัจจุบันไม่ถูกต้อง' },
          { status: 401 }
        );
      }

      const nextHash = hashPassword(newPassword);
      await sql`UPDATE users SET password_hash = ${nextHash} WHERE id = ${uid}`;
      return Response.json(
        { ok: true, message: 'เปลี่ยนรหัสผ่านเรียบร้อยแล้ว' },
        { headers: { 'Set-Cookie': buildSessionCookie(uid, request) } }
      );
    }

    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');

    if (!email || !email.includes('@')) {
      return Response.json(
        { error: 'INVALID_EMAIL', message: 'กรุณากรอกอีเมลให้ถูกต้อง' },
        { status: 400 }
      );
    }
    if (password.length < 6) {
      return Response.json(
        { error: 'INVALID_PASSWORD', message: 'รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร' },
        { status: 400 }
      );
    }

    const sql = await ensureSchema();

    if (body.action === 'register') {
      const name = String(body.name || '').trim() || email.split('@')[0];
      const existing = await sql`SELECT id FROM users WHERE email = ${email} LIMIT 1`;
      if (existing.length > 0) {
        return Response.json(
          { error: 'EMAIL_EXISTS', message: 'อีเมลนี้ถูกใช้งานแล้ว กรุณาเข้าสู่ระบบแทน' },
          { status: 409 }
        );
      }

      const id = `usr_${crypto.randomUUID()}`;
      const passwordHash = hashPassword(password);
      const inserted = await sql`
        INSERT INTO users (id, email, name, password_hash)
        VALUES (${id}, ${email}, ${name}, ${passwordHash})
        RETURNING id, email, name, monthly_budget, category_budgets
      `;

      return Response.json(
        { ok: true, user: sanitizeUser(inserted[0]) },
        { headers: { 'Set-Cookie': buildSessionCookie(id, request) } }
      );
    }

    if (body.action === 'login') {
      const rows = await sql`
        SELECT id, email, name, password_hash, monthly_budget, category_budgets
        FROM users
        WHERE email = ${email}
        LIMIT 1
      `;
      if (rows.length === 0 || !verifyPassword(password, rows[0].password_hash)) {
        return Response.json(
          { error: 'INVALID_CREDENTIALS', message: 'อีเมลหรือรหัสผ่านไม่ถูกต้อง' },
          { status: 401 }
        );
      }

      const user = sanitizeUser(rows[0]);
      return Response.json(
        { ok: true, user },
        { headers: { 'Set-Cookie': buildSessionCookie(user.id, request) } }
      );
    }

    return Response.json(
      { error: 'UNKNOWN_ACTION', message: 'ไม่รองรับคำสั่งนี้' },
      { status: 400 }
    );
  } catch (err) {
    console.error('Auth POST error:', err);
    return Response.json(
      { error: 'AUTH_ERROR', message: 'เกิดข้อผิดพลาดในการยืนยันตัวตน' },
      { status: 500 }
    );
  }
}
