/**
 * Phase 2: Quick Bilingual WhatsApp Reminder & Follow-Up Templates
 */

export interface WhatsAppTemplate {
  id: string;
  labelAr: string;
  labelEn: string;
  bodyAr: string;
  bodyEn: string;
}

export const WHATSAPP_TEMPLATES: WhatsAppTemplate[] = [
  {
    id: 'appt_confirm',
    labelAr: 'تأكيد موعد الزيارة',
    labelEn: 'Appointment Confirmation',
    bodyAr:
      'مرحباً {name} 🌿\nنؤكد موعد متابعتك في {clinic} بتاريخ {date} الساعة {time}.\nنرجو الالتزام بالصيام قبل القياس بـ 2–3 ساعات وشرب ماء كافٍ.\nفي انتظارك بكل سرور!',
    bodyEn:
      'Hello {name} 🌿\nThis confirms your nutrition appointment at {clinic} on {date} at {time}.\nPlease avoid heavy meals 2–3 hours prior and stay hydrated.\nSee you soon!',
  },
  {
    id: 'weekly_checkin',
    labelAr: 'تذكير المتابعة الأسبوعية',
    labelEn: 'Weekly Check-In',
    bodyAr:
      'أهلاً {name} 👋\nكيف كانت تجربتك مع الخطة الغذائية هذا الأسبوع؟\nمن فضلك أرسل لنا: 1) وزنك الصباحي اليوم، 2) أكثر وجبة أعجبتك أو واجهت فيها صعوبة، 3) معدل شرب الماء.\nفريق {clinic} جاهز لمساعدتك 💚',
    bodyEn:
      'Hi {name} 👋\nHow did your meal plan go this week?\nPlease share: 1) Morning weight today, 2) Any meal challenges, 3) Daily water intake.\n— {clinic}',
  },
  {
    id: 'package_renewal',
    labelAr: 'تذكير تجديد الباقة',
    labelEn: 'Package Renewal Reminder',
    bodyAr:
      'مرحباً {name} 🌟\nنود تذكيرك بأن باقة المتابعة الخاصة بك في {clinic} قد قاربت على الانتهاء (متبقي {remaining} جلسة).\nيسعدنا تجديد الباقة لمواصلة التقدم دون انقطاع. تواصل معنا لاختيار الموعد الأنسب لك!',
    bodyEn:
      'Hello {name} 🌟\nFriendly reminder that your follow-up package at {clinic} has {remaining} session(s) remaining.\nReply to renew and keep your momentum going!',
  },
  {
    id: 'lab_reminder',
    labelAr: 'تذكير إعادة التحاليل',
    labelEn: 'Lab Re-check Reminder',
    bodyAr:
      'أهلاً {name} 🧪\nحان وقت إعادة التحاليل الدورية لتقييم تطورك الصحي وضبط خطتك الغذائية بدقة.\nبعد صدور النتائج أرسلها لنا هنا أو أحضرها معك للزيارة القادمة في {clinic}.',
    bodyEn:
      'Hi {name} 🧪\nIt is time to re-check your routine labs so we can track your progress and refine your nutrition plan.\nPlease share the results here or bring them to your next visit at {clinic}.',
  },
  {
    id: 'goal_congrats',
    labelAr: 'تهنئة بالوصول للهدف',
    labelEn: 'Milestone Congratulations',
    bodyAr:
      'ألف مبروك {name} 🎉\nفخورون جداً بالتزامك وإنجازك الرائع في {clinic}!\nالاستمرار هو سر النجاح — مستعدون دائماً لدعمك في المرحلة التالية من التثبيت والحفاظ على النتيجة 💪',
    bodyEn:
      'Congratulations {name} 🎉\nWe are so proud of your dedication and progress at {clinic}!\nReady to support you in the next maintenance phase 💪',
  },
  {
    id: 'inactive_recall',
    labelAr: 'استعادة مريض منقطع',
    labelEn: 'Inactive Patient Recall',
    bodyAr:
      'مرحباً {name} 🌿\nاشتقنا لك في {clinic}! مرّ وقت منذ آخر زيارة متابعة لنا.\nنود الاطمئنان على صحتك واستعدادنا لمساعدتك للعودة بخطة مرنة تناسب جدولك الحالي. هل تحب نحجز لك موعداً هذا الأسبوع؟',
    bodyEn:
      'Hello {name} 🌿\nWe noticed it has been a while since your last visit at {clinic}. Just checking in to see how you are doing! Would you like to book a fresh check-in this week?',
  },
];

export function renderWhatsAppMessage(
  templateText: string,
  vars: {
    name?: string;
    clinic?: string;
    date?: string;
    time?: string;
    remaining?: string | number;
  },
): string {
  return templateText
    .replaceAll('{name}', vars.name || '—')
    .replaceAll('{clinic}', vars.clinic || 'Medical Diet Clinic')
    .replaceAll('{date}', vars.date || new Date().toISOString().slice(0, 10))
    .replaceAll('{time}', vars.time || '10:00')
    .replaceAll('{remaining}', String(vars.remaining ?? 1));
}

export function buildWhatsAppUrl(phoneRaw: string, message: string): string {
  const digits = (phoneRaw || '').replace(/[^\d]/g, '');
  const text = encodeURIComponent(message);
  return digits ? `https://wa.me/${digits}?text=${text}` : `https://wa.me/?text=${text}`;
}
