import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { fetchItems, createInvoice, downloadPDF } from '../api/axios';
import type { IItem, ILineItem, ICustomer } from '../types';
import {
  calculateInvoiceTotals,
  isValidEmail,
  isValidPhone,
  roundMoney,
} from '../utils/calculations';
import { formatCurrency, formatDate } from '../utils/format';
import LineItemRow from '../components/LineItemRow';
import PageHeader from '../components/PageHeader';
import {
  CalculatorIcon,
  CheckIcon,
  DownloadIcon,
  FileTextIcon,
  PlusIcon,
  UserIcon,
} from '../components/Icons';

const emptyCustomer: ICustomer = {
  fullName: '',
  phone: '',
  email: '',
  billingAddress: '',
};

const emptyLineItem = (): Partial<ILineItem> => ({
  itemId: '',
  itemName: '',
  variant: '',
  quantity: 1,
  basePrice: 0,
  gstPercent: 5,
  discountType: 'percent',
  discountValue: 0,
  rowTotal: 0,
});

export default function NewInvoicePage() {
  const [items, setItems] = useState<IItem[]>([]);
  const [customer, setCustomer] = useState<ICustomer>(emptyCustomer);
  const [lineItems, setLineItems] = useState<Partial<ILineItem>[]>([emptyLineItem()]);
  const [savedInvoiceId, setSavedInvoiceId] = useState<string | null>(null);
  const [savedInvoiceNumber, setSavedInvoiceNumber] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const today = new Date();
  const dueDate = new Date(today);
  dueDate.setDate(dueDate.getDate() + 15);

  useEffect(() => {
    fetchItems()
      .then(setItems)
      .catch(() => toast.error('Failed to load items'));
  }, []);

  // Live totals
  const { subtotal, totalDiscount, totalGST, grandTotal } = calculateInvoiceTotals(lineItems);

  const handleLineItemChange = (index: number, item: ILineItem) => {
    setLineItems((prev) => {
      const updated = [...prev];
      updated[index] = item;
      return updated;
    });
  };

  const handleLineItemRemove = (index: number) => {
    setLineItems((prev) => prev.filter((_, i) => i !== index));
  };

  const handleAddLineItem = () => {
    setLineItems((prev) => [...prev, emptyLineItem()]);
  };

  const handleSave = async () => {
    const trimmedCustomer = {
      fullName: customer.fullName.trim(),
      phone: customer.phone.trim(),
      email: customer.email.trim(),
      billingAddress: customer.billingAddress.trim(),
    };

    if (
      !trimmedCustomer.fullName ||
      !trimmedCustomer.phone ||
      !trimmedCustomer.email ||
      !trimmedCustomer.billingAddress
    ) {
      toast.error('Please fill all customer details');
      return;
    }
    if (!isValidPhone(trimmedCustomer.phone)) {
      toast.error('Please enter a valid phone number');
      return;
    }
    if (!isValidEmail(trimmedCustomer.email)) {
      toast.error('Please enter a valid email address');
      return;
    }
    if (lineItems.length === 0) {
      toast.error('Add at least one line item');
      return;
    }

    for (let i = 0; i < lineItems.length; i++) {
      const li = lineItems[i];
      const rowNum = i + 1;
      if (!li.itemId || !li.itemName) {
        toast.error(`Row ${rowNum}: please select an item`);
        return;
      }
      const qty = Number(li.quantity ?? 0);
      const price = Number(li.basePrice ?? 0);
      const disc = Number(li.discountValue ?? 0);
      if (!Number.isFinite(qty) || qty <= 0) {
        toast.error(`Row ${rowNum}: quantity must be greater than 0`);
        return;
      }
      if (!Number.isFinite(price) || price <= 0) {
        toast.error(`Row ${rowNum}: base price must be greater than 0`);
        return;
      }
      if (!Number.isFinite(disc) || disc < 0) {
        toast.error(`Row ${rowNum}: discount cannot be negative`);
        return;
      }
      if (li.discountType === 'percent' && disc > 100) {
        toast.error(`Row ${rowNum}: percentage discount cannot exceed 100%`);
        return;
      }
      const rowBase = roundMoney(price * qty);
      if (li.discountType === 'absolute' && disc > rowBase) {
        toast.error(`Row ${rowNum}: discount cannot exceed row amount`);
        return;
      }
    }

    setSaving(true);
    try {
      const invoice = await createInvoice({ customer: trimmedCustomer, lineItems });
      setSavedInvoiceId(invoice._id);
      setSavedInvoiceNumber(invoice.invoiceNumber);
      toast.success(`Invoice ${invoice.invoiceNumber} saved!`);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
      toast.error(msg || 'Failed to save invoice');
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadPDF = async () => {
    if (!savedInvoiceId || !savedInvoiceNumber) return;
    try {
      await downloadPDF(savedInvoiceId, savedInvoiceNumber);
      toast.success('PDF downloaded!');
    } catch {
      toast.error('Failed to download PDF');
    }
  };

  return (
    <div className="page-shell">
      <div className="max-w-6xl mx-auto">
        <PageHeader
          title="Create New Invoice"
          subtitle="Fill in customer details and add line items with live GST calculations"
        />

        {/* Section 1 — Invoice Metadata */}
        <div className="card p-5 mb-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
            <div>
              <p className="text-xs font-medium text-secondary uppercase tracking-wider">
                Invoice #
              </p>
              <p className="text-primary font-semibold text-base mt-1 tabular-nums">
                {savedInvoiceNumber ? (
                  <span className="invoice-badge text-sm">{savedInvoiceNumber}</span>
                ) : (
                  'Will be auto-generated'
                )}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-secondary uppercase tracking-wider">
                Invoice Date
              </p>
              <p className="text-primary font-semibold text-base mt-1">
                {formatDate(today, 'long')}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-secondary uppercase tracking-wider">
                Due Date
              </p>
              <p className="text-primary font-semibold text-base mt-1">
                {formatDate(dueDate, 'long')}
              </p>
            </div>
            {savedInvoiceNumber && (
              <div>
                <p className="text-xs font-medium text-secondary uppercase tracking-wider">
                  Status
                </p>
                <span className="inline-flex items-center gap-1.5 mt-1 px-2.5 py-0.5 rounded-md text-xs font-medium bg-success-soft text-success border border-success-border">
                  Saved
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Section 2 — Customer Details */}
        <div className="card p-5 sm:p-6 mb-6">
          <h2 className="text-base font-semibold text-primary mb-5 flex items-center gap-2">
            <span className="w-7 h-7 bg-page border border-border text-secondary rounded-lg flex items-center justify-center">
              <UserIcon size={15} />
            </span>
            Customer Details
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="input-label">Full Name *</label>
              <input
                type="text"
                className="input-field"
                placeholder="Customer name"
                value={customer.fullName}
                onChange={(e) => setCustomer({ ...customer, fullName: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="input-label">Phone *</label>
              <input
                type="tel"
                className="input-field"
                placeholder="Phone number"
                value={customer.phone}
                onChange={(e) => setCustomer({ ...customer, phone: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="input-label">Email *</label>
              <input
                type="email"
                className="input-field"
                placeholder="Email address"
                value={customer.email}
                onChange={(e) => setCustomer({ ...customer, email: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="input-label">Billing Address *</label>
              <textarea
                className="input-field resize-none"
                rows={2}
                placeholder="Street address, city, PIN code"
                value={customer.billingAddress}
                onChange={(e) => setCustomer({ ...customer, billingAddress: e.target.value })}
                required
              />
            </div>
          </div>
        </div>

        {/* Section 3 — Line Items */}
        <div className="card p-5 sm:p-6 mb-6">
          <h2 className="text-base font-semibold text-primary mb-5 flex items-center gap-2">
            <span className="w-7 h-7 bg-page border border-border text-secondary rounded-lg flex items-center justify-center">
              <FileTextIcon size={15} />
            </span>
            Line Items
          </h2>
          <div className="overflow-x-auto -mx-5 sm:-mx-6 px-5 sm:px-6">
            <table className="w-full text-sm min-w-[780px]">
              <thead className="table-head">
                <tr>
                  <th className="px-2 py-3 text-left w-64 min-w-[240px]">Item</th>
                  <th className="px-2 py-3 text-left w-36">Variant</th>
                  <th className="px-2 py-3 text-right w-20">Qty</th>
                  <th className="px-2 py-3 text-left w-24 whitespace-nowrap">GST %</th>
                  <th className="px-2 py-3 text-right w-36">Discount</th>
                  <th className="px-2 py-3 text-right w-28">Total</th>
                  <th className="px-2 py-3 text-right w-12" aria-label="Remove" />
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {lineItems.map((li, idx) => (
                  <LineItemRow
                    key={idx}
                    index={idx}
                    items={items}
                    lineItem={li}
                    onChange={handleLineItemChange}
                    onRemove={handleLineItemRemove}
                  />
                ))}
              </tbody>
            </table>
          </div>
          {lineItems.length === 0 && (
            <div className="text-center py-8 text-secondary">
              <p className="text-sm">No line items added. Click &ldquo;Add Line Item&rdquo; below.</p>
            </div>
          )}
          <button
            type="button"
            onClick={handleAddLineItem}
            className="mt-4 px-4 py-2.5 border border-dashed border-border text-primary rounded-lg text-sm font-medium hover:bg-page transition-colors w-full inline-flex items-center justify-center gap-1.5"
          >
            <PlusIcon size={15} />
            Add Line Item
          </button>
        </div>

        {/* Section 4 — Summary + Actions */}
        <div className="flex flex-col md:flex-row gap-6">
          {/* Invoice Summary */}
          <div className="flex-1 card p-5 sm:p-6">
            <h2 className="text-base font-semibold text-primary mb-4 flex items-center gap-2">
              <span className="w-7 h-7 bg-page border border-border text-secondary rounded-lg flex items-center justify-center">
                <CalculatorIcon size={15} />
              </span>
              Invoice Summary
            </h2>
            <div className="space-y-2.5">
              <div className="flex justify-between text-sm text-secondary">
                <span>Subtotal</span>
                <span className="font-medium text-primary tabular-nums">
                  {formatCurrency(subtotal)}
                </span>
              </div>
              <div className="flex justify-between text-sm text-secondary">
                <span>Total Discount</span>
                <span className="font-medium text-primary tabular-nums">
                  − {formatCurrency(totalDiscount)}
                </span>
              </div>
              <div className="flex justify-between text-sm text-secondary">
                <span>Total GST</span>
                <span className="font-medium text-primary tabular-nums">
                  + {formatCurrency(totalGST)}
                </span>
              </div>
              <div className="border-t border-border pt-3 flex justify-between items-baseline">
                <span className="font-semibold text-primary text-base">Grand Total</span>
                <span className="font-semibold text-primary text-xl tabular-nums">
                  {formatCurrency(grandTotal)}
                </span>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="md:w-64 flex flex-col gap-3 justify-end">
            <button
              onClick={handleSave}
              disabled={saving || !!savedInvoiceId}
              className={
                savedInvoiceId
                  ? 'btn-secondary py-3 opacity-60 cursor-default'
                  : 'btn-primary py-3'
              }
            >
              {saving ? (
                <>
                  <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                    />
                  </svg>
                  Saving...
                </>
              ) : savedInvoiceId ? (
                <>
                  <CheckIcon size={16} />
                  Saved
                </>
              ) : (
                <>
                  <CheckIcon size={16} />
                  Save Invoice
                </>
              )}
            </button>
            <button
              onClick={handleDownloadPDF}
              disabled={!savedInvoiceId}
              className={savedInvoiceId ? 'btn-primary py-3' : 'btn-secondary py-3'}
            >
              <DownloadIcon size={16} />
              Download PDF
            </button>
            {!savedInvoiceId && (
              <p className="text-xs text-center text-secondary">
                Save invoice first to enable PDF download
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
