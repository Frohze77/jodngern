<div align="center">

# 💸 JodNgern (จดเงิน) — Personal Finance & AI Slip Dashboard

**แดชบอร์ดบันทึกรายรับ-รายจ่ายยุคใหม่ พร้อม AI สแกนสลิปโอนเงินอัตโนมัติ และระบบซิงก์ข้อมูลบน Cloud**

[![Live Demo](https://img.shields.io/badge/Live%20Demo-zentflow--dashboard.vercel.app-10B981?style=for-the-badge&logo=vercel&logoColor=white)](https://zentflow-dashboard.vercel.app)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-v4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Neon Postgres](https://img.shields.io/badge/Neon-Postgres-00E599?style=for-the-badge&logo=postgresql&logoColor=black)](https://neon.tech/)

<br />

### 🌐 [คลิกเพื่อเปิดใช้งานเว็บจริง: https://zentflow-dashboard.vercel.app](https://zentflow-dashboard.vercel.app)

</div>

---

## 📱 ลิงก์ใช้งานและวิธีเริ่มต้นใช้งาน

- **เปิดใช้งานออนไลน์ (รองรับทั้งมือถือและคอมพิวเตอร์):** https://zentflow-dashboard.vercel.app
- **วิธีใช้งานเบื้องต้น:**
  1. กดปุ่ม **`สมัครสมาชิก`** หรือ **`เข้าสู่ระบบ`** เพื่อเปิดใช้งาน **Cloud Sync** (ข้อมูลจะซิงก์ตรงกันทั้งมือถือและคอมพิวเตอร์)
  2. กดปุ่ม **`แนบสลิป`** เพื่ออัปโหลดสลิปโอนเงินให้ AI กรอกตัวเลขให้ หรือกด **`+ เพิ่มรายรับ`** / **`- เพิ่มรายจ่าย`** เพื่อบันทึกเอง
  3. ปรับเป้าหมายงบประมาณรายเดือน และสลับโหมดสว่าง/มืดได้จากแถบด้านบน

---

## ✨ ฟีเจอร์หลัก (Key Features)

- **📸 แนบสลิปโอนเงินอัตโนมัติ (AI Slip Scanner)**
  - รองรับสลิปธนาคารไทยทุกธนาคาร (K PLUS, SCB EASY, Krungthai NEXT, กรุงเทพ, กรุงศรี, พร้อมเพย์)
  - ย่อขนาดรูปภาพบนเบราว์เซอร์อัตโนมัติก่อนส่ง และใช้ **Gemini Vision** สกัดยอดเงิน ประเภท (รายรับ/รายจ่าย) ชื่อรายการ หมวดหมู่ วันที่ (แปลง พ.ศ. → ค.ศ.) และช่องทางชำระเงินลงฟอร์มให้ตรวจสอบก่อนบันทึก
- **📊 Bento KPI & กราฟวิเคราะห์แบบ Interactive**
  - การ์ดสรุป **ยอดคงเหลือสุทธิ**, **รายรับทั้งหมด**, **รายจ่ายทั้งหมด**, และ **งบประมาณคงเหลือ** พร้อมเทียบเปอร์เซ็นต์กับเดือนก่อนหน้า
  - **Cash Flow Chart:** กราฟแท่งเปรียบเทียบรายรับ-รายจ่าย สลับดูได้ทั้งแบบ **6 เดือน** และ **ช่วงวันในเดือน** พร้อม Tooltip แสดงยอดสุทธิ
  - **Category Breakdown:** กราฟ Donut แยกสัดส่วนหมวดหมู่รายจ่ายและรายรับ
- **☁️ Cloud Sync + ระบบสมาชิก (Register / Login)**
  - สมัครสมาชิกและเข้าสู่ระบบด้วยอีเมล/รหัสผ่าน เก็บข้อมูลแยกตามบัญชีบน **Neon Serverless Postgres**
  - ซิงก์ข้อมูลข้ามมือถือและคอมพิวเตอร์แบบเรียลไทม์ พร้อมย้ายข้อมูลเดิมจาก `localStorage` ขึ้น Cloud ให้อัตโนมัติเมื่อล็อกอินครั้งแรก
  - ใช้ Session Cookie แบบ `HttpOnly` ที่ลงนามด้วย HMAC-SHA256 และเข้ารหัสรหัสผ่านด้วย `scrypt` + Salt
- **🛡️ ออกแบบเพื่อการใช้งานจริง (Safe UX)**
  - เริ่มต้นที่ `฿0.00` (เลือกโหลดข้อมูลตัวอย่างมาลองดูกราฟได้)
  - ซ่อนปุ่ม **ล้างข้อมูลทั้งหมด** ไว้ในเมนูพับเก็บ **จัดการข้อมูลขั้นสูง** พร้อมหน้าต่างถามยืนยันซ้ำป้องกันการกดพลาด
  - ค้นหา กรองตามประเภท/หมวดหมู่ เรียงลำดับ และรองรับทั้ง **Light / Dark Mode**

---

## 🛠️ เทคโนโลยีที่ใช้ (Tech Stack)

| ส่วนการทำงาน | เทคโนโลยี |
| :--- | :--- |
| **Frontend** | React 19, Vite 6, Tailwind CSS v4, Lucide Icons |
| **Backend / API** | Vercel Functions (Node.js Runtime) |
| **Database** | Neon Serverless Postgres (`@neondatabase/serverless`) |
| **AI / OCR** | Google Gemini API (`gemini-3.8-flash` / fallback) |
| **Hosting** | Vercel Production |

---

## 📁 โครงสร้างโปรเจกต์ (Project Structure)

```text
├── api/
│   ├── _lib/
│   │   ├── auth.js              # Password hashing (scrypt) & signed HttpOnly session cookies
│   │   └── db.js                # Neon Postgres connection & auto-schema initialization
│   ├── auth.js                  # GET/POST /api/auth (session, register, login, logout)
│   ├── parse-slip.js            # POST /api/parse-slip (Gemini Vision slip parser)
│   └── transactions.js          # GET/POST/DELETE /api/transactions (CRUD, import, budget)
├── src/
│   ├── components/
│   │   ├── AuthModal.jsx        # หน้าต่าง Login / Register พร้อมแจ้งเตือนย้ายข้อมูลเดิม
│   │   ├── CashFlowChart.jsx    # กราฟกระแสเงินสดรายเดือนและรายช่วงวัน
│   │   ├── CategoryBreakdown.jsx# กราฟ Donut สัดส่วนหมวดหมู่
│   │   ├── CategoryIcon.jsx     # ตัวจัดการไอคอนหมวดหมู่
│   │   ├── Sidebar.jsx          # เมนูนำทาง สถานะ Cloud และเมนูจัดการข้อมูลขั้นสูง
│   │   ├── SummaryCards.jsx     # การ์ดสรุปยอด KPI 4 ช่อง
│   │   ├── TransactionList.jsx  # ตารางรายการธุรกรรม ค้นหา กรอง แก้ไข และลบ
│   │   └── TransactionModal.jsx # ฟอร์มเพิ่ม/แก้ไขรายการ และอัปโหลดสลิป AI
│   ├── data/
│   │   └── mockData.js          # หมวดหมู่ ช่องทางชำระเงิน ตัวจัดรูปแบบเงิน/วันที่ และข้อมูลตัวอย่าง
│   ├── App.jsx                  # State management, Cloud sync และ Layout หลัก
│   ├── index.css                # Tailwind CSS v4 config และฟอนต์ภาษาไทย
│   └── main.jsx                 # Entry point
├── index.html
├── package.json
└── vite.config.js
```

---

## 🚀 การติดตั้งและรันในเครื่อง (Local Development)

### 1. ติดตั้ง Dependencies
```bash
npm install
```

### 2. ตั้งค่า Environment Variables
สร้างไฟล์ `.env.local` (หรือดึงจากโปรเจกต์ Vercel ด้วย `vercel env pull .env.local`):

```env
# Neon Postgres Connection String
DATABASE_URL="postgresql://..."

# Secret สำหรับลงนาม Session Cookie
AUTH_SECRET="your-random-hex-secret"

# Google AI Studio API Key (สำหรับฟีเจอร์อ่านสลิป)
GEMINI_API_KEY="your-gemini-api-key"
```

### 3. รันโปรเจกต์
```bash
# รัน Frontend (Vite)
npm run dev

# หรือเปิดให้มือถือใน Wi-Fi เดียวกันเข้าทดสอบได้
npm run dev -- --host

# Build สำหรับ Production
npm run build
```

> **หมายเหตุ:** หากต้องการทดสอบ API Routes (`/api/*`) ในเครื่อง ให้ใช้ `vercel dev` เพื่อจำลอง Vercel Functions ควบคู่กับ Vite

---

## ☁️ การ Deploy ขึ้น Vercel

1. เชื่อมต่อ Repository นี้เข้ากับ **Vercel** (Framework Preset: `Vite`)
2. ติดตั้ง **Neon Postgres** ผ่าน **Vercel Storage / Marketplace** (ระบบจะเพิ่ม `DATABASE_URL` ให้อัตโนมัติ)
3. เพิ่ม Environment Variables ใน **Project Settings → Environment Variables**:
   - `GEMINI_API_KEY` — ขอฟรีได้ที่ [Google AI Studio](https://aistudio.google.com/apikey)
   - `AUTH_SECRET` — ข้อความสุ่มสำหรับเข้ารหัส Session Cookie
4. Deploy ขึ้น Production — ตาราง `users` และ `transactions` จะถูกสร้างใน Neon Postgres อัตโนมัติเมื่อมีการเรียกใช้งานครั้งแรก

---

<div align="center">
Made with ❤️ using React, Tailwind CSS, Vercel Functions & Neon Postgres
</div>
