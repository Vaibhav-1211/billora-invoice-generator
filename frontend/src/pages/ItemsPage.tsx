import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { fetchItems, deleteItem } from '../api/axios';
import type { IItem } from '../types';
import { formatCurrency } from '../utils/format';
import ConfirmModal from '../components/ConfirmModal';
import PageHeader from '../components/PageHeader';
import {
  AlertTriangleIcon,
  EyeIcon,
  FileTextIcon,
  PackageIcon,
  PencilIcon,
  PlusIcon,
  TrashIcon,
} from '../components/Icons';

export default function ItemsPage() {
  const [items, setItems] = useState<IItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<IItem | null>(null);
  const navigate = useNavigate();

  const loadItems = useCallback(() => {
    setLoading(true);
    setLoadError(false);
    fetchItems()
      .then(setItems)
      .catch(() => {
        setLoadError(true);
        toast.error('Failed to load items');
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteItem(deleteTarget._id);
      setItems((prev) => prev.filter((i) => i._id !== deleteTarget._id));
      toast.success(`${deleteTarget.name} deleted`);
      setDeleteTarget(null);
    } catch {
      toast.error('Failed to delete item');
      setDeleteTarget(null);
    }
  };

  return (
    <div className="page-shell">
      <div className="max-w-6xl mx-auto">
        <PageHeader
          title="Item & Inventory Management"
          subtitle="Add and manage your products or services with variants and pricing"
          actions={
            <>
              <button onClick={() => navigate('/new-invoice')} className="btn-secondary">
                <FileTextIcon size={16} />
                Create New Invoice
              </button>
              <button onClick={() => navigate('/items/new')} className="btn-primary">
                <PlusIcon size={16} />
                Add New Item
              </button>
            </>
          }
        />

        <div className="card overflow-hidden">
          <div className="px-4 sm:px-6 py-4 border-b border-border flex items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-primary">Existing Items</h2>
            <span className="px-2.5 py-1 bg-page border border-border text-secondary text-xs font-medium rounded-md tabular-nums">
              {items.length} item{items.length !== 1 ? 's' : ''}
            </span>
          </div>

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
              <h3 className="text-base font-semibold text-primary mb-1">Failed to load items</h3>
              <p className="text-secondary text-sm mb-6">
                Please verify the backend server is running and try again.
              </p>
              <button onClick={loadItems} className="btn-secondary">
                Retry
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="py-16 px-6 text-center">
              <div className="w-12 h-12 mx-auto mb-4 rounded-full bg-page border border-border text-secondary flex items-center justify-center">
                <PackageIcon size={20} />
              </div>
              <h3 className="text-base font-semibold text-primary mb-1">No items yet</h3>
              <p className="text-secondary text-sm mb-6">Start by adding your first item</p>
              <button onClick={() => navigate('/items/new')} className="btn-primary">
                <PlusIcon size={16} />
                Add Your First Item
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm min-w-[700px]">
                <thead className="table-head">
                  <tr>
                    <th className="px-4 py-3.5 text-left min-w-[230px] w-[32%]">Name</th>
                    <th className="px-4 py-3.5 text-left">Description</th>
                    <th className="px-4 py-3.5 text-left">Variants</th>
                    <th className="px-4 py-3.5 text-right whitespace-nowrap">Base Price</th>
                    <th className="px-4 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {items.map((item) => (
                    <tr key={item._id} className="hover:bg-page/60 transition-colors duration-150">
                      <td className="px-4 py-4 font-medium text-primary">{item.name}</td>
                      <td className="px-4 py-4 text-secondary">
                        {item.description || '—'}
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex flex-wrap gap-1.5">
                          {item.variants.length === 0 ? (
                            <span className="text-secondary text-xs">None</span>
                          ) : (
                            item.variants.map((v, i) => (
                              <span
                                key={i}
                                className="px-2.5 py-0.5 bg-page border border-border text-primary rounded-md text-xs font-medium whitespace-nowrap"
                              >
                                {v.label}: {v.value}
                              </span>
                            ))
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-4 text-right font-semibold text-primary tabular-nums whitespace-nowrap">
                        {formatCurrency(item.basePrice)}
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => navigate(`/items/view/${item._id}`)}
                            className="btn-sm-secondary"
                          >
                            <EyeIcon size={14} />
                            View
                          </button>
                          <button
                            onClick={() => navigate(`/items/edit/${item._id}`)}
                            className="btn-sm-secondary"
                          >
                            <PencilIcon size={14} />
                            Edit
                          </button>
                          <button
                            onClick={() => setDeleteTarget(item)}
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
          title="Delete Item?"
          targetLabel={deleteTarget?.name ?? ''}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={confirmDelete}
        />
      </div>
    </div>
  );
}
