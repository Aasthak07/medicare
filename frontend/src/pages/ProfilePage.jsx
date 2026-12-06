import { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { api, getApiErrorMessage } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { DoctorTimingsFields } from '../components/doctor/DoctorTimingsFields.jsx';
import { Avatar } from '../components/ui/Avatar.jsx';
import { Badge } from '../components/ui/Badge.jsx';
import { Button } from '../components/ui/Button.jsx';
import { InlineError } from '../components/ui/InlineError.jsx';
import { Input } from '../components/ui/Input.jsx';
import { Select } from '../components/ui/Select.jsx';
import { CardSkeleton } from '../components/ui/Skeleton.jsx';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map(
  (bg) => ({ value: bg, label: bg })
);

export function ProfilePage() {
  const { setUser } = useAuth();
  const toast = useToast();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [saveError, setSaveError] = useState('');
  const [pwError, setPwError] = useState('');
  const [doctorTimings, setDoctorTimings] = useState({
    days: ['MON', 'TUE', 'WED', 'THU', 'FRI'],
    start: '10:00',
    end: '17:00',
    slotMinutes: 30,
    breakStart: '13:00',
    breakEnd: '14:00',
  });

  const profileForm = useForm();
  const passwordForm = useForm({
    defaultValues: { currentPassword: '', newPassword: '' },
  });

  const fetchProfile = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const { data } = await api.get('/profile');
      const u = data.user;
      setProfile(u);
      setUser(u);

      profileForm.reset({
        name: u.name || '',
        phone: (u.phone || '').replace(/\D/g, '').slice(-10),
        age: u.patientProfile?.age ?? '',
        gender: u.patientProfile?.gender || '',
        bloodGroup: u.patientProfile?.bloodGroup || '',
        address: u.patientProfile?.address || '',
        allergies: u.patientProfile?.allergies || '',
        emergencyContact: u.patientProfile?.emergencyContact || '',
        specialization: u.doctorProfile?.specialization || '',
        qualifications: u.doctorProfile?.qualifications || '',
        experienceYears: u.doctorProfile?.experienceYears ?? '',
        consultationFee: u.doctorProfile?.consultationFee ?? '',
        bio: u.doctorProfile?.bio || '',
        isAvailable: u.doctorProfile?.isAvailable ?? true,
      });
      if (u.doctorProfile?.timings) {
        setDoctorTimings({
          days: u.doctorProfile.timings.days || ['MON', 'TUE', 'WED', 'THU', 'FRI'],
          start: u.doctorProfile.timings.start || '10:00',
          end: u.doctorProfile.timings.end || '17:00',
          slotMinutes: u.doctorProfile.timings.slotMinutes ?? 30,
          breakStart: u.doctorProfile.timings.breakStart || '',
          breakEnd: u.doctorProfile.timings.breakEnd || '',
        });
      }
    } catch (err) {
      setLoadError(getApiErrorMessage(err, 'Failed to load profile.'));
    } finally {
      setLoading(false);
    }
  }, [profileForm, setUser]);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  const onSaveProfile = async (values) => {
    setSaveError('');
    const payload = {
      name: values.name,
      phone: values.phone,
    };

    if (profile.role === 'PATIENT') {
      if (values.age !== '') payload.age = Number(values.age);
      if (values.gender) payload.gender = values.gender;
      if (values.bloodGroup) payload.bloodGroup = values.bloodGroup;
      if (values.address !== undefined) payload.address = values.address;
      if (values.allergies !== undefined) payload.allergies = values.allergies;
      if (values.emergencyContact !== undefined) {
        payload.emergencyContact = values.emergencyContact;
      }
    }

    if (profile.role === 'DOCTOR') {
      if (!doctorTimings.days || doctorTimings.days.length === 0) {
        setSaveError('Select at least one working day.');
        return;
      }
      const cleanTimings = {
        days: doctorTimings.days,
        start: doctorTimings.start,
        end: doctorTimings.end,
        slotMinutes: Number(doctorTimings.slotMinutes),
      };
      if (doctorTimings.breakStart && doctorTimings.breakEnd) {
        cleanTimings.breakStart = doctorTimings.breakStart;
        cleanTimings.breakEnd = doctorTimings.breakEnd;
      }
      payload.specialization = values.specialization;
      payload.qualifications = values.qualifications;
      payload.experienceYears = Number(values.experienceYears);
      payload.consultationFee = Number(values.consultationFee);
      payload.bio = values.bio;
      payload.isAvailable = Boolean(values.isAvailable);
      payload.timings = cleanTimings;
    }

    try {
      const { data } = await api.put('/profile', payload);
      setProfile(data.user);
      setUser(data.user);
      toast.success('Profile updated.');
    } catch (err) {
      setSaveError(getApiErrorMessage(err, 'Could not update profile.'));
    }
  };

  const onChangePassword = async (values) => {
    setPwError('');
    try {
      const { data } = await api.put('/auth/change-password', values);
      passwordForm.reset();
      toast.success(data.message || 'Password updated.');
    } catch (err) {
      setPwError(getApiErrorMessage(err, 'Could not update password.'));
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <CardSkeleton />
        <CardSkeleton />
      </div>
    );
  }

  if (loadError) {
    return <InlineError message={loadError} onRetry={fetchProfile} />;
  }

  return (
    <section className="space-y-6 text-left">
      <div className="flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3.5">
          <Avatar name={profile.name} size="lg" />
          <div>
            <h1 className="text-2xl font-medium text-ink">{profile.name}</h1>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs text-muted">{profile.email}</span>
              <Badge status={profile.isActive ? 'ACTIVE' : 'INACTIVE'} />
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <form
          onSubmit={profileForm.handleSubmit(onSaveProfile)}
          noValidate
          className="space-y-4 rounded border border-border bg-surface p-5 lg:col-span-7"
        >
          <h2 className="text-lg font-medium text-ink">Account details</h2>
          <InlineError message={saveError} />

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Full name"
              error={profileForm.formState.errors.name?.message}
              {...profileForm.register('name', {
                required: 'Name is required.',
                minLength: { value: 2, message: 'At least 2 characters.' },
              })}
            />
            <Input
              label="Mobile number"
              placeholder="9876543210"
              error={profileForm.formState.errors.phone?.message}
              {...profileForm.register('phone', {
                required: 'Phone is required.',
                pattern: {
                  value: /^\d{10}$/,
                  message: 'Must be exactly 10 digits.',
                },
              })}
            />
          </div>

          {profile.role === 'PATIENT' ? (
            <div className="space-y-4 border-t border-border pt-4">
              <h3 className="text-base font-medium text-ink">Patient health record</h3>
              <div className="grid gap-4 sm:grid-cols-3">
                <Input
                  label="Age"
                  type="number"
                  {...profileForm.register('age')}
                />
                <Input label="Gender" {...profileForm.register('gender')} />
                <Select
                  label="Blood group"
                  placeholder="Select"
                  options={BLOOD_GROUPS}
                  {...profileForm.register('bloodGroup')}
                />
              </div>
              <Input label="Address" {...profileForm.register('address')} />
              <div className="grid gap-4 sm:grid-cols-2">
                <Input label="Allergies" {...profileForm.register('allergies')} />
                <Input
                  label="Emergency contact"
                  {...profileForm.register('emergencyContact')}
                />
              </div>
            </div>
          ) : null}

          {profile.role === 'DOCTOR' ? (
            <div className="space-y-4 border-t border-border pt-4">
              <h3 className="text-base font-medium text-ink">Practice settings</h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Specialization"
                  {...profileForm.register('specialization', {
                    required: 'Specialization is required.',
                  })}
                />
                <Input
                  label="Qualifications"
                  {...profileForm.register('qualifications', {
                    required: 'Qualifications are required.',
                  })}
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Experience (years)"
                  type="number"
                  {...profileForm.register('experienceYears')}
                />
                <Input
                  label="Consultation fee (INR)"
                  type="number"
                  {...profileForm.register('consultationFee')}
                />
              </div>
              <Input label="Clinical bio" {...profileForm.register('bio')} />
              <DoctorTimingsFields
                timings={doctorTimings}
                onChange={setDoctorTimings}
              />
              <label className="flex items-center gap-2 text-sm text-ink">
                <input
                  type="checkbox"
                  className="h-4 w-4 rounded border-border text-primary"
                  {...profileForm.register('isAvailable')}
                />
                Accepting new outpatient bookings
              </label>
            </div>
          ) : null}

          <div className="pt-2">
            <Button
              type="submit"
              loading={profileForm.formState.isSubmitting}
            >
              Save changes
            </Button>
          </div>
        </form>

        <form
          onSubmit={passwordForm.handleSubmit(onChangePassword)}
          noValidate
          className="space-y-4 self-start rounded border border-border bg-surface p-5 lg:col-span-5"
        >
          <h2 className="text-lg font-medium text-ink">Change password</h2>
          <InlineError message={pwError} />

          <Input
            label="Current password"
            type="password"
            error={passwordForm.formState.errors.currentPassword?.message}
            {...passwordForm.register('currentPassword', {
              required: 'Current password is required.',
            })}
          />
          <Input
            label="New password"
            type="password"
            error={passwordForm.formState.errors.newPassword?.message}
            {...passwordForm.register('newPassword', {
              required: 'New password is required.',
              minLength: {
                value: 6,
                message: 'Password must be at least 6 characters.',
              },
            })}
          />
          <Button
            type="submit"
            variant="secondary"
            loading={passwordForm.formState.isSubmitting}
          >
            Update password
          </Button>
        </form>
      </div>
    </section>
  );
}
