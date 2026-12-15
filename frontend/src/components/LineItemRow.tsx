import { useEffect, useState } from 'react';
import type { IItem, ILineItem } from '../types';
import { calculateLineItemTotals } from '../utils/calculations';
import { formatCurrency } from '../utils/format';
import { XIcon } from './Icons';

interface Props {
  items: IItem[];
  index: number;
  lineItem: Partial<ILineItem>;
  onChange: (index: number, item: ILineItem) => void;
  onRemove: (index: number) => void;
}

export default function LineItemRow({ items, index, lineItem, onChange, onRemove }: Props) {
  const [selectedItemId, setSelectedItemId] = useState<string>(lineItem.itemId || '');
  const [selectedVariant, setSelectedVariant] = useState<string>(lineItem.variant || '');
  const [quantity, setQuantity] = useState<number>(lineItem.quantity ?? 1);
  const [basePrice, setBasePrice] = useState<number>(lineItem.basePrice ?? 0);
  const [gstPercent, setGstPercent] = useState<5 | 12 | 18>(lineItem.gstPercent ?? 5);
  const [discountType, setDiscountType] = useState<'percent' | 'absolute'>(
    lineItem.discountType ?? 'percent'
  );
  const [discountValue, setDiscountValue] = useState<number>(lineItem.discountValue ?? 0);
  const [rowTotal, setRowTotal] = useState<number>(lineItem.rowTotal ?? 0);

  const selectedItem = items.find((it) => it._id === selectedItemId);

  useEffect(() => {
    const { rowTotal: computedRowTotal } = calculateLineItemTotals({
      basePrice,
      quantity,
      gstPercent,
      discountType,
      discountValue,
    });
    setRowTotal(computedRowTotal);

    onChange(index, {
      itemId: selectedItemId,
      itemName: selectedItem?.name || '',
      variant: selectedVariant,
      quantity,
      basePrice,
      gstPercent,
      discountType,
      discountValue,
      rowTotal: computedRowTotal,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quantity, basePrice, gstPercent, discountType, discountValue, selectedItemId, selectedVariant]);

  const handleItemChange = (itemId: string) => {
    const item = items.find((it) => it._id === itemId);
    setSelectedItemId(itemId);
    setBasePrice(Math.round((item?.basePrice ?? 0) * 100) / 100);
    setSelectedVariant('');
  };

  const compactInput = 'input-field h-9 px-2.5 py-1.5';

  return (
    <tr className="hover:bg-page/60 transition-colors">
      {/* Item Select */}
      <td className="px-2 py-2.5 max-w-[260px]">
        <select
          className={`${compactInput} w-full max-w-[260px] truncate`}
          title={selectedItem?.name || ''}
          value={selectedItemId}
          onChange={(e) => handleItemChange(e.target.value)}
        >
          <option value="">— Select Item —</option>
          {items.map((it) => (
            <option key={it._id} value={it._id}>
              {it.name}
            </option>
          ))}
        </select>
      </td>

      {/* Variant Select */}
      <td className="px-2 py-2.5">
        <select
          className={`${compactInput} disabled:bg-page disabled:text-secondary`}
          value={selectedVariant}
          onChange={(e) => setSelectedVariant(e.target.value)}
          disabled={!selectedItem || selectedItem.variants.length === 0}
        >
          <option value="">None</option>
          {selectedItem?.variants.map((v, i) => (
            <option key={i} value={v.value}>
              {v.label}: {v.value}
            </option>
          ))}
        </select>
      </td>

      {/* Quantity */}
      <td className="px-2 py-2.5">
        <input
          type="number"
          min={1}
          className={`${compactInput} text-right tabular-nums`}
          value={quantity}
          onChange={(e) => {
            const parsed = parseInt(e.target.value, 10);
            setQuantity(Number.isFinite(parsed) ? parsed : 0);
          }}
        />
      </td>

      {/* GST % */}
      <td className="px-2 py-2.5">
        <select
          className={compactInput}
          value={gstPercent}
          onChange={(e) => setGstPercent(Number(e.target.value) as 5 | 12 | 18)}
        >
          <option value={5}>5%</option>
          <option value={12}>12%</option>
          <option value={18}>18%</option>
        </select>
      </td>

      {/* Discount */}
      <td className="px-2 py-2.5">
        <div className="flex items-center gap-1.5">
          <input
            type="number"
            min={0}
            step={0.01}
            className={`${compactInput} flex-1 text-right tabular-nums`}
            value={discountValue}
            onChange={(e) => {
              const parsed = parseFloat(e.target.value);
              setDiscountValue(Number.isFinite(parsed) ? parsed : 0);
            }}
          />
          <button
            type="button"
            onClick={() =>
              setDiscountType((prev) => (prev === 'percent' ? 'absolute' : 'percent'))
            }
            className="btn-sm-secondary h-9 min-w-[34px]"
            aria-label="Toggle discount type"
          >
            {discountType === 'percent' ? '%' : '₹'}
          </button>
        </div>
      </td>

      {/* Row Total */}
      <td className="px-2 py-2.5 text-right font-semibold text-primary tabular-nums whitespace-nowrap">
        {formatCurrency(rowTotal)}
      </td>

      {/* Remove */}
      <td className="px-2 py-2.5 text-right">
        <button
          type="button"
          onClick={() => onRemove(index)}
          className="btn-sm-danger p-2"
          aria-label="Remove line item"
        >
          <XIcon size={14} />
        </button>
      </td>
    </tr>
  );
}
