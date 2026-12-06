import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { LogOut, Menu, Stethoscope, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { formatShortDate } from '../../lib/formatters.js';
import { Avatar } from '../ui/Avatar.jsx';
import { Button } from '../ui/Button.jsx';

const ROLE_NAV_MAP = {
  PATIENT: [
    { to: '/patient', label: 'Overview', end: true },
    { to: '/patient/doctors', label: 'Find doctors' },
    { to: '/patient/appointments', label: 'Appointments' },
    { to: '/patient/prescriptions', label: 'Prescriptions' },
    { to: '/patient/pharmacy', label: 'Pharmacy' },
    { to: '/patient/labs', label: 'Lab tests' },
    { to: '/profile', label: 'Profile' },
  ],
  DOCTOR: [
    { to: '/doctor', label: 'Overview', end: true },
    { to: '/doctor/queue', label: 'Today’s queue' },
    { to: '/doctor/appointments', label: 'Appointments' },
    { to: '/doctor/prescriptions', label: 'Prescriptions' },
    { to: '/doctor/patients', label: 'My patients' },
    { to: '/profile', label: 'Profile' },
  ],
  PHARMACIST: [
    { to: '/pharmacist', label: 'Overview', end: true },
    { to: '/pharmacist/inventory', label: 'Inventory' },
    { to: '/pharmacist/orders', label: 'Orders' },
    { to: '/pharmacist/labs', label: 'Lab samples' },
    { to: '/profile', label: 'Profile' },
  ],
  ADMIN: [
    { to: '/admin', label: 'Overview', end: true },
    { to: '/admin/doctors', label: 'Doctors' },
    { to: '/admin/patients', label: 'Patients' },
    { to: '/admin/appointments', label: 'Appointments' },
    { to: '/admin/prescriptions', label: 'Prescriptions' },
    { to: '/admin/pharmacy', label: 'Pharmacy' },
    { to: '/admin/labs', label: 'Lab reports' },
    { to: '/profile', label: 'Profile' },
  ],
};

const ROLE_LABELS = {
  PATIENT: 'Patient',
  DOCTOR: 'Doctor',
  PHARMACIST: 'Pharmacist',
  ADMIN: 'Administrator',
};

export function AppShell({ children }) {
  const { user, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = ROLE_NAV_MAP[user?.role] || [];
  const roleLabel = ROLE_LABELS[user?.role] || user?.role || '';

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-surface px-4 py-5 text-left">
      <div>
        <div className="flex items-center justify-between border-b border-border pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded border border-border bg-bg text-primary">
              <Stethoscope className="h-4 w-4" strokeWidth={1.5} />
            </div>
            <div>
              <p className="font-display text-base font-semibold leading-tight text-ink">
                MediCare
              </p>
              <p className="text-xs text-muted">Hospital &amp; pharmacy</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="rounded border border-border p-1.5 text-muted hover:text-ink lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" strokeWidth={1.5} />
          </button>
        </div>

        <nav className="mt-5 space-y-0.5" aria-label="Primary navigation">
          {navItems.map(({ to, label, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) =>
                `block rounded border px-3 py-2 text-sm transition-colors ${
                  isActive
                    ? 'border-primary/25 bg-bg font-medium text-primary'
                    : 'border-transparent text-muted hover:border-border hover:bg-bg/50 hover:text-ink'
                }`
              }
            >
              {label}
            </NavLink>
          ))}
        </nav>
      </div>

      <div className="space-y-3 border-t border-border pt-4">
        {user ? (
          <div className="flex items-center gap-2.5">
            <Avatar name={user.name} size="sm" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-ink">{user.name}</p>
              <p className="text-xs text-muted">{roleLabel}</p>
            </div>
          </div>
        ) : null}

        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[11px] text-muted">
            {formatShortDate(new Date())}
          </span>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => logout()}
            className="px-2 py-1 text-xs"
          >
            <LogOut className="h-3.5 w-3.5" strokeWidth={1.5} />
            Sign out
          </Button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-bg text-ink">
      {/* Desktop sidebar */}
      <aside className="hidden print:hidden lg:fixed lg:inset-y-0 lg:left-0 lg:block lg:w-60 lg:border-r lg:border-border">
        {sidebarContent}
      </aside>

      {/* Mobile drawer */}
      {mobileMenuOpen ? (
        <div className="fixed inset-0 z-40 flex print:hidden lg:hidden">
          <div
            className="fixed inset-0 bg-ink/30"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-50 w-64 border-r border-border bg-surface">
            {sidebarContent}
          </aside>
        </div>
      ) : null}

      {/* Main content */}
      <div className="lg:pl-60 print:pl-0">
        <header className="flex items-center justify-between border-b border-border bg-surface px-4 py-3 print:hidden sm:px-6 lg:hidden">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded border border-border p-1.5 text-ink"
              aria-label="Open navigation"
            >
              <Menu className="h-4 w-4" strokeWidth={1.5} />
            </button>
            <span className="font-display text-base font-semibold text-ink">
              MediCare
            </span>
          </div>
          <span className="font-mono text-xs text-muted">
            {formatShortDate(new Date())}
          </span>
        </header>

        <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
