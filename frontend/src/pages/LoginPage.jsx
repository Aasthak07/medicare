import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import {
  Building2,
  Pill,
  Stethoscope,
  User,
  UserCheck,
} from 'lucide-react';
import { getDashboardPathForRole, useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { getApiErrorMessage } from '../lib/api.js';
import { Button } from '../components/ui/Button.jsx';
import { InlineError } from '../components/ui/InlineError.jsx';
import { Input } from '../components/ui/Input.jsx';

const ROLE_OPTIONS = [
  {
    key: 'PATIENT',
    label: 'Patient',
    subtitle: 'Appointments, prescriptions, pharmacy orders, and lab reports.',
    icon: User,
  },
  {
    key: 'DOCTOR',
    label: 'Doctor',
    subtitle: 'Daily consultation queue, clinical notes, and prescriptions.',
    icon: UserCheck,
  },
  {
    key: 'PHARMACIST',
    label: 'Pharmacist',
    subtitle: 'Medicine stock, expiry monitoring, and order dispatch.',
    icon: Pill,
  },
  {
    key: 'ADMIN',
    label: 'Administrator',
    subtitle: 'Clinic operations, staff onboarding, and financial reporting.',
    icon: Building2,
  },
];

export function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();

  const [selectedRole, setSelectedRole] = useState(ROLE_OPTIONS[0]);
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      email: '',
      password: '',
    },
  });

  if (user) {
    return <Navigate to={getDashboardPathForRole(user.role)} replace />;
  }

  const onSubmit = async (values) => {
    setServerError('');
    try {
      const signedInUser = await login(values);
      toast.success(`Signed in as ${signedInUser.name}`);
      const target =
        location.state?.from?.pathname &&
        location.state.from.pathname !== '/login'
          ? location.state.from.pathname
          : getDashboardPathForRole(signedInUser.role);
      navigate(target, { replace: true });
    } catch (err) {
      setServerError(getApiErrorMessage(err, 'Invalid email or password.'));
    }
  };

  return (
    <div className="min-h-screen bg-bg px-4 py-8 text-left sm:px-6 lg:flex lg:items-center lg:justify-center lg:py-12">
      <div className="mx-auto grid w-full max-w-5xl overflow-hidden rounded border border-border bg-surface lg:grid-cols-12">
        {/* Left panel: role selection */}
        <section className="flex flex-col justify-between border-b border-border bg-bg/60 p-6 sm:p-8 lg:col-span-5 lg:border-b-0 lg:border-r">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded border border-border bg-surface text-primary">
                <Stethoscope className="h-4 w-4" strokeWidth={1.5} />
              </div>
              <span className="font-display text-lg font-semibold text-ink">
                MediCare
              </span>
            </div>

            <h1 className="mt-6 text-2xl font-medium tracking-tight text-ink">
              Clinical &amp; pharmacy portal
            </h1>
            <p className="mt-2 text-sm text-muted">
              Choose your workspace role to continue, then sign in with your
              registered account credentials.
            </p>

            <div className="mt-6 space-y-2" role="radiogroup" aria-label="Workspace role">
              {ROLE_OPTIONS.map((role) => {
                const Icon = role.icon;
                const active = selectedRole.key === role.key;
                return (
                  <button
                    key={role.key}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setSelectedRole(role)}
                    className={`flex w-full items-start gap-3 rounded border p-3 text-left transition-colors ${
                      active
                        ? 'border-primary bg-surface'
                        : 'border-border bg-surface/60 hover:border-ink/30'
                    }`}
                  >
                    <div
                      className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded border ${
                        active
                          ? 'border-primary/30 bg-bg text-primary'
                          : 'border-border bg-bg text-muted'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" strokeWidth={1.5} />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-ink">{role.label}</p>
                      <p className="mt-0.5 text-xs text-muted">{role.subtitle}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <p className="mt-6 text-xs text-muted">
            Access is enforced server-side by your account role.
          </p>
        </section>

        {/* Right panel: login form */}
        <section className="flex flex-col justify-center p-6 sm:p-8 lg:col-span-7 lg:p-10">
          <div className="mx-auto w-full max-w-md">
            <div className="inline-flex items-center rounded border border-border bg-bg px-2.5 py-1 text-xs font-medium text-primary">
              Signing in as {selectedRole.label}
            </div>
            <h2 className="mt-3 text-2xl font-medium text-ink">
              Sign in to your account
            </h2>
            <p className="mt-1 text-sm text-muted">
              Enter your email address and password to open your workspace.
            </p>

            <form
              onSubmit={handleSubmit(onSubmit)}
              noValidate
              className="mt-6 space-y-4"
            >
              <InlineError message={serverError} />

              <Input
                label="Email address"
                type="email"
                autoComplete="email"
                placeholder="name@medicare.in"
                error={errors.email?.message}
                {...register('email', {
                  required: 'Email address is required.',
                  pattern: {
                    value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                    message: 'Enter a valid email address.',
                  },
                })}
              />

              <Input
                label="Password"
                type="password"
                autoComplete="current-password"
                placeholder="Enter your password"
                error={errors.password?.message}
                {...register('password', {
                  required: 'Password is required.',
                })}
              />

              <Button
                type="submit"
                loading={isSubmitting}
                className="w-full"
                size="lg"
              >
                Continue as {selectedRole.label}
              </Button>
            </form>

            <div className="mt-6 border-t border-border pt-4 text-sm text-muted">
              New patient at MediCare?{' '}
              <Link
                to="/register"
                className="font-medium text-primary hover:underline"
              >
                Create a patient account
              </Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
