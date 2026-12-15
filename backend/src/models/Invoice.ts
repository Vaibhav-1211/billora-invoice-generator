import mongoose, { Document, Schema } from 'mongoose';

export interface ILineItem {
  itemId: mongoose.Types.ObjectId;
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

export interface IInvoice extends Document {
  invoiceNumber: string;
  invoiceDate: Date;
  dueDate: Date;
  customer: ICustomer;
  lineItems: ILineItem[];
  subtotal: number;
  totalDiscount: number;
  totalGST: number;
  grandTotal: number;
  createdAt: Date;
}

const LineItemSchema = new Schema<ILineItem>({
  itemId: { type: Schema.Types.ObjectId, ref: 'Item' },
  itemName: { type: String },
  variant: { type: String },
  quantity: { type: Number },
  basePrice: { type: Number },
  gstPercent: { type: Number, enum: [5, 12, 18] },
  discountType: { type: String, enum: ['percent', 'absolute'] },
  discountValue: { type: Number, default: 0 },
  rowTotal: { type: Number },
});

const CustomerSchema = new Schema<ICustomer>({
  fullName: { type: String, required: true },
  phone: { type: String, required: true },
  email: { type: String, required: true },
  billingAddress: { type: String, required: true },
});

const InvoiceSchema = new Schema<IInvoice>({
  invoiceNumber: { type: String, unique: true, required: true },
  invoiceDate: { type: Date, default: Date.now },
  dueDate: { type: Date },
  customer: { type: CustomerSchema, required: true },
  lineItems: { type: [LineItemSchema], default: [] },
  subtotal: { type: Number },
  totalDiscount: { type: Number },
  totalGST: { type: Number },
  grandTotal: { type: Number },
  createdAt: { type: Date, default: Date.now },
});

// Pre-save hook: set dueDate to invoiceDate + 15 days
InvoiceSchema.pre('save', function (next) {
  if (!this.dueDate) {
    const due = new Date(this.invoiceDate);
    due.setDate(due.getDate() + 15);
    this.dueDate = due;
  }
  next();
});

const Invoice = mongoose.model<IInvoice>('Invoice', InvoiceSchema);
export default Invoice;
