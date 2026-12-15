const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_FORMAT_REGEX = /^[+\d][\d\s()-]{6,19}$/;

export const roundMoney = (value: number): number =>
  Math.round((value + Number.EPSILON) * 100) / 100;

export const isValidEmail = (email: string): boolean => EMAIL_REGEX.test(email.trim());

export const isValidPhone = (phone: string): boolean => {
  const trimmed = phone.trim();
  if (!PHONE_FORMAT_REGEX.test(trimmed)) return false;
  const digits = trimmed.replace(/\D/g, '');
  return digits.length >= 7 && digits.length <= 15;
};

export interface LineCalcInput {
  basePrice?: number;
  quantity?: number;
  gstPercent?: number;
  discountType?: 'percent' | 'absolute';
  discountValue?: number;
}

export function calculateLineItemTotals(item: LineCalcInput) {
  const basePrice = Number(item.basePrice ?? 0);
  const quantity = Number(item.quantity ?? 0);
  const gstPercent = Number(item.gstPercent ?? 5);
  const discountValue = Number(item.discountValue ?? 0);

  const baseAmount = roundMoney(basePrice * quantity);
  const discountAmount =
    item.discountType === 'percent'
      ? roundMoney((baseAmount * discountValue) / 100)
      : roundMoney(discountValue);
  const taxableAmount = roundMoney(baseAmount - discountAmount);
  const gstAmount = roundMoney((taxableAmount * gstPercent) / 100);
  const rowTotal = roundMoney(taxableAmount + gstAmount);

  return { baseAmount, discountAmount, gstAmount, rowTotal };
}

export function calculateInvoiceTotals(items: LineCalcInput[]) {
  let subtotal = 0;
  let totalDiscount = 0;
  let totalGST = 0;

  for (const item of items) {
    const { baseAmount, discountAmount, gstAmount } = calculateLineItemTotals(item);
    subtotal = roundMoney(subtotal + baseAmount);
    totalDiscount = roundMoney(totalDiscount + discountAmount);
    totalGST = roundMoney(totalGST + gstAmount);
  }

  const grandTotal = roundMoney(subtotal - totalDiscount + totalGST);
  return { subtotal, totalDiscount, totalGST, grandTotal };
}
