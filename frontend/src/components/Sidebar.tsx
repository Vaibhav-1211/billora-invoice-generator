import { NavLink } from 'react-router-dom';
import { LayoutDashboardIcon, LogOutIcon, PackageIcon, XIcon } from './Icons';

const links = [
  { to: '/', label: 'Dashboard', Icon: LayoutDashboardIcon, end: true },
  { to: '/items', label: 'Items', Icon: PackageIcon, end: false },
];

export function BilloraWordmark({ className = 'h-7 w-auto' }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 156 32"
      className={className}
      fill="none"
      role="img"
      aria-label="BILLORA"
    >
      <rect x="1" y="3" width="26" height="26" rx="6" stroke="currentColor" strokeWidth="2.2" />
      <path
        d="M9 10h5.5a3.2 3.2 0 0 1 0 6H9v-6Zm0 6h6.2a3.2 3.2 0 0 1 0 6H9v-6Z"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <text
        x="36"
        y="22.5"
        fill="currentColor"
        fontFamily="Inter, system-ui, -apple-system, sans-serif"
        fontSize="19"
        fontWeight="800"
        letterSpacing="1.8"
      >
        BILLORA
      </text>
    </svg>
  );
}

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  onLogout: () => void;
}

export default function Sidebar({ isOpen, onClose, onLogout }: SidebarProps) {
  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-primary/30 backdrop-blur-[1px] lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={[
          'fixed left-0 top-0 h-screen w-[240px] z-50 flex flex-col bg-surface border-r border-border transition-transform duration-200 ease-out',
          isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0',
        ].join(' ')}
      >
        {/* Wordmark */}
        <div className="px-6 pt-6 pb-5 flex items-center justify-between">
          <div className="text-primary">
            <BilloraWordmark />
          </div>
          <button
            type="button"
            onClick={onClose}
            className="lg:hidden p-1.5 rounded-lg text-secondary hover:text-primary hover:bg-page transition-colors"
            aria-label="Close navigation menu"
          >
            <XIcon size={18} />
          </button>
        </div>

        {/* Divider */}
        <div className="mx-4 border-t border-border" />

        {/* Navigation */}
        <nav className="flex flex-col gap-1 mt-4 flex-1 px-3" aria-label="Main navigation">
          {links.map(({ to, label, Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={onClose}
              className={({ isActive }) =>
                [
                  'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent',
                  isActive
                    ? 'bg-accent-soft text-accent font-semibold'
                    : 'text-secondary font-medium hover:bg-page hover:text-primary',
                ].join(' ')
              }
            >
              <Icon size={18} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        {/* Footer & Logout */}
        <div className="px-3 py-3 border-t border-border space-y-2">
          <button
            type="button"
            onClick={() => {
              onClose();
              onLogout();
            }}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-secondary hover:bg-danger-soft hover:text-danger transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-danger"
          >
            <LogOutIcon size={18} />
            <span>Logout</span>
          </button>
          <p className="px-3 text-secondary text-xs">BILLORA © 2026</p>
        </div>
      </aside>
    </>
  );
}
