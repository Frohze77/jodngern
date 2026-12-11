import { getSessionUserId } from './_lib/auth.js';

const RATE_WINDOW_MS = 60 * 1000; // 1 minute
const RATE_MAX_PER_WINDOW = 20; // allows 2 batches of 10 slips/min
const MAX_BASE64_LENGTH = 5_500_000; // ~4 MB decoded
const rateBuckets = new Map();

function checkRateLimit(key) {
  const now = Date.now();
  const timestamps = (rateBuckets.get(key) || []).filter((ts) => now - ts < RATE_WINDOW_MS);
  if (timestamps.length >= RATE_MAX_PER_WINDOW) {
    rateBuckets.set(key, timestamps);
    return false;
  }
  timestamps.push(now);
  rateBuckets.set(key, timestamps);
  // Prevent unbounded memory growth across many unique IPs
  if (rateBuckets.size > 500) {
    const oldestKey = rateBuckets.keys().next().value;
    if (oldestKey) rateBuckets.delete(oldestKey);
  }
  return true;
}

const ALLOWED_CATEGORIES = [
  'food',
  'housing',
  'transport',
  'shopping',
  'health',
  'entertainment',
  'other_expense',
  'salary',
  'freelance',
  'investment',
  'business',
  'bonus',
  'other_income',
];

const MODEL_CANDIDATES = [
  'gemini-3.8-flash',
  'gemini-4-hydrogen',
  'gemini-2.5-flash',
];

const SLIP_SCHEMA = {
  type: 'OBJECT',
  properties: {
    type: {
      type: 'STRING',
      enum: ['income', 'expense'],
      description: 'Transaction direction: expense for money transferred out or paid, income for money received',
    },
    amount: {
      type: 'NUMBER',
      description: 'Total transaction amount in THB as a positive number (excluding fee unless bundled)',
    },
    title: {
      type: 'STRING',
      description: 'Concise Thai transaction title, e.g. โอนเงินให้ ร้านกาแฟ (K PLUS) or ชำระพร้อมเพย์',
    },
    category: {
      type: 'STRING',
      enum: ALLOWED_CATEGORIES,
      description: 'Best matching category ID',
    },
    date: {
      type: 'STRING',
      description: 'Transaction date in Gregorian YYYY-MM-DD format (convert Buddhist Era year like 2569 to 2026)',
    },
    paymentMethod: {
      type: 'STRING',
      enum: ['promptpay', 'bank', 'credit', 'cash'],
      description: 'Payment method inferred from the slip',
    },
    note: {
      type: 'STRING',
      description: 'Extra details such as bank name, recipient/sender name, or time/reference',
    },
  },
  required: ['type', 'amount', 'title', 'category', 'date', 'paymentMethod'],
};

function buildPrompt(todayIso) {
  return `คุณคือผู้ช่วยอ่านสลิปโอนเงินและใบเสร็จของธนาคารไทย (เช่น K PLUS, SCB EASY, Krungthai NEXT, BualuangM, KMA, ttb touch, GSB MyMo, TrueMoney Wallet, PromptPay)
จงวิเคราะห์รูปภาพที่แนบมาแล้วดึงข้อมูลออกมาเป็น JSON ตาม schema ที่กำหนด:
- type: ปกติสลิปโอนเงินออก / สแกนจ่าย / ชำระเงิน ให้ใช้ "expense" ยกเว้นระบุชัดเจนว่าเป็นเงินเข้า/เงินเดือน/รับโอนให้ใช้ "income"
- amount: ยอดเงินรวมเป็นตัวเลข (เช่น 350.50) ห้ามใส่เครื่องหมายคอมมาหรือสกุลเงิน
- title: สรุปชื่อรายการภาษาไทยสั้นๆ กระชับ เข้าใจง่าย (เช่น "โอนให้ คุณ... (K PLUS)" หรือ "ชำระค่าสินค้า ...")
- category: เลือกให้ตรงที่สุดจากรายการ:
  - รายจ่าย: food (อาหาร/เครื่องดื่ม/คาเฟ่), housing (ค่าเช่า/น้ำ/ไฟ/เน็ต), transport (น้ำมัน/ทางด่วน/เดินทาง), shopping (ซื้อของ/ช้อปปิ้ง), health (โรงพยาบาล/ยา/ฟิตเนส), entertainment (หนัง/เกม/สมาชิก), other_expense (โอนทั่วไป/อื่นๆ)
  - รายรับ: salary, freelance, investment, business, bonus, other_income
- date: วันที่ทำรายการในรูปแบบ ค.ศ. YYYY-MM-DD (สำคัญ: หากบนสลิปเป็น พ.ศ. เช่น 2569 หรือ 69 ให้แปลงเป็น ค.ศ. 2026; หากไม่พบวันที่ให้ใช้ "${todayIso}")
- paymentMethod: เลือก "promptpay" หากเป็นพร้อมเพย์/สแกน QR, "bank" หากเป็นการโอนผ่านบัญชีธนาคาร, "credit" หากเป็นบัตรเครดิต, "cash" หากเป็นเงินสด
- note: ระบุธนาคาร, ชื่อผู้รับ/ร้านค้า, เวลา หรือเลขที่อ้างอิงสั้นๆ (ถ้ามี)`;
}

async function callGeminiWithFallback({ apiKey, imageBase64, mimeType, todayIso }) {
  const payload = {
    contents: [
      {
        parts: [
          { text: buildPrompt(todayIso) },
          {
            inlineData: {
              mimeType,
              data: imageBase64,
            },
          },
        ],
      },
    ],
    generationConfig: {
      temperature: 0.1,
      responseMimeType: 'application/json',
      responseSchema: SLIP_SCHEMA,
    },
  };

  let lastError = null;

  for (const model of MODEL_CANDIDATES) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (res.ok) {
      const data = await res.json();
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawText) {
        throw new Error('Gemini returned an empty response');
      }
      return { parsed: JSON.parse(rawText), model };
    }

    const errBody = await res.json().catch(() => ({}));
    const errMsg = errBody?.error?.message || `HTTP ${res.status}`;
    lastError = { status: res.status, message: errMsg, model };

    // Retry next candidate only when model is unavailable/not found
    if (res.status === 404 || errMsg.toLowerCase().includes('not found')) {
      continue;
    }

    break;
  }

  const err = new Error(lastError?.message || 'Gemini API request failed');
  err.status = lastError?.status || 502;
  throw err;
}

export async function POST(request) {
  try {
    const uid = getSessionUserId(request);
    const userProvidedKey = (request.headers.get('x-gemini-api-key') || '').trim();
    const serverKey = (process.env.GEMINI_API_KEY || '').trim();

    if (!userProvidedKey && !uid) {
      return Response.json(
        {
          error: 'AUTH_REQUIRED',
          message: 'กรุณาเข้าสู่ระบบเพื่อใช้ AI อ่านสลิปฟรี หรือใส่ Gemini API Key ของคุณเอง',
        },
        { status: 401 }
      );
    }

    const clientIp =
      (request.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'unknown';
    const rateKey = uid ? `usr:${uid}` : `ip:${clientIp}`;
    if (!checkRateLimit(rateKey)) {
      return Response.json(
        {
          error: 'RATE_LIMITED',
          message: 'ส่งคำขออ่านสลิปถี่เกินไป กรุณารอสักครู่ (1 นาที) แล้วลองใหม่',
        },
        { status: 429 }
      );
    }

    const body = await request.json().catch(() => null);
    if (!body || typeof body.imageBase64 !== 'string' || !body.imageBase64) {
      return Response.json(
        { error: 'INVALID_REQUEST', message: 'ไม่พบข้อมูลรูปภาพสลิป' },
        { status: 400 }
      );
    }

    if (body.imageBase64.length > MAX_BASE64_LENGTH) {
      return Response.json(
        { error: 'PAYLOAD_TOO_LARGE', message: 'ขนาดรูปภาพใหญ่เกินไป กรุณาเลือกรูปที่เล็กลง' },
        { status: 413 }
      );
    }

    const apiKey = userProvidedKey || serverKey;
    if (!apiKey) {
      return Response.json(
        {
          error: 'MISSING_API_KEY',
          message: 'ยังไม่ได้ตั้งค่า GEMINI_API_KEY สำหรับอ่านสลิป',
        },
        { status: 400 }
      );
    }

    const mimeType = body.mimeType || 'image/jpeg';
    const todayIso =
      typeof body.todayIso === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.todayIso)
        ? body.todayIso
        : new Date().toISOString().slice(0, 10);

    const { parsed, model } = await callGeminiWithFallback({
      apiKey,
      imageBase64: body.imageBase64,
      mimeType,
      todayIso,
    });

    const sanitized = {
      type: parsed.type === 'income' ? 'income' : 'expense',
      amount: Number(parsed.amount) > 0 ? Number(parsed.amount) : 0,
      title: typeof parsed.title === 'string' && parsed.title.trim() ? parsed.title.trim() : 'รายการจากสลิป',
      category: ALLOWED_CATEGORIES.includes(parsed.category)
        ? parsed.category
        : parsed.type === 'income'
          ? 'other_income'
          : 'other_expense',
      date:
        typeof parsed.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(parsed.date)
          ? parsed.date
          : todayIso,
      paymentMethod: ['promptpay', 'bank', 'credit', 'cash'].includes(parsed.paymentMethod)
        ? parsed.paymentMethod
        : 'promptpay',
      note: typeof parsed.note === 'string' ? parsed.note.trim() : '',
      model,
    };

    return Response.json({ ok: true, data: sanitized });
  } catch (err) {
    console.error('Error parsing slip with Gemini:', err);
    const status = err.status === 429 ? 429 : err.status === 401 || err.status === 403 ? 401 : 500;
    const message =
      status === 429
        ? 'ใช้งานเกินโควตาฟรีชั่วคราว กรุณารอสักครู่แล้วลองใหม่'
        : status === 401
          ? 'Gemini API Key ไม่ถูกต้องหรือหมดอายุ'
          : 'ไม่สามารถอ่านสลิปได้ กรุณาลองรูปที่ชัดขึ้นหรือกรอกข้อมูลด้วยตนเอง';

    return Response.json(
      { error: 'PARSE_FAILED', message, detail: err.message },
      { status }
    );
  }
}
