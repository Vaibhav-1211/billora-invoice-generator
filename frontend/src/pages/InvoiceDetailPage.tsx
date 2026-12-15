import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { fetchInvoiceById, downloadPDF } from '../api/axios';
import type { IInvoice } from '../types';
import { formatCurrency, formatDate } from '../utils/format';
import PageHeader from '../components/PageHeader';
import { DownloadIcon, FileTextIcon } from '../components/Icons';

export default function InvoiceDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [invoice, setInvoice] = useState<IInvoice | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!id) return;
    fetchInvoiceById(id)
      .then(setInvoice)
      .catch(() => {
        setError(true);
        toast.error('Failed to load invoice');
      })
      .finally(() => setLoading(false));
  }, [id]);

  const handleDownload = async () => {
    if (!invoice) return;
    try {
      await downloadPDF(invoice._id, invoice.invoiceNumber);
      toast.success(`PDF downloaded for ${invoice.invoiceNumber}`);
    } catch {
      toast.error('Failed to download PDF');
    }
  };

  if (loading) {
    return (
      <div className="page-shell flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-border border-t-primary rounded-full animate-spin" />
          <p className="text-secondary text-sm font-medium">Loading invoice…</p>
        </div>
      </div>
    );
  }

  if (error || !invoice) {
    return (
      <div className="page-shell flex items-center justify-center">
        <div className="card p-8 max-w-md w-full text-center">
          <div className="w-12 h-12 mx-auto mb-4 rounded-full bg-page border border-border text-secondary flex items-center justify-center">
            <FileTextIcon size={20} />
          </div>
          <h2 className="text-lg font-semibold text-primary mb-1">Invoice Not Found</h2>
          <p className="text-secondary text-sm mb-6">
            The invoice you&apos;re looking for doesn&apos;t exist or was deleted.
          </p>
          <button onClick={() => navigate('/')} className="btn-primary">
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="page-shell">
      <div className="max-w-4xl mx-auto">
        <PageHeader
          title="Invoice Details"
          backLabel="Back to Dashboard"
          onBack={() => navigate('/')}
          actions={
            <button onClick={handleDownload} className="btn-primary">
              <DownloadIcon size={16} />
              Download PDF
            </button>
          }
        />

        {/* Invoice header card */}
        <div className="card p-5 sm:p-6 mb-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-secondary uppercase tracking-wider mb-1.5">
                Invoice Number
              </p>
              <span className="invoice-badge text-sm">{invoice.invoiceNumber}</span>
            </div>
            <div className="sm:text-right text-sm text-secondary space-y-1">
              <p>
                <span className="font-medium text-primary">Invoice Date: </span>
                {formatDate(invoice.invoiceDate)}
              </p>
              <p>
                <span className="font-medium text-primary">Due Date: </span>
                {invoice.dueDate ? formatDate(invoice.dueDate) : '—'}
              </p>
            </div>
          </div>
        </div>

        {/* Customer details card */}
        <div className="card p-5 sm:p-6 mb-6">
          <h2 className="text-xs font-medium text-secondary uppercase tracking-wider mb-4">
            Customer Information
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <p className="text-xs text-secondary uppercase tracking-wider mb-0.5">Full Name</p>
              <p className="font-medium text-primary">{invoice.customer?.fullName || '—'}</p>
            </div>
            <div>
              <p className="text-xs text-secondary uppercase tracking-wider mb-0.5">Phone</p>
              <p className="font-medium text-primary">{invoice.customer?.phone || '—'}</p>
            </div>
            <div>
              <p className="text-xs text-secondary uppercase tracking-wider mb-0.5">Email</p>
              <p className="font-medium text-primary break-all">{invoice.customer?.email || '—'}</p>
            </div>
            <div>
              <p className="text-xs text-secondary uppercase tracking-wider mb-0.5">
                Billing Address
              </p>
              <p className="font-medium text-primary break-words">
                {invoice.customer?.billingAddress || '—'}
              </p>
            </div>
          </div>
        </div>

        {/* Line items card */}
        <div className="card overflow-hidden mb-6">
          <div className="px-5 sm:px-6 py-4 border-b border-border">
            <h2 className="text-xs font-medium text-secondary uppercase tracking-wider">
              Line Items
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[660px]">
              <thead className="table-head">
                <tr>
                  <th className="px-4 sm:px-5 py-3 text-left">Item Name</th>
                  <th className="px-4 sm:px-5 py-3 text-left">Variant</th>
                  <th className="px-4 sm:px-5 py-3 text-right whitespace-nowrap">Qty</th>
                  <th className="px-4 sm:px-5 py-3 text-right whitespace-nowrap">Base Price</th>
                  <th className="px-4 sm:px-5 py-3 text-right whitespace-nowrap">GST %</th>
                  <th className="px-4 sm:px-5 py-3 text-right whitespace-nowrap">Discount</th>
                  <th className="px-4 sm:px-5 py-3 text-right whitespace-nowrap">Row Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {invoice.lineItems?.map((item, idx) => (
                  <tr key={idx} className="hover:bg-page/60 transition-colors">
                    <td className="px-4 sm:px-5 py-3.5 font-medium text-primary">
                      {item.itemName}
                    </td>
                    <td className="px-4 sm:px-5 py-3.5 text-secondary">{item.variant || '—'}</td>
                    <td className="px-4 sm:px-5 py-3.5 text-right text-primary tabular-nums">
                      {item.quantity}
                    </td>
                    <td className="px-4 sm:px-5 py-3.5 text-right text-primary tabular-nums whitespace-nowrap">
                      {formatCurrency(item.basePrice)}
                    </td>
                    <td className="px-4 sm:px-5 py-3.5 text-right text-primary tabular-nums">
                      {item.gstPercent}%
                    </td>
                    <td className="px-4 sm:px-5 py-3.5 text-right text-primary tabular-nums whitespace-nowrap">
                      {item.discountType === 'percent'
                        ? `${item.discountValue}%`
                        : formatCurrency(item.discountValue)}
                    </td>
                    <td className="px-4 sm:px-5 py-3.5 text-right font-semibold text-primary tabular-nums whitespace-nowrap">
                      {formatCurrency(item.rowTotal)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Calculation summary card */}
        <div className="card p-5 sm:p-6">
          <h2 className="text-xs font-medium text-secondary uppercase tracking-wider mb-4">
            Calculation Summary
          </h2>
          <div className="max-w-xs ml-auto space-y-2.5 text-sm">
            <div className="flex justify-between text-secondary">
              <span>Subtotal</span>
              <span className="font-medium text-primary tabular-nums">
                {formatCurrency(invoice.subtotal)}
              </span>
            </div>
            <div className="flex justify-between text-sm text-secondary">
              <span>Total Discount</span>
              <span className="font-medium text-primary tabular-nums">
                − {formatCurrency(invoice.totalDiscount)}
              </span>
            </div>
            <div className="flex justify-between text-secondary">
              <span>Total GST</span>
              <span className="font-medium text-primary tabular-nums">
                + {formatCurrency(invoice.totalGST)}
              </span>
            </div>
            <div className="border-t border-border pt-3 mt-2 flex justify-between text-primary font-semibold text-base">
              <span>Grand Total</span>
              <span className="tabular-nums">{formatCurrency(invoice.grandTotal)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
