import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { fetchInvoices, downloadPDF, deleteInvoice } from '../api/axios';
import type { IInvoiceSummary } from '../types';
import { formatCurrency, formatDate } from '../utils/format';
import ConfirmModal from '../components/ConfirmModal';
import PageHeader from '../components/PageHeader';
import {
  AlertTriangleIcon,
  DownloadIcon,
  EyeIcon,
  InboxIcon,
  PlusIcon,
  TrashIcon,
} from '../components/Icons';

export default function Dashboard() {
  const [invoices, setInvoices] = useState<IInvoiceSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<IInvoiceSummary | null>(null);
  const navigate = useNavigate();

  const loadInvoices = useCallback(() => {
    setLoading(true);
    setLoadError(false);
    fetchInvoices()
      .then(setInvoices)
      .catch(() => {
        setLoadError(true);
        toast.error('Failed to load invoices');
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadInvoices();
  }, [loadInvoices]);

  const handleDownload = async (invoice: IInvoiceSummary) => {
    try {
      await downloadPDF(invoice._id, invoice.invoiceNumber);
      toast.success(`PDF downloaded for ${invoice.invoiceNumber}`);
    } catch {
      toast.error('Failed to download PDF');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteInvoice(deleteTarget._id);
      setInvoices((prev) => prev.filter((inv) => inv._id !== deleteTarget._id));
      toast.success(`${deleteTarget.invoiceNumber} deleted`);
      setDeleteTarget(null);
    } catch {
      toast.error('Failed to delete invoice');
      setDeleteTarget(null);
    }
  };

  const totalRevenue = invoices.reduce((s, i) => s + (i.grandTotal || 0), 0);
  const avgInvoice = invoices.length > 0 ? totalRevenue / invoices.length : 0;

  return (
    <div className="page-shell">
      <div className="max-w-6xl mx-auto">
        <PageHeader
          title="Invoice History"
          subtitle={
            loading
              ? 'Loading invoices...'
              : loadError
                ? 'Could not load invoices'
                : `Showing ${invoices.length} invoice${invoices.length !== 1 ? 's' : ''}`
          }
          actions={
            <button onClick={() => navigate('/new-invoice')} className="btn-primary">
              <PlusIcon size={16} />
              New Invoice
            </button>
          }
        />

        {/* Stats Cards */}
        {!loading && !loadError && invoices.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
            <div className="card p-5">
              <p className="text-xs font-medium uppercase tracking-wider text-secondary">
                Total Invoices
              </p>
              <p className="text-2xl font-semibold text-primary mt-2 tabular-nums">
                {invoices.length}
              </p>
            </div>
            <div className="card p-5">
              <p className="text-xs font-medium uppercase tracking-wider text-secondary">
                Total Revenue
              </p>
              <p className="text-2xl font-semibold text-primary mt-2 tabular-nums">
                {formatCurrency(totalRevenue)}
              </p>
            </div>
            <div className="card p-5">
              <p className="text-xs font-medium uppercase tracking-wider text-secondary">
                Avg Invoice
              </p>
              <p className="text-2xl font-semibold text-primary mt-2 tabular-nums">
                {formatCurrency(avgInvoice)}
              </p>
            </div>
            <div className="card p-5">
              <p className="text-xs font-medium uppercase tracking-wider text-secondary">
                Latest Invoice
              </p>
              <p className="text-lg font-semibold text-primary mt-2.5 tabular-nums">
                {invoices[0]?.invoiceNumber || '—'}
              </p>
            </div>
          </div>
        )}

        {/* Table / States */}
        <div className="card overflow-hidden">
          {loading ? (
            <div className="p-6 space-y-3">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-12 bg-page rounded-lg animate-pulse" />
              ))}
            </div>
          ) : loadError ? (
            <div className="py-16 px-6 text-center">
              <div className="w-12 h-12 mx-auto mb-4 rounded-full bg-danger-soft border border-danger-border text-danger flex items-center justify-center">
                <AlertTriangleIcon size={20} />
              </div>
              <h3 className="text-base font-semibold text-primary mb-1">Failed to load invoices</h3>
              <p className="text-secondary text-sm mb-6">
                Please verify the backend server is running and try again.
              </p>
              <button onClick={loadInvoices} className="btn-secondary">
                Retry
              </button>
            </div>
          ) : invoices.length === 0 ? (
            <div className="py-16 px-6 text-center">
              <div className="w-12 h-12 mx-auto mb-4 rounded-full bg-page border border-border text-secondary flex items-center justify-center">
                <InboxIcon size={20} />
              </div>
              <h3 className="text-base font-semibold text-primary mb-1">No invoices yet</h3>
              <p className="text-secondary text-sm mb-6">Create your first invoice to get started</p>
              <button onClick={() => navigate('/new-invoice')} className="btn-primary">
                <PlusIcon size={16} />
                Create Your First Invoice
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm min-w-[640px]">
                <thead className="table-head">
                  <tr>
                    <th className="px-4 sm:px-6 py-3.5 text-left">Invoice #</th>
                    <th className="px-4 sm:px-6 py-3.5 text-left">Customer Name</th>
                    <th className="px-4 sm:px-6 py-3.5 text-left">Date</th>
                    <th className="px-4 sm:px-6 py-3.5 text-right">Grand Total</th>
                    <th className="px-4 sm:px-6 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {invoices.map((inv) => (
                    <tr key={inv._id} className="hover:bg-page/60 transition-colors duration-150">
                      <td className="px-4 sm:px-6 py-4 whitespace-nowrap">
                        <span className="invoice-badge">{inv.invoiceNumber}</span>
                      </td>
                      <td className="px-4 sm:px-6 py-4 font-medium text-primary">
                        {inv.customer?.fullName || '—'}
                      </td>
                      <td className="px-4 sm:px-6 py-4 text-secondary whitespace-nowrap">
                        {formatDate(inv.invoiceDate)}
                      </td>
                      <td className="px-4 sm:px-6 py-4 text-right font-semibold text-primary tabular-nums whitespace-nowrap">
                        {formatCurrency(inv.grandTotal)}
                      </td>
                      <td className="px-4 sm:px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => handleDownload(inv)}
                            className="btn-sm-secondary"
                          >
                            <DownloadIcon size={14} />
                            PDF
                          </button>
                          <button
                            onClick={() => navigate(`/invoice/${inv._id}`)}
                            className="btn-sm-secondary"
                          >
                            <EyeIcon size={14} />
                            View
                          </button>
                          <button
                            onClick={() => setDeleteTarget(inv)}
                            className="btn-sm-danger"
                          >
                            <TrashIcon size={14} />
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <ConfirmModal
          open={!!deleteTarget}
          title="Delete Invoice?"
          targetLabel={deleteTarget?.invoiceNumber ?? ''}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={confirmDelete}
        />
      </div>
    </div>
  );
}
