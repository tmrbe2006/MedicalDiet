import React, { useState } from 'react';
import { ArrowLeftRight, ShieldAlert, ShieldCheck, AlertTriangle } from 'lucide-react';
import type { Lang } from '../../shared/i18n.ts';
import {
  LAB_CONVERTERS,
  convertLabValue,
  convertHba1c,
  SUPPLEMENT_UL_TABLE,
  checkSupplementUl,
} from '../../shared/labConverters.ts';

export const LabToolsView: React.FC<{ lang: Lang }> = ({ lang }) => {
  const isAr = lang === 'ar';
  const [selectedId, setSelectedId] = useState(LAB_CONVERTERS[0].id);
  const [convValue, setConvValue] = useState('126');
  const [siValue, setSiValue] = useState(String(convertLabValue(LAB_CONVERTERS[0].id, 126, 'toSi')));

  const [hba1cPct, setHba1cPct] = useState('6.5');
  const [hba1cMmol, setHba1cMmol] = useState(String(convertHba1c(6.5, 'pctToMmol')));

  const [doses, setDoses] = useState<Record<string, string>>({
    vit_d: '2000',
    zinc: '30',
    magnesium: '300',
    iron: '30',
  });

  const activeDef = LAB_CONVERTERS.find((c) => c.id === selectedId) || LAB_CONVERTERS[0];

  const handleSelectConverter = (id: string) => {
    setSelectedId(id);
    const num = Number(convValue) || 100;
    setSiValue(String(convertLabValue(id, num, 'toSi')));
  };

  const handleConvChange = (val: string) => {
    setConvValue(val);
    const n = Number(val);
    if (Number.isFinite(n)) {
      setSiValue(String(convertLabValue(selectedId, n, 'toSi')));
    }
  };

  const handleSiChange = (val: string) => {
    setSiValue(val);
    const n = Number(val);
    if (Number.isFinite(n)) {
      setConvValue(String(convertLabValue(selectedId, n, 'toConv')));
    }
  };

  const handlePctChange = (val: string) => {
    setHba1cPct(val);
    const n = Number(val);
    if (Number.isFinite(n)) {
      setHba1cMmol(String(convertHba1c(n, 'pctToMmol')));
    }
  };

  const handleMmolChange = (val: string) => {
    setHba1cMmol(val);
    const n = Number(val);
    if (Number.isFinite(n)) {
      setHba1cPct(String(convertHba1c(n, 'mmolToPct')));
    }
  };

  return (
    <div className="space-y-5">
      {/* Lab Unit Converter */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 skin-bg-surface border skin-border rounded-lg p-4 space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold skin-text">
            <ArrowLeftRight className="w-4 h-4 skin-accent-text" />
            <span>{isAr ? 'محوّل وحدات التحاليل الفوري (تقليدي ↔ دولي SI)' : 'Bidirectional Lab Unit Converter (Conv ↔ SI)'}</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
            {LAB_CONVERTERS.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => handleSelectConverter(c.id)}
                className={`px-2.5 py-2 rounded text-[11px] font-medium border text-start cursor-pointer transition ${
                  c.id === selectedId
                    ? 'skin-accent-bg border-transparent'
                    : 'skin-border skin-text hover:skin-bg-surface-alt'
                }`}
              >
                {isAr ? c.labelAr : c.labelEn}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-lg skin-bg-surface-alt border skin-border">
            <div>
              <label className="text-[11px] skin-text-subtle">
                {isAr ? 'الوحدة التقليدية' : 'Conventional Unit'} ({activeDef.conventionalUnit})
              </label>
              <input
                type="number"
                value={convValue}
                onChange={(e) => handleConvChange(e.target.value)}
                className="w-full mt-1 px-3 py-2 rounded border skin-border skin-bg-surface skin-text text-lg font-bold font-mono-num"
              />
            </div>
            <div>
              <label className="text-[11px] skin-text-subtle">
                {isAr ? 'الوحدة الدولية (SI)' : 'SI Unit'} ({activeDef.siUnit})
              </label>
              <input
                type="number"
                value={siValue}
                onChange={(e) => handleSiChange(e.target.value)}
                className="w-full mt-1 px-3 py-2 rounded border skin-border skin-bg-surface skin-text text-lg font-bold font-mono-num"
              />
            </div>
            <div className="sm:col-span-2 text-xs skin-text-muted">
              {isAr ? activeDef.noteAr : activeDef.noteEn}
            </div>
          </div>
        </div>

        {/* HbA1c IFCC converter */}
        <div className="lg:col-span-5 skin-bg-surface border skin-border rounded-lg p-4 space-y-4">
          <div className="text-sm font-bold skin-text">
            {isAr ? 'محوّل السكر التراكمي HbA1c (NGSP ↔ IFCC)' : 'HbA1c Converter (NGSP % ↔ IFCC mmol/mol)'}
          </div>
          <div className="space-y-3 p-3 rounded-lg skin-bg-surface-alt border skin-border">
            <div>
              <label className="text-[11px] skin-text-subtle">NGSP (%)</label>
              <input
                type="number"
                step="0.1"
                value={hba1cPct}
                onChange={(e) => handlePctChange(e.target.value)}
                className="w-full mt-1 px-3 py-2 rounded border skin-border skin-bg-surface skin-text text-lg font-bold font-mono-num"
              />
            </div>
            <div>
              <label className="text-[11px] skin-text-subtle">IFCC (mmol/mol)</label>
              <input
                type="number"
                step="1"
                value={hba1cMmol}
                onChange={(e) => handleMmolChange(e.target.value)}
                className="w-full mt-1 px-3 py-2 rounded border skin-border skin-bg-surface skin-text text-lg font-bold font-mono-num"
              />
            </div>
            <div className="text-[11px] skin-text-muted leading-relaxed">
              {isAr
                ? 'طبيعي <5.7% (<39 mmol/mol) · ما قبل السكري 5.7–6.4% (39–46) · سكري ≥6.5% (≥48 mmol/mol).'
                : 'Normal <5.7% (<39 mmol/mol) · Prediabetes 5.7–6.4% (39–46) · Diabetes ≥6.5% (≥48).'}
            </div>
          </div>
        </div>
      </div>

      {/* Supplement Tolerable Upper Intake Level (UL) Checker */}
      <div className="skin-bg-surface border skin-border rounded-lg p-4 space-y-3">
        <div>
          <h3 className="text-sm font-bold skin-text">
            {isAr
              ? 'فاحص الحد الأقصى الآمن للمكملات اليومية (NASEM DRI UL)'
              : 'Daily Supplement Tolerable Upper Intake Level (UL) Checker'}
          </h3>
          <p className="text-xs skin-text-subtle mt-0.5">
            {isAr
              ? 'أدخل الجرعة اليومية لأي مكمل للتحقق الفوري من عدم تجاوز الحد الأعلى الآمن للبالغين.'
              : 'Enter daily supplement doses to check against adult tolerable upper intake limits.'}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {SUPPLEMENT_UL_TABLE.map((u) => {
            const raw = doses[u.id] ?? '';
            const num = Number(raw);
            const hasVal = raw.trim() !== '' && Number.isFinite(num) && num > 0;
            const res = hasVal ? checkSupplementUl(u.id, num) : null;
            const toneClass =
              res?.status === 'exceeds'
                ? 'border-rose-400 bg-rose-500/10'
                : res?.status === 'caution'
                  ? 'border-amber-400 bg-amber-500/10'
                  : 'skin-border';

            return (
              <div key={u.id} className={`rounded-lg border p-3 space-y-2 ${toneClass}`}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold skin-text">{isAr ? u.nameAr : u.nameEn}</div>
                    <div className="text-[11px] skin-text-subtle font-mono-num">
                      UL: {u.ulAdult} {u.unit}
                    </div>
                  </div>
                  {res?.status === 'exceeds' && <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0" />}
                  {res?.status === 'caution' && <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />}
                  {res?.status === 'safe' && <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />}
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={0}
                    value={raw}
                    onChange={(e) => setDoses((prev) => ({ ...prev, [u.id]: e.target.value }))}
                    placeholder={isAr ? 'الجرعة اليومية' : 'Daily dose'}
                    className="flex-1 px-2.5 py-1.5 text-xs rounded border skin-border skin-bg-surface skin-text font-mono-num"
                  />
                  <span className="text-[11px] skin-text-subtle shrink-0">{u.unit}</span>
                </div>
                {res ? (
                  <div className={`text-[11px] font-medium ${
                    res.status === 'exceeds'
                      ? 'text-rose-700 dark:text-rose-400'
                      : res.status === 'caution'
                        ? 'text-amber-700 dark:text-amber-400'
                        : 'text-emerald-700 dark:text-emerald-400'
                  }`}>
                    {isAr ? res.labelAr : res.labelEn}
                  </div>
                ) : (
                  <div className="text-[10px] skin-text-subtle">{isAr ? u.noteAr : u.noteEn}</div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
