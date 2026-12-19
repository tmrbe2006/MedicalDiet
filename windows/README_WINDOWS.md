# Medical Diet Calculator Professional — Windows Guide / دليل تشغيل نسخة ويندوز

## لا يحتاج أي برامج إضافية على جهاز العميل (100% Self-Contained)
النسخة الناتجة (سواء ملف التثبيت `MedicalDietCalculatorPro_Setup_1.0.0.exe` أو ملف الـ Portable `MedicalDietCalculatorPro_Portable_1.0.0.zip`) تحتوي بداخلها على:
- بيئة التشغيل الكاملة **Node.js 22 LTS (x64)** داخل `windows\runtime\node.exe` (مع SQLite مدمج بدون الحاجة لـ Electron أو Python أو VC++ Redistributable).
- الواجهة الجاهزة للإنتاج (`dist\index.html` وكل ملفات CSS/JS والصور).
- خادم REST API المجمّع (`dist\server.mjs`).
- مكتبات التشغيل الفعلية فقط (`node_modules\express` و `node_modules\zod`).
- أدوات الإدارة: `START.bat` و `STOP.bat` و `BACKUP.bat` و `RESTORE.bat`.

**يعمل أوفلاين بالكامل على أي جهاز Windows 10 أو Windows 11 (64-bit) دون اتصال بالإنترنت بعد التثبيت.**

---

## التشغيل السريع (Quick Start)
- **التشغيل (Start):** شغّل `windows\START.bat` (أو اختصار سطح المكتب في نسخة التثبيت). سيفتح البرنامج تلقائياً في نافذة مستقلة (Edge App Mode بدون Electron) أو المتصفح الافتراضي على `http://localhost:3000`.
- **أول تشغيل:** ستظهر لك شاشة إعداد المالك لإنشاء اسم العيادة وبريدك وكلمة المرور الخاصة بك.
- **الإيقاف (Stop):** شغّل `windows\STOP.bat`.
- **النسخ الاحتياطي (Backup):** شغّل `windows\BACKUP.bat` لإنشاء نسخة SQLite آمنة حتى أثناء عمل البرنامج (`VACUUM INTO`).
- **الاستعادة (Restore):**
  ```bat
  windows\RESTORE.bat "مسار\ملف\النسخة_الاحتياطية.sqlite"
  ```
- **تغيير المنفذ (اختياري):** إذا كان المنفذ `3000` مستخدماً ببرنامج آخر، أنشئ ملفاً باسم `windows\port.txt` واكتب بداخله رقم المنفذ الجديد فقط (مثال: `3050`).

## مكان حفظ بيانات المرضى (Data Persistence)
- **نسخة التثبيت (`.exe`):** `%LOCALAPPDATA%\MedicalDietCalculatorPro\data\mdcp.sqlite` والنسخ الاحتياطية في `%LOCALAPPDATA%\MedicalDietCalculatorPro\backups\`.
  - التحديث إلى إصدار أحدث أو حذف البرنامج **لا يحذف** قاعدة بيانات المرضى.
- **النسخة المحمولة (Portable ZIP):** داخل مجلد `data\` و `backups\` بجانب البرنامج مباشرة.

---

## التجميع من الكود المصدري بنقرة واحدة (Build from Source)
على جهاز Windows متصل بالإنترنت (للتجميع فقط — لا يحتاجه جهاز العميل):
1. ثبّت **Node.js 22 LTS** من `https://nodejs.org/` و **Inno Setup 6** من `https://jrsoftware.org/isdl.php`.
2. شغّل `windows\BUILD_EXE.bat`.
3. ستجد الملفات الجاهزة للتوزيع في `windows\dist_installer\`:
   - `MedicalDietCalculatorPro_Portable_1.0.0.zip`
   - `MedicalDietCalculatorPro_Setup_1.0.0.exe`

---

## English Summary
- **Target PC Requirements:** Any clean Windows 10/11 (64-bit) PC. No Node.js, npm, Electron, Python, or internet needed.
- **Installed Data Path:** `%LOCALAPPDATA%\MedicalDietCalculatorPro\data\mdcp.sqlite` (preserved across upgrades and uninstalls).
- **Portable Data Path:** `.\data\mdcp.sqlite` inside the extracted folder.
- **Troubleshooting:** Startup logs are saved to `data\server.log` (or `%LOCALAPPDATA%\MedicalDietCalculatorPro\data\server.log`).
