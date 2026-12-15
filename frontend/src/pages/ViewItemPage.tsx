import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { fetchItems, deleteItem } from '../api/axios';
import type { IItem } from '../types';
import { formatCurrency, formatDate } from '../utils/format';
import ConfirmModal from '../components/ConfirmModal';
import PageHeader from '../components/PageHeader';
import { PencilIcon, TrashIcon } from '../components/Icons';

export default function ViewItemPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [item, setItem] = useState<IItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    if (!id) return;
    fetchItems()
      .then((items) => {
        const found = items.find((i) => i._id === id);
        if (!found) {
          toast.error('Item not found');
          navigate('/items');
          return;
        }
        setItem(found);
      })
      .catch(() => {
        toast.error('Failed to load item');
        navigate('/items');
      })
      .finally(() => setLoading(false));
  }, [id, navigate]);

  const confirmDelete = async () => {
    if (!item) return;
    try {
      await deleteItem(item._id);
      toast.success(`${item.name} deleted`);
      navigate('/items');
    } catch {
      toast.error('Failed to delete item');
      setShowModal(false);
    }
  };

  if (loading) {
    return (
      <div className="page-shell flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-border border-t-primary rounded-full animate-spin" />
          <p className="text-secondary text-sm font-medium">Loading item…</p>
        </div>
      </div>
    );
  }

  if (!item) return null;

  return (
    <div className="page-shell">
      <div className="max-w-3xl mx-auto">
        <PageHeader
          title="Item Details"
          backLabel="Back to Items"
          onBack={() => navigate('/items')}
        />

        <div className="card p-5 sm:p-8 mb-6">
          {/* Name & Price */}
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-6">
            <div>
              <p className="text-xs font-medium text-secondary uppercase tracking-wider mb-1">
                Item Name
              </p>
              <h2 className="text-xl font-semibold text-primary">{item.name}</h2>
            </div>
            <div className="sm:text-right">
              <p className="text-xs font-medium text-secondary uppercase tracking-wider mb-1">
                Base Price
              </p>
              <p className="text-xl font-semibold text-primary tabular-nums">
                {formatCurrency(item.basePrice)}
              </p>
            </div>
          </div>

          <div className="border-t border-border pt-6 space-y-5">
            <div>
              <p className="text-xs font-medium text-secondary uppercase tracking-wider mb-1">
                Description
              </p>
              <p className="text-primary text-sm">{item.description || '—'}</p>
            </div>

            <div>
              <p className="text-xs font-medium text-secondary uppercase tracking-wider mb-2">
                Variants
              </p>
              {item.variants.length === 0 ? (
                <p className="text-secondary text-sm italic">No variants</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {item.variants.map((v, i) => (
                    <span
                      key={i}
                      className="px-3 py-1 bg-page border border-border text-primary rounded-md text-xs font-medium"
                    >
                      {v.label}: {v.value}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div>
              <p className="text-xs font-medium text-secondary uppercase tracking-wider mb-1">
                Created
              </p>
              <p className="text-primary text-sm">{formatDate(item.createdAt)}</p>
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <button
            onClick={() => navigate(`/items/edit/${item._id}`)}
            className="btn-secondary flex-1 py-2.5"
          >
            <PencilIcon size={16} />
            Edit Item
          </button>
          <button onClick={() => setShowModal(true)} className="btn-danger flex-1">
            <TrashIcon size={16} />
            Delete Item
          </button>
        </div>

        <ConfirmModal
          open={showModal}
          title="Delete Item?"
          targetLabel={item.name}
          onCancel={() => setShowModal(false)}
          onConfirm={confirmDelete}
        />
      </div>
    </div>
  );
}
