import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { fetchItems, updateItem } from '../api/axios';
import type { IVariant } from '../types';
import PageHeader from '../components/PageHeader';
import { PlusIcon, XIcon } from '../components/Icons';

interface FormData {
  name: string;
  description: string;
  variants: IVariant[];
  basePrice: number | string;
}

export default function EditItemPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [formData, setFormData] = useState<FormData>({
    name: '',
    description: '',
    variants: [],
    basePrice: '',
  });
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!id) return;
    fetchItems()
      .then((items) => {
        const item = items.find((i) => i._id === id);
        if (!item) {
          toast.error('Item not found');
          navigate('/items');
          return;
        }
        setFormData({
          name: item.name,
          description: item.description,
          variants: item.variants,
          basePrice: item.basePrice,
        });
      })
      .catch(() => {
        toast.error('Failed to load item');
        navigate('/items');
      })
      .finally(() => setLoading(false));
  }, [id, navigate]);

  const addVariant = () => {
    setFormData((prev) => ({ ...prev, variants: [...prev.variants, { label: '', value: '' }] }));
  };

  const updateVariant = (idx: number, field: 'label' | 'value', val: string) => {
    setFormData((prev) => {
      const variants = [...prev.variants];
      variants[idx] = { ...variants[idx], [field]: val };
      return { ...prev, variants };
    });
  };

  const removeVariant = (idx: number) => {
    setFormData((prev) => ({
      ...prev,
      variants: prev.variants.filter((_, i) => i !== idx),
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      toast.error('Item name is required');
      return;
    }
    if (formData.basePrice === '' || Number(formData.basePrice) <= 0 || !Number.isFinite(Number(formData.basePrice))) {
      toast.error('Base price must be greater than 0');
      return;
    }

    const payload = {
      name: formData.name.trim(),
      description: formData.description.trim(),
      basePrice: Number(formData.basePrice),
      variants: formData.variants
        .map((v) => ({ label: v.label.trim(), value: v.value.trim() }))
        .filter((v) => v.label && v.value),
    };

    try {
      setSubmitting(true);
      await updateItem(id!, payload);
      toast.success('Item updated successfully');
      navigate('/items');
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
      toast.error(msg || 'Failed to update item');
    } finally {
      setSubmitting(false);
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

  return (
    <div className="page-shell">
      <div className="max-w-3xl mx-auto">
        <PageHeader
          title="Edit Item"
          backLabel="Back to Items"
          onBack={() => navigate('/items')}
        />

        <div className="card p-5 sm:p-8">
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Name + Price row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="input-label">Item Name *</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="Item or service name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
              </div>
              <div>
                <label className="input-label">Base Price (₹) *</label>
                <input
                  type="number"
                  min={0.01}
                  step={0.01}
                  className="input-field tabular-nums"
                  placeholder="0.00"
                  value={formData.basePrice}
                  onChange={(e) => setFormData({ ...formData, basePrice: e.target.value })}
                  required
                />
              </div>
            </div>

            {/* Description */}
            <div>
              <label className="input-label">Description</label>
              <input
                type="text"
                className="input-field"
                placeholder="Brief description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              />
            </div>

            {/* Variants */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="input-label mb-0">Variants</label>
                <button type="button" onClick={addVariant} className="btn-sm-secondary">
                  <PlusIcon size={14} />
                  Add Variant
                </button>
              </div>
              {formData.variants.length === 0 && (
                <p className="text-xs text-secondary italic">
                  No variants added. Click &ldquo;Add Variant&rdquo; to add size, tier, edition,
                  etc.
                </p>
              )}
              <div className="space-y-2.5 mt-2">
                {formData.variants.map((v, i) => (
                  <div key={i} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                    <input
                      type="text"
                      className="input-field flex-1"
                      placeholder="Label (e.g. Size)"
                      value={v.label}
                      onChange={(e) => updateVariant(i, 'label', e.target.value)}
                    />
                    <input
                      type="text"
                      className="input-field flex-1"
                      placeholder="Value (e.g. Standard)"
                      value={v.value}
                      onChange={(e) => updateVariant(i, 'value', e.target.value)}
                    />
                    <button
                      type="button"
                      onClick={() => removeVariant(i)}
                      className="btn-sm-danger py-2 self-end sm:self-auto"
                      aria-label="Remove variant"
                    >
                      <XIcon size={14} />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
              {submitting ? 'Updating…' : 'Update Item'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
