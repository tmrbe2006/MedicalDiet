# Medical Diet Calculator Professional — Documentation & Scientific Reference

## 1. Architecture Summary
- **Shared Pure Scientific Core** (`shared/`): Framework-agnostic ES6+/TypeScript calculation engine, 18-category USDA/Egyptian/Gulf food composition database, ADA/AND food exchange system, 25 evidence-based MNT clinical protocols, drug-nutrient interaction reference table, and deterministic rule-based meal plan assistant.
- **Local Windows Edition** (`server.ts`, `server/db.ts`, `windows/`): Node.js 22+ Express REST API backed by genuine **SQLite** (WAL mode, foreign keys, 25 tables, migrations). Zero Electron, zero Python, zero PHP. Launched via `windows/START.bat` using Edge App mode (WebView2) or default browser.
- **Cloudflare Multi-Tenant Edition** (`cloudflare/`): Cloudflare Workers + D1 + R2 + Secrets + Cron Triggers + Workers Assets sharing the exact same `shared/` calculation core.

## 2. Scientific Equations Reference
| Module | Equation / Method | Citation |
|---|---|---|
| BMI (Adults) | `Weight (kg) / [Height (m)]²` | WHO Expert Consultation (2000/2023) |
| Pediatric BMI-for-age | LMS Z-Score & Percentile (ages 5–19) | WHO Growth Reference (2007) |
| IBW (Devine) | M: `50 + 2.3(in−60)` · F: `45.5 + 2.3(in−60)` | Devine BJ, *Drug Intell Clin Pharm* (1974) |
| IBW (Robinson) | M: `52 + 1.9(in−60)` · F: `49 + 1.7(in−60)` | Robinson JD et al., *Am J Hosp Pharm* (1983) |
| ABW | `IBW + 0.4 × (Actual − IBW)` | Krenitsky J (2005) / AND |
| WHR | `Waist / Hip` (risk ≥0.90 M / ≥0.85 F) | WHO Report (2008) |
| WHtR | `Waist / Height` (healthy 0.40–0.49) | Ashwell & Gibson (2016) / NICE NG246 |
| BSA | Mosteller `√[(H×W)/3600]` & Du Bois | Mosteller (1987); Du Bois (1916) |
| Body Fat % | US Navy Log Circumference Method | Hodgdon & Beckett (1984) |
| REE/BMR | Mifflin-St Jeor, Harris-Benedict (1919 & 1984), WHO/FAO/UNU (1985), Schofield (1985), Owen (1987), Katch-McArdle (1996), Cunningham (1980) | Peer-reviewed original publications |
| Unit Conversions | `1 kg = 2.2046226218 lb`, `1 in = 2.54 cm`, `1 kcal = 4.184 kJ` | NIST / BIPM SI Exact Standards |

## 3. Food Database Sources
- **USDA FoodData Central** (SR Legacy & Foundation Foods, release 2024-10) — exact FDC IDs stored per food record.
- **Egyptian National Nutrition Institute (NNI)** published composition references for traditional Egyptian dishes (Baladi bread, Foul Medames, Koshary, Molokhia, Belila).
- **FAO / Gulf Food Composition References (KSU)** for traditional Gulf dishes (Kabsa, Harees, Fish Machboos, Jareesh, Qursan, Labneh).
- **Food Exchange System**: AND / ADA *Choose Your Foods: Food Lists for Diabetes* (2019/2023 revision).

## 4. Windows Portable & Installer Deployment
1. Build frontend assets: `npm run build`
2. Place official Node.js 22+ Windows x64 `node.exe` inside `windows/runtime/node.exe` for true zero-install Portable distribution.
3. Run `windows/START.bat` to launch offline on `http://localhost:3000`.
4. Use `windows/BACKUP.bat` and `windows/RESTORE.bat` for offline SQLite snapshots.
5. Compile `windows/installer.iss` with **Inno Setup 6** to generate `MedicalDietCalculatorPro_Setup_1.0.0.exe` (preserves patient SQLite data across upgrades).

## 5. Cloudflare Deployment Guide
1. `cd cloudflare`
2. Create D1 database: `npx wrangler d1 create mdcp-cloud-db` and paste the returned `database_id` into `wrangler.jsonc`.
3. Create R2 bucket: `npx wrangler r2 bucket create mdcp-reports-assets`.
4. Set secret: `npx wrangler secret put SESSION_SECRET`.
5. Run migrations: `npx wrangler d1 migrations apply mdcp-cloud-db --remote`.
6. Build UI from repo root: `npm run build`.
7. Deploy: `npx wrangler deploy`.

## 6. دليل الاستخدام السريع (Arabic User Manual)
1. **الإعداد الأولي**: عند التشغيل الأول أنشئ اسم العيادة وحساب المالك بكلمة مرور قوية (8 أحرف على الأقل)، مع خيار إضافة 4 ملفات مرضى نموذجية داخل عيادتك المعزولة.
2. **إدارة المرضى**: أضف المرضى، ابحث بالكود أو الاسم أو الحالة المرضية، أرشف الملفات، أو صدّر البيانات CSV واطبع الملف الطبي كاملاً.
3. **التقييم والحسابات**: اختر المريض من الشريط العلوي لتعبئة القياسات الجسمانية (11 مؤشراً + منحنى نمو WHO للأطفال) ومقارنة معادلات الطاقة الثمانية وتوزيع المغذيات الكبرى والدقيقة.
4. **الخطط الغذائية والمساعد بالقواعد**: اسحب الأطعمة وأفلتها في الوجبات أو استخدم "اقتراح خطة بالقواعد" مع استبعاد الحساسية وتحديد الدولة والميزانية. تُمنع الخطط الآلية للحالات عالية الخطورة (الحمل، الأطفال، أمراض الكلى والكبد المتقدمة، الحالات الحرجة) دون إقرار ومراجعة الأخصائي.
5. **المتابعة والتحاليل والتقارير**: سجّل الزيارات والتحاليل والأدوية (مع تنبيهات التداخلات الدوائية الغذائية)، واطبع أي تقرير من التقارير العشرة المعتمدة على ورق A4 أو صدّره إلى Word.
6. **التحقق العلمي والنسخ الاحتياطي**: افتح قسم **الإدارة والتراخيص والتحقق** لإعادة تشغيل اختبارات المعادلات العلمية مباشرة، وإدارة المستخدمين والصلاحيات والاشتراكات، وتغيير الـ 20 تصميماً (Skins)، وتحميل نسخة احتياطية كاملة.
