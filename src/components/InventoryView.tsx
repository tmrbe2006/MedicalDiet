import React, { useEffect, useState, useCallback } from 'react';
import { Package, Plus, Minus, Trash2, AlertTriangle } from 'lucide-react';
import type { Lang } from '../../shared/i18n.ts';
import { apiFetch } from '../api.ts';

interface InventoryRow {
  id: string;
  sku: string;
  item_name: string;
  category: string;
  quantity: number;
  reorder_level: number;
  unit_cost: number;
  sale_price: number;
  currency: string;
  expiry_date: string | null;
  notes: string;
}

const CATS = [
  { id: 'supplement', ar: 'مكمل غذائي / فيتامين', en: 'Supplement' },
  { id: 'protein', ar: 'بروتين / مخفوق', en: 'Protein / Shake' },
  { id: 'snack', ar: 'سناك صحي', en: 'Healthy Snack' },
  { id: 'device', ar: 'أداة قياس / جهاز', en: 'Device / Tool' },
  { id: 'other', ar: 'أخرى', en: 'Other' },
];

export const InventoryView: React.FC<{ lang: Lang }> = ({ lang }) => {
  const isAr = lang === 'ar';
  const [items, setItems] = useState<InventoryRow[]>([]);

  const [itemName, setItemName] = useState('');
  const [sku, setSku] = useState('');
  const [category, setCategory] = useState('supplement');
  const [quantity, setQuantity] = useState('10');
  const [reorderLevel, setReorderLevel] = useState('5');
  const [unitCost, setUnitCost] = useState('0');
  const [salePrice, setSalePrice] = useState('0');
  const [currency, setCurrency] = useState('EGP');
  const [expiryDate, setExpiryDate] = useState('');

  const loadItems = useCallback(async () => {
    try {
      const list = await apiFetch<InventoryRow[]>('/api/inventory');
      setItems(Array.isArray(list) ? list : []);
    } catch {
      setItems([]);
    }
  }, []);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemName.trim()) return;
    await apiFetch('/api/inventory', {
      method: 'POST',
      body: JSON.stringify({
        sku: sku.trim(),
        itemName: itemName.trim(),
        category,
        quantity: Math.max(0, Math.round(Number(quantity) || 0)),
        reorderLevel: Math.max(0, Math.round(Number(reorderLevel) || 5)),
        unitCost: Math.max(0, Number(unitCost) || 0),
        salePrice: Math.max(0, Number(salePrice) || 0),
        currency,
        expiryDate: expiryDate || null,
      }),
    });
    setItemName('');
    setSku('');
    setExpiryDate('');
    loadItems();
  };

  const adjustQty = async (id: string, delta: number) => {
    await apiFetch(`/api/inventory/${id}/adjust`, {
      method: 'PUT',
      body: JSON.stringify({ delta }),
    });
    loadItems();
  };

  const handleDelete = async (id: string) => {
    await apiFetch(`/api/inventory/${id}`, { method: 'DELETE' });
    loadItems();
  };

  const daysUntil = (iso: string | null) => {
    if (!iso) return null;
    const ms = Date.parse(iso);
    if (!Number.isFinite(ms)) return null;
    return Math.ceil((ms - Date.now()) / 86400000);
  };

  const lowStockCount = items.filter((i) => i.quantity <= i.reorder_level).length;
  const nearExpiryCount = items.filter((i) => {
    const d = daysUntil(i.expiry_date);
    return d != null && d <= 60;
  }).length;

  return (
    <div className="space-y-4">
      {/* Alert summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="skin-bg-surface border skin-border rounded-lg p-3.5">
          <div className="text-[11px] skin-text-subtle">{isAr ? 'إجمالي الأصناف' : 'Total SKUs'}</div>
          <div className="text-xl font-bold font-mono-num skin-text mt-1">{items.length}</div>
        </div>
        <div className={`skin-bg-surface border rounded-lg p-3.5 ${lowStockCount > 0 ? 'border-amber-500/70 bg-amber-500/5' : 'skin-border'}`}>
          <div className="text-[11px] skin-text-subtle flex items-center justify-between">
            <span>{isAr ? 'أصناف منخفضة المخزون' : 'Low-Stock Items'}</span>
            {lowStockCount > 0 && <AlertTriangle className="w-4 h-4 text-amber-600" />}
          </div>
          <div className="text-xl font-bold font-mono-num skin-text mt-1">{lowStockCount}</div>
        </div>
        <div className={`skin-bg-surface border rounded-lg p-3.5 ${nearExpiryCount > 0 ? 'border-rose-500/70 bg-rose-500/5' : 'skin-border'}`}>
          <div className="text-[11px] skin-text-subtle flex items-center justify-between">
            <span>{isAr ? 'تنتهي خلال ≤60 يوماً' : 'Expiring ≤60 Days'}</span>
            {nearExpiryCount > 0 && <AlertTriangle className="w-4 h-4 text-rose-600" />}
          </div>
          <div className="text-xl font-bold font-mono-num skin-text mt-1">{nearExpiryCount}</div>
        </div>
      </div>

      {/* Add form */}
      <form onSubmit={handleAdd} className="no-print skin-bg-surface border skin-border rounded-lg p-4 space-y-3 text-xs">
        <h3 className="text-sm font-bold skin-text flex items-center gap-1.5">
          <Package className="w-4 h-4 skin-accent-text" />
          <span>{isAr ? 'إضافة منتج / مكمل للمخزون' : 'Add Product to Inventory'}</span>
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          <input required value={itemName} onChange={(e) => setItemName(e.target.value)} placeholder={isAr ? 'اسم المكمل / المنتج*' : 'Item name*'} className="px-2.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text" />
          <input value={sku} onChange={(e) => setSku(e.target.value)} placeholder={isAr ? 'الكود (اختياري)' : 'SKU'} className="px-2.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text" />
          <select value={category} onChange={(e) => setCategory(e.target.value)} className="px-2.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text">
            {CATS.map((c) => <option key={c.id} value={c.id}>{isAr ? c.ar : c.en}</option>)}
          </select>
          <input type="date" value={expiryDate} onChange={(e) => setExpiryDate(e.target.value)} title={isAr ? 'تاريخ الصلاحية' : 'Expiry date'} className="px-2.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text font-mono-num" />
          <input type="number" min={0} value={quantity} onChange={(e) => setQuantity(e.target.value)} placeholder={isAr ? 'الكمية' : 'Qty'} className="px-2.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text font-mono-num" />
          <input type="number" min={0} value={reorderLevel} onChange={(e) => setReorderLevel(e.target.value)} placeholder={isAr ? 'حد التنبيه' : 'Reorder level'} className="px-2.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text font-mono-num" />
          <input type="number" step="0.01" min={0} value={unitCost} onChange={(e) => setUnitCost(e.target.value)} placeholder={isAr ? 'التكلفة' : 'Unit cost'} className="px-2.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text font-mono-num" />
          <div className="flex gap-2">
            <input type="number" step="0.01" min={0} value={salePrice} onChange={(e) => setSalePrice(e.target.value)} placeholder={isAr ? 'سعر البيع' : 'Sale price'} className="flex-1 px-2.5 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text font-mono-num" />
            <select value={currency} onChange={(e) => setCurrency(e.target.value)} className="w-20 px-2 py-1.5 rounded border skin-border skin-bg-surface-alt skin-text">
              <option value="EGP">EGP</option>
              <option value="SAR">SAR</option>
              <option value="AED">AED</option>
              <option value="USD">USD</option>
            </select>
          </div>
        </div>
        <button type="submit" className="flex items-center gap-1.5 px-4 py-1.5 rounded-md skin-accent-bg font-semibold cursor-pointer">
          <Plus className="w-4 h-4" />
          <span>{isAr ? 'إضافة للمخزون' : 'Add to Stock'}</span>
        </button>
      </form>

      {/* Stock table */}
      <div className="skin-bg-surface border skin-border rounded-lg p-4 overflow-x-auto">
        {items.length === 0 ? (
          <div className="py-8 text-center text-xs skin-text-subtle">{isAr ? 'لا توجد منتجات بالمخزون حتى الآن.' : 'Inventory is empty.'}</div>
        ) : (
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="border-b skin-border skin-text-subtle">
                <th className="py-2 px-2 text-start">{isAr ? 'المنتج' : 'Item'}</th>
                <th className="py-2 px-2 text-center">{isAr ? 'الكمية' : 'Qty'}</th>
                <th className="py-2 px-2 text-center">{isAr ? 'سعر البيع' : 'Price'}</th>
                <th className="py-2 px-2 text-center">{isAr ? 'الصلاحية' : 'Expiry'}</th>
                <th className="py-2 px-2 text-center no-print">{isAr ? 'تعديل / حذف' : 'Actions'}</th>
              </tr>
            </thead>
            <tbody className="divide-y skin-border">
              {items.map((i) => {
                const isLow = i.quantity <= i.reorder_level;
                const dLeft = daysUntil(i.expiry_date);
                const isExp = dLeft != null && dLeft <= 60;
                return (
                  <tr key={i.id}>
                    <td className="py-2 px-2">
                      <div className="font-semibold skin-text">{i.item_name}</div>
                      {i.sku && <div className="text-[10px] skin-text-subtle font-mono-num">{i.sku}</div>}
                    </td>
                    <td className={`py-2 px-2 text-center font-mono-num font-bold ${isLow ? 'text-amber-600' : 'skin-text'}`}>
                      {i.quantity} {isLow && '⚠'}
                    </td>
                    <td className="py-2 px-2 text-center font-mono-num skin-text">
                      {i.sale_price} {i.currency}
                    </td>
                    <td className={`py-2 px-2 text-center font-mono-num ${isExp ? 'text-rose-600 font-bold' : 'skin-text-muted'}`}>
                      {i.expiry_date || '—'}
                    </td>
                    <td className="py-2 px-2 text-center no-print">
                      <div className="inline-flex items-center gap-1.5">
                        <button type="button" onClick={() => adjustQty(i.id, -1)} className="p-1 rounded border skin-border skin-text cursor-pointer" title="-1"><Minus className="w-3 h-3" /></button>
                        <button type="button" onClick={() => adjustQty(i.id, 1)} className="p-1 rounded border skin-border skin-text cursor-pointer" title="+1"><Plus className="w-3 h-3" /></button>
                        <button type="button" onClick={() => handleDelete(i.id)} className="p-1 text-rose-500 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};
