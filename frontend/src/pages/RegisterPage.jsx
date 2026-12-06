import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Stethoscope } from 'lucide-react';
import { getDashboardPathForRole, useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { getApiErrorMessage } from '../lib/api.js';
import { Button } from '../components/ui/Button.jsx';
import { InlineError } from '../components/ui/InlineError.jsx';
import { Input } from '../components/ui/Input.jsx';

export function RegisterPage() {
  const { user, register: registerPatient } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [serverError, setServerError] = useState('');

  const {
    register,
    watch,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      name: '',
      email: '',
      phone: '',
      password: '',
      confirmPassword: '',
    },
  });

  if (user) {
    return <Navigate to={getDashboardPathForRole(user.role)} replace />;
  }

  const passwordValue = watch('password');

  const onSubmit = async ({ name, email, phone, password }) => {
    setServerError('');
    try {
      const createdUser = await registerPatient({ name, email, phone, password });
      toast.success('Patient account created.');
      navigate(getDashboardPathForRole(createdUser.role), { replace: true });
    } catch (err) {
      setServerError(getApiErrorMessage(err, 'Registration failed.'));
    }
  };

  return (
    <div className="min-h-screen bg-bg px-4 py-8 text-left sm:px-6 lg:flex lg:items-center lg:justify-center lg:py-12">
      <div className="mx-auto w-full max-w-lg rounded border border-border bg-surface p-6 sm:p-8">
        <div className="flex items-center gap-2.5 border-b border-border pb-4">
          <div className="flex h-8 w-8 items-center justify-center rounded border border-border bg-bg text-primary">
            <Stethoscope className="h-4 w-4" strokeWidth={1.5} />
          </div>
          <div>
            <p className="font-display text-base font-semibold text-ink">
              MediCare
            </p>
            <p className="text-xs text-muted">Patient registration</p>
          </div>
        </div>

        <h1 className="mt-5 text-2xl font-medium text-ink">
          Create your patient account
        </h1>
        <p className="mt-1 text-sm text-muted">
          Book consultations, view prescriptions, order medicines, and track lab
          reports. Staff accounts are provisioned by administrators.
        </p>

        <form
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="mt-6 space-y-4"
        >
          <InlineError message={serverError} />

          <Input
            label="Full name"
            autoComplete="name"
            placeholder="Priya Sharma"
            error={errors.name?.message}
            {...register('name', {
              required: 'Full name is required.',
              minLength: {
                value: 2,
                message: 'Name must be at least 2 characters.',
              },
            })}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Email address"
              type="email"
              autoComplete="email"
              placeholder="priya@example.in"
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
              label="Mobile number"
              type="tel"
              inputMode="numeric"
              placeholder="9876543210"
              hint="10-digit Indian mobile number"
              error={errors.phone?.message}
              {...register('phone', {
                required: 'Mobile number is required.',
                pattern: {
                  value: /^\d{10}$/,
                  message: 'Enter a 10-digit phone number.',
                },
              })}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Password"
              type="password"
              autoComplete="new-password"
              placeholder="Minimum 6 characters"
              error={errors.password?.message}
              {...register('password', {
                required: 'Password is required.',
                minLength: {
                  value: 6,
                  message: 'Password must be at least 6 characters.',
                },
              })}
            />

            <Input
              label="Confirm password"
              type="password"
              autoComplete="new-password"
              placeholder="Re-enter password"
              error={errors.confirmPassword?.message}
              {...register('confirmPassword', {
                required: 'Please confirm your password.',
                validate: (val) =>
                  val === passwordValue || 'Passwords do not match.',
              })}
            />
          </div>

          <Button
            type="submit"
            loading={isSubmitting}
            className="w-full"
            size="lg"
          >
            Create patient account
          </Button>
        </form>

        <div className="mt-6 border-t border-border pt-4 text-sm text-muted">
          Already registered?{' '}
          <Link to="/login" className="font-medium text-primary hover:underline">
            Sign in instead
          </Link>
        </div>
      </div>
    </div>
  );
}
