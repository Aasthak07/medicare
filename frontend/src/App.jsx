import { Navigate, Route, Routes } from 'react-router-dom';
import { getDashboardPathForRole, useAuth } from './context/AuthContext.jsx';
import { ProtectedRoute } from './components/auth/ProtectedRoute.jsx';
import { AppShell } from './components/layout/AppShell.jsx';
import { LoginPage } from './pages/LoginPage.jsx';
import { NotFoundPage } from './pages/NotFoundPage.jsx';
import { ProfilePage } from './pages/ProfilePage.jsx';
import { RegisterPage } from './pages/RegisterPage.jsx';
import { WorkspaceSectionPage } from './pages/WorkspaceSectionPage.jsx';
import { AdminDashboardPage } from './pages/dashboards/AdminDashboardPage.jsx';
import { DoctorDashboardPage } from './pages/dashboards/DoctorDashboardPage.jsx';
import { PatientDashboardPage } from './pages/dashboards/PatientDashboardPage.jsx';
import { PharmacistDashboardPage } from './pages/dashboards/PharmacistDashboardPage.jsx';
import { DoctorAppointmentsPage } from './pages/doctor/DoctorAppointmentsPage.jsx';
import { DoctorPatientsPage } from './pages/doctor/DoctorPatientsPage.jsx';
import { DoctorPrescriptionsPage } from './pages/doctor/DoctorPrescriptionsPage.jsx';
import { DoctorQueuePage } from './pages/doctor/DoctorQueuePage.jsx';
import { DoctorDetailPage } from './pages/patient/DoctorDetailPage.jsx';
import { FindDoctorsPage } from './pages/patient/FindDoctorsPage.jsx';
import { LabTestsPage } from './pages/patient/LabTestsPage.jsx';
import { MyAppointmentsPage } from './pages/patient/MyAppointmentsPage.jsx';
import { MyPrescriptionsPage } from './pages/patient/MyPrescriptionsPage.jsx';
import { PharmacyPage } from './pages/patient/PharmacyPage.jsx';
import { CardSkeleton } from './components/ui/Skeleton.jsx';

function RootRedirect() {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <div className="grid gap-4 sm:grid-cols-3">
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
        </div>
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={getDashboardPathForRole(user.role)} replace />;
}

function ProtectedShell({ allowedRoles, children }) {
  return (
    <ProtectedRoute allowedRoles={allowedRoles}>
      <AppShell>{children}</AppShell>
    </ProtectedRoute>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<RootRedirect />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      {/* Shared authenticated profile */}
      <Route
        path="/profile"
        element={
          <ProtectedShell allowedRoles={['PATIENT', 'DOCTOR', 'PHARMACIST', 'ADMIN']}>
            <ProfilePage />
          </ProtectedShell>
        }
      />

      {/* Patient routes */}
      <Route
        path="/patient"
        element={
          <ProtectedShell allowedRoles={['PATIENT']}>
            <PatientDashboardPage />
          </ProtectedShell>
        }
      />
      <Route
        path="/patient/doctors"
        element={
          <ProtectedShell allowedRoles={['PATIENT']}>
            <FindDoctorsPage />
          </ProtectedShell>
        }
      />
      <Route
        path="/patient/doctors/:id"
        element={
          <ProtectedShell allowedRoles={['PATIENT']}>
            <DoctorDetailPage />
          </ProtectedShell>
        }
      />
      <Route
        path="/patient/appointments"
        element={
          <ProtectedShell allowedRoles={['PATIENT']}>
            <MyAppointmentsPage />
          </ProtectedShell>
        }
      />
      <Route
        path="/patient/prescriptions"
        element={
          <ProtectedShell allowedRoles={['PATIENT']}>
            <MyPrescriptionsPage />
          </ProtectedShell>
        }
      />
      <Route
        path="/patient/prescriptions/:id"
        element={
          <ProtectedShell allowedRoles={['PATIENT']}>
            <MyPrescriptionsPage />
          </ProtectedShell>
        }
      />
      <Route
        path="/patient/pharmacy"
        element={
          <ProtectedShell allowedRoles={['PATIENT']}>
            <PharmacyPage />
          </ProtectedShell>
        }
      />
      <Route
        path="/patient/labs"
        element={
          <ProtectedShell allowedRoles={['PATIENT']}>
            <LabTestsPage />
          </ProtectedShell>
        }
      />

      {/* Doctor routes */}
      <Route
        path="/doctor"
        element={
          <ProtectedShell allowedRoles={['DOCTOR']}>
            <DoctorDashboardPage />
          </ProtectedShell>
        }
      />
      <Route
        path="/doctor/queue"
        element={
          <ProtectedShell allowedRoles={['DOCTOR']}>
            <DoctorQueuePage />
          </ProtectedShell>
        }
      />
      <Route
        path="/doctor/appointments"
        element={
          <ProtectedShell allowedRoles={['DOCTOR']}>
            <DoctorAppointmentsPage />
          </ProtectedShell>
        }
      />
      <Route
        path="/doctor/prescriptions"
        element={
          <ProtectedShell allowedRoles={['DOCTOR']}>
            <DoctorPrescriptionsPage />
          </ProtectedShell>
        }
      />
      <Route
        path="/doctor/patients"
        element={
          <ProtectedShell allowedRoles={['DOCTOR']}>
            <DoctorPatientsPage />
          </ProtectedShell>
        }
      />

      {/* Pharmacist routes */}
      <Route
        path="/pharmacist"
        element={
          <ProtectedShell allowedRoles={['PHARMACIST']}>
            <PharmacistDashboardPage />
          </ProtectedShell>
        }
      />
      <Route
        path="/pharmacist/inventory"
        element={
          <ProtectedShell allowedRoles={['PHARMACIST']}>
            <WorkspaceSectionPage
              title="Inventory"
              description="Manage medicine catalog, stock counts, and expiry alerts."
            />
          </ProtectedShell>
        }
      />
      <Route
        path="/pharmacist/orders"
        element={
          <ProtectedShell allowedRoles={['PHARMACIST']}>
            <WorkspaceSectionPage
              title="Orders"
              description="Fulfill pending pharmacy orders or cancel with automatic stock restoration."
            />
          </ProtectedShell>
        }
      />
      <Route
        path="/pharmacist/labs"
        element={
          <ProtectedShell allowedRoles={['PHARMACIST']}>
            <WorkspaceSectionPage
              title="Lab samples"
              description="Update sample collection status and upload final PDF diagnostic reports."
            />
          </ProtectedShell>
        }
      />

      {/* Admin routes */}
      <Route
        path="/admin"
        element={
          <ProtectedShell allowedRoles={['ADMIN']}>
            <AdminDashboardPage />
          </ProtectedShell>
        }
      />
      <Route
        path="/admin/doctors"
        element={
          <ProtectedShell allowedRoles={['ADMIN']}>
            <WorkspaceSectionPage
              title="Doctors"
              description="Onboard doctors, update practice schedules, and manage active status."
            />
          </ProtectedShell>
        }
      />
      <Route
        path="/admin/patients"
        element={
          <ProtectedShell allowedRoles={['ADMIN']}>
            <WorkspaceSectionPage
              title="Patients"
              description="Manage registered patient accounts and health records."
            />
          </ProtectedShell>
        }
      />
      <Route
        path="/admin/appointments"
        element={
          <ProtectedShell allowedRoles={['ADMIN']}>
            <WorkspaceSectionPage
              title="Appointments"
              description="Monitor clinic bookings and export appointment CSV reports."
            />
          </ProtectedShell>
        }
      />
      <Route
        path="/admin/pharmacy"
        element={
          <ProtectedShell allowedRoles={['ADMIN']}>
            <WorkspaceSectionPage
              title="Pharmacy"
              description="Oversee medicine stock, orders, and CSV exports."
            />
          </ProtectedShell>
        }
      />
      <Route
        path="/admin/labs"
        element={
          <ProtectedShell allowedRoles={['ADMIN']}>
            <WorkspaceSectionPage
              title="Lab reports"
              description="Track diagnostic bookings and uploaded PDF reports."
            />
          </ProtectedShell>
        }
      />

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
