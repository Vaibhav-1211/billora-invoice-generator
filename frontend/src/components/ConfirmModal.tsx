import { AlertTriangleIcon } from './Icons';

interface ConfirmModalProps {
  open: boolean;
  title: string;
  targetLabel: string;
  onCancel: () => void;
  onConfirm: () => void;
}

export default function ConfirmModal({
  open,
  title,
  targetLabel,
  onCancel,
  onConfirm,
}: ConfirmModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-primary/30 backdrop-blur-[2px] p-4">
      <div className="card p-6 w-full max-w-md">
        <div className="flex flex-col items-center text-center gap-3">
          <div className="w-12 h-12 bg-danger-soft border border-danger-border text-danger rounded-full flex items-center justify-center">
            <AlertTriangleIcon size={20} />
          </div>
          <h2 className="text-lg font-semibold text-primary">{title}</h2>
          <p className="text-secondary text-sm">
            Are you sure you want to delete{' '}
            <span className="font-medium text-primary tabular-nums">{targetLabel}</span>? This
            action cannot be undone.
          </p>
        </div>
        <div className="flex gap-3 mt-6">
          <button type="button" onClick={onCancel} className="btn-secondary flex-1 py-2.5">
            Cancel
          </button>
          <button type="button" onClick={onConfirm} className="btn-danger flex-1">
            Yes, Delete
          </button>
        </div>
      </div>
    </div>
  );
}
