<p align="center">
  <img src="./public/og-scove.png" alt="SCOVE — مركز سكوف الرسمي" width="100%" style="border-radius: 20px;" />
</p>

<h1 align="center">⚡ SCOVE — مركز سكوف الرسمي</h1>

<p align="center">
  <strong>المركز الرسمي للستريمر السعودي SCOVE (عبدالرحمن) — بث مباشر على كيك ومن إدارة لفل ون.</strong>
</p>

<p align="center">
  <a href="https://kick.com/scove1">🎮 Kick</a> •
  <a href="https://x.com/SCOVE_">🐦 X</a> •
  <a href="https://discord.gg/scov">🎧 Discord</a> •
  <a href="https://www.whatsapp.com/channel/0029VbEYy2F1SWsu56zjJq1U">💬 WhatsApp</a> •
  <a href="https://www.twitch.tv/SCOVE1">🟣 Twitch</a> •
  <a href="https://tip.dokan.sa/scove1">❤️ دعم</a>
</p>

---

## ✨ المميزات

- **البث المباشر**: مشغّل Kick داخل الموقع مع حالة البث المباشر.
- **أرقام مباشرة**: عدّادات Kick وX وTwitch والواتساب عبر `/api/social` على Vercel Edge.
- **ساحة التواصل**: كل المنصات في مكان واحد.
- **المجتمع**: تغذية X وسيرفر الديسكورد.
- **طاقم الإشراف**: بطاقات فريق المودز.
- **أبطال الدعم وأساطير الشات**: لوحات المتصدرين.
- **الأرشيف**: اللقطات والبثوث السابقة.
- **عربي/إنجليزي** مع دعم كامل لاتجاه RTL.

## 🚀 النشر على Vercel

1. ارفع المستودع إلى GitHub ثم استورده في Vercel (Framework: **Vite**).
2. إعدادات البناء تعمل تلقائياً من `vercel.json`:
   - Build Command: `npm run build`
   - Output Directory: `dist`
   - Install Command: `npm ci`
3. متغيرات البيئة (اختيارية):
   - `GROQ_API_KEY_1` / `GROQ_API_KEY_2` / `GROQ_API_KEY_3` لمساعد الذكاء الاصطناعي (`/api/groq`).
   - `VITE_SITE_URL` لتثبيت دومين روابط المعاينة وsitemap (يُستبدل تلقائياً بدومين Vercel وقت البناء).

> ملاحظة: روابط معاينة المشاركة (`og:image` و`twitter:image` و`sitemap.xml`) مكتوبة في المصدر على `https://scove.vercel.app`، ويستبدلها البناء تلقائياً بدومين النشر الفعلي (`VERCEL_PROJECT_PRODUCTION_URL` / `VERCEL_URL`).

## 🖼️ صورة المشاركة (Discord / X / واتساب)

- `public/og-scove.png` — بطاقة 1200×630 تُستخدم في `og:image` و`twitter:image`.
- لإعادة توليدها بعد أي تعديل:
  ```bash
  chrome --headless=new --hide-scrollbars --window-size=1200,630 \
    --screenshot=public/og-scove.png tools/og-card.html
  ```
- الأيقونات: `public/icon-512.png` و`public/icon-192.png` و`public/apple-touch-icon.png` (من `tools/icon.html`).

## 🔐 الأمان

- رؤوس أمان في `vercel.json`: CSP، HSTS، X-Frame-Options، X-Content-Type-Options، Referrer-Policy، Permissions-Policy، COOP.
- `api/kick.ts` بروكسي مقيّد بقائمة نطاقات مسموحة (يمنع SSRF).
- `api/groq.ts` يقبل الطلبات من دومين الموقع فقط، والمفاتيح تبقى في متغيرات بيئة السيرفر.
- `/api/vod` يتحقق من صيغة UUID قبل أي طلب خارجي.
- لا توجد مفاتيح أو كلمات مرور داخل الكود.

## 🛠️ التطوير المحلي

```bash
npm ci
npm run dev      # http://localhost:3000
npm run build    # بناء الإنتاج إلى dist/
npm run preview  # معاينة بناء الإنتاج
```

## 📁 الهيكل

```
├─ api/               # Vercel Edge Functions (kick, social, x, vod, groq)
├─ components/        # واجهات React
├─ public/            # الصور والأيقونات وrobots.txt وsitemap.xml
├─ services/          # خدمة شات كيك (Pusher)
├─ tools/             # مصادر توليد بطاقة المشاركة والأيقونات
├─ utils/             # عملاء API
├─ App.tsx            # الصفحة الرئيسية
├─ index.html         # وسوم SEO وOpen Graph وTwitter وSchema
└─ vercel.json        # إعدادات النشر والرؤوس الأمنية
```
