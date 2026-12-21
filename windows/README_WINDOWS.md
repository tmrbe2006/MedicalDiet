# Medical Diet Calculator Professional — Windows Guide / دليل تشغيل نسخة ويندوز

## لا يحتاج أي برامج إضافية على جهاز العميل (100% Self-Contained)
النسخة الناتجة (سواء ملف التثبيت `MedicalDietCalculatorPro_Setup_1.0.0.exe` أو ملف الـ Portable `MedicalDietCalculatorPro_Portable_1.0.0.zip`) تحتوي بداخلها على:
- بيئة التشغيل الكاملة **Node.js 22 LTS (x64)** داخل `windows\runtime\node.exe` (مع SQLite مدمج بدون الحاجة لـ Electron أو Python أو VC++ Redistributable).
- الواجهة الجاهزة للإنتاج (`dist\index.html` وكل ملفات CSS/JS والصور).
- خادم REST API المجمّع (`dist\server.mjs`).
- مكتبات التشغيل الفعلية فقط (`node_modules\express` و `node_modules\zod`).
- أيقونة ويندوز حقيقية متعددة الدقة (`windows\app-icon.ico` — مقاسات 16 إلى 256 بكسل).
- أدوات الإدارة: `START.bat` و `STOP.bat` و `BACKUP.bat` و `RESTORE.bat` و `CREATE_SHORTCUT.bat`.

**يعمل أوفلاين بالكامل على أي جهاز Windows 10 أو Windows 11 (64-bit) دون اتصال بالإنترنت بعد التثبيت.**

---

## التشغيل السريع (Quick Start)
- **التشغيل (Start):** شغّل `windows\START.bat` (أو اختصار سطح المكتب بالأيقونة الرسمية للبرنامج). سيفتح البرنامج تلقائياً في نافذة تطبيق مستقلة (Edge أو Chrome App Mode) أو المتصفح الافتراضي على `http://127.0.0.1:3000`.
- **إنشاء/إصلاح أيقونة سطح المكتب:** شغّل `windows\CREATE_SHORTCUT.bat` لإنشاء اختصار على سطح المكتب بأيقونة البرنامج الحقيقية `windows\app-icon.ico` (مفيد خصوصاً في نسخة Portable ZIP أو لتحديث الأيقونة القديمة).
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

## استكشاف الأخطاء (Troubleshooting)
- يتم حفظ سجلات التشغيل والأخطاء تلقائياً في:
  - `data\server.log` و `data\server.err.log` (في النسخة المحمولة Portable)
  - `%LOCALAPPDATA%\MedicalDietCalculatorPro\data\server.log` و `server.err.log` (في نسخة التثبيت Setup EXE)
- إذا كانت أيقونة سطح المكتب قديمة أو عامة، أعد تشغيل `windows\CREATE_SHORTCUT.bat` أو أعد تثبيت ملف الـ Setup الجديد.

---

## English Summary
- **Target PC Requirements:** Any clean Windows 10/11 (64-bit) PC. No Node.js, npm, Electron, Python, or internet needed.
- **Desktop Icon:** Multi-resolution `windows\app-icon.ico` (16–256px) wired into Setup EXE, Start Menu, Uninstall entry, and Desktop shortcuts. Run `windows\CREATE_SHORTCUT.bat` anytime to recreate the Desktop shortcut with the real icon.
- **Installed Data Path:** `%LOCALAPPDATA%\MedicalDietCalculatorPro\data\mdcp.sqlite` (preserved across upgrades and uninstalls).
- **Portable Data Path:** `.\data\mdcp.sqlite` inside the extracted folder.
- **Troubleshooting:** Startup logs are saved to `server.log` and `server.err.log` inside the data folder.
