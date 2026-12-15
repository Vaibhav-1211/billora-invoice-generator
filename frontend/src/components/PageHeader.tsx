import type { ReactNode } from 'react';
import { ArrowLeftIcon } from './Icons';

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  backLabel?: string;
  onBack?: () => void;
  actions?: ReactNode;
}

export default function PageHeader({
  title,
  subtitle,
  backLabel = 'Back',
  onBack,
  actions,
}: PageHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
      <div>
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-secondary hover:text-primary transition-colors mb-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-md"
          >
            <ArrowLeftIcon size={16} />
            {backLabel}
          </button>
        )}
        <h1 className="text-2xl font-semibold tracking-tight text-primary">{title}</h1>
        {subtitle && <p className="text-sm text-secondary mt-1">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  );
}
