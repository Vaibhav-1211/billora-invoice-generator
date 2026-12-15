export interface IVariant {
  label: string;
  value: string;
}

export interface IItem {
  _id: string;
  name: string;
  description: string;
  variants: IVariant[];
  basePrice: number;
  createdAt: string;
}

export interface ILineItem {
  itemId: string;
  itemName: string;
  variant: string;
  quantity: number;
  basePrice: number;
  gstPercent: 5 | 12 | 18;
  discountType: 'percent' | 'absolute';
  discountValue: number;
  rowTotal: number;
}

export interface ICustomer {
  fullName: string;
  phone: string;
  email: string;
  billingAddress: string;
}

export interface IInvoice {
  _id: string;
  invoiceNumber: string;
  invoiceDate: string;
  dueDate: string;
  customer: ICustomer;
  lineItems: ILineItem[];
  subtotal: number;
  totalDiscount: number;
  totalGST: number;
  grandTotal: number;
  createdAt: string;
}

export interface IInvoiceSummary {
  _id: string;
  invoiceNumber: string;
  invoiceDate: string;
  grandTotal: number;
  customer: { fullName: string };
}
