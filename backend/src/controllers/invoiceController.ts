import { Request, Response } from 'express';
import mongoose from 'mongoose';
import Counter from '../models/Counter';
import Invoice from '../models/Invoice';
import { generateInvoicePDF } from '../utils/generatePDF';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_FORMAT_REGEX = /^[+\d][\d\s()-]{6,19}$/;
const VALID_GST_PERCENTS = new Set([5, 12, 18]);

const roundMoney = (value: number): number =>
  Math.round((value + Number.EPSILON) * 100) / 100;

function isValidPhone(phone: string): boolean {
  if (!PHONE_FORMAT_REGEX.test(phone)) return false;
  const digits = phone.replace(/\D/g, '');
  return digits.length >= 7 && digits.length <= 15;
}

/** Atomically generates the next sequential invoice number for the given year. */
async function getNextInvoiceNumber(year: number): Promise<string> {
  const counterId = `invoice-${year}`;
  const prefix = `INV-${year}-`;

  const existingCounter = await Counter.findOneAndUpdate(
    { _id: counterId },
    { $inc: { seq: 1 } },
    { new: true }
  );
  if (existingCounter) {
    return `${prefix}${String(existingCounter.seq).padStart(4, '0')}`;
  }

  // Initialize from the highest existing invoice number for this year
  const existingInvoices = await Invoice.find({
    invoiceNumber: { $regex: `^INV-${year}-\\d+$` },
  })
    .select('invoiceNumber')
    .lean();

  let maxSeq = 0;
  for (const inv of existingInvoices) {
    const seq = Number(inv.invoiceNumber.slice(prefix.length));
    if (Number.isFinite(seq) && seq > maxSeq) {
      maxSeq = seq;
    }
  }

  try {
    await Counter.create({ _id: counterId, seq: maxSeq });
  } catch (err: unknown) {
    // Another concurrent request initialized the counter first; proceed to atomic increment.
    if ((err as { code?: number })?.code !== 11000) {
      throw err;
    }
  }

  const incremented = await Counter.findOneAndUpdate(
    { _id: counterId },
    { $inc: { seq: 1 } },
    { new: true }
  );
  if (!incremented) {
    throw new Error(`Failed to increment invoice counter for ${year}`);
  }
  return `${prefix}${String(incremented.seq).padStart(4, '0')}`;
}

// GET all invoices (summary fields only)
export const getAllInvoices = async (_req: Request, res: Response): Promise<void> => {
  try {
    const invoices = await Invoice.find()
      .sort({ createdAt: -1 })
      .select('invoiceNumber customer.fullName invoiceDate grandTotal createdAt');
    res.json(invoices);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch invoices' });
  }
};

// GET invoice by ID
export const getInvoiceById = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      res.status(400).json({ error: 'Invalid invoice ID' });
      return;
    }

    const invoice = await Invoice.findById(req.params.id);
    if (!invoice) {
      res.status(404).json({ error: 'Invoice not found' });
      return;
    }
    res.json(invoice);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch invoice' });
  }
};

// POST create invoice
export const createInvoice = async (req: Request, res: Response): Promise<void> => {
  try {
    const rawCustomer = req.body?.customer;
    if (!rawCustomer || typeof rawCustomer !== 'object') {
      res.status(400).json({ error: 'Customer details are required' });
      return;
    }

    const fullName = typeof rawCustomer.fullName === 'string' ? rawCustomer.fullName.trim() : '';
    const phone = typeof rawCustomer.phone === 'string' ? rawCustomer.phone.trim() : '';
    const email = typeof rawCustomer.email === 'string' ? rawCustomer.email.trim() : '';
    const billingAddress =
      typeof rawCustomer.billingAddress === 'string' ? rawCustomer.billingAddress.trim() : '';

    if (!fullName || !phone || !email || !billingAddress) {
      res.status(400).json({ error: 'All customer fields are required' });
      return;
    }
    if (!EMAIL_REGEX.test(email)) {
      res.status(400).json({ error: 'Invalid email address' });
      return;
    }
    if (!isValidPhone(phone)) {
      res.status(400).json({ error: 'Invalid phone number' });
      return;
    }

    const rawLineItems = req.body?.lineItems;
    if (!Array.isArray(rawLineItems) || rawLineItems.length === 0) {
      res.status(400).json({ error: 'At least one line item is required' });
      return;
    }

    let subtotal = 0;
    let totalGST = 0;
    let totalDiscount = 0;
    const lineItems = [];

    for (let idx = 0; idx < rawLineItems.length; idx++) {
      const item = rawLineItems[idx];
      if (!item || typeof item !== 'object') {
        res.status(400).json({ error: `Line item ${idx + 1} is invalid` });
        return;
      }

      const itemId = typeof item.itemId === 'string' ? item.itemId.trim() : '';
      const itemName = typeof item.itemName === 'string' ? item.itemName.trim() : '';
      const variant = typeof item.variant === 'string' ? item.variant.trim() : '';
      const quantity = Number(item.quantity);
      const basePrice = Number(item.basePrice);
      const gstPercent = Number(item.gstPercent);
      const discountType = item.discountType;
      const discountValue = Number(item.discountValue ?? 0);

      if (!itemId || !mongoose.Types.ObjectId.isValid(itemId) || !itemName) {
        res.status(400).json({ error: `Line item ${idx + 1} must select a valid item` });
        return;
      }
      if (!Number.isFinite(quantity) || quantity <= 0) {
        res.status(400).json({ error: `Line item ${idx + 1}: quantity must be greater than 0` });
        return;
      }
      if (!Number.isFinite(basePrice) || basePrice <= 0) {
        res.status(400).json({ error: `Line item ${idx + 1}: base price must be greater than 0` });
        return;
      }
      if (!VALID_GST_PERCENTS.has(gstPercent)) {
        res.status(400).json({ error: `Line item ${idx + 1}: GST percent must be 5, 12, or 18` });
        return;
      }
      if (discountType !== 'percent' && discountType !== 'absolute') {
        res.status(400).json({ error: `Line item ${idx + 1}: invalid discount type` });
        return;
      }
      if (!Number.isFinite(discountValue) || discountValue < 0) {
        res.status(400).json({ error: `Line item ${idx + 1}: discount cannot be negative` });
        return;
      }

      const baseAmount = roundMoney(basePrice * quantity);
      if (discountType === 'percent' && discountValue > 100) {
        res.status(400).json({ error: `Line item ${idx + 1}: percentage discount cannot exceed 100%` });
        return;
      }

      const discountAmount =
        discountType === 'percent'
          ? roundMoney((baseAmount * discountValue) / 100)
          : roundMoney(discountValue);

      if (discountAmount > baseAmount) {
        res.status(400).json({ error: `Line item ${idx + 1}: discount cannot exceed row amount` });
        return;
      }

      const taxableAmount = roundMoney(baseAmount - discountAmount);
      const gstAmount = roundMoney((taxableAmount * gstPercent) / 100);
      const rowTotal = roundMoney(taxableAmount + gstAmount);

      subtotal = roundMoney(subtotal + baseAmount);
      totalDiscount = roundMoney(totalDiscount + discountAmount);
      totalGST = roundMoney(totalGST + gstAmount);

      lineItems.push({
        itemId,
        itemName,
        variant,
        quantity,
        basePrice: roundMoney(basePrice),
        gstPercent: gstPercent as 5 | 12 | 18,
        discountType,
        discountValue,
        rowTotal,
      });
    }

    const grandTotal = roundMoney(subtotal - totalDiscount + totalGST);

    const currentYear = new Date().getFullYear();
    const invoice = new Invoice({
      invoiceNumber: 'PENDING',
      customer: { fullName, phone, email, billingAddress },
      lineItems,
      subtotal,
      totalDiscount,
      totalGST,
      grandTotal,
    });

    await invoice.validate();
    invoice.invoiceNumber = await getNextInvoiceNumber(currentYear);
    await invoice.save();
    res.status(201).json(invoice);
  } catch (error) {
    console.error('createInvoice error:', error);
    res.status(500).json({ error: 'Failed to create invoice' });
  }
};

// GET download invoice PDF
export const downloadInvoicePDF = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      res.status(400).json({ error: 'Invalid invoice ID' });
      return;
    }

    const invoice = await Invoice.findById(req.params.id);
    if (!invoice) {
      res.status(404).json({ error: 'Invoice not found' });
      return;
    }
    generateInvoicePDF(invoice, res);
  } catch (error) {
    res.status(500).json({ error: 'Failed to generate PDF' });
  }
};

// DELETE invoice
export const deleteInvoice = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      res.status(400).json({ error: 'Invalid invoice ID' });
      return;
    }

    const invoice = await Invoice.findByIdAndDelete(req.params.id);
    if (!invoice) {
      res.status(404).json({ error: 'Invoice not found' });
      return;
    }
    res.json({ message: 'Invoice deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete invoice' });
  }
};
