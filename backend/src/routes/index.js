import { Router } from 'express';
import adminRoutes from './admin.routes.js';
import appointmentRoutes from './appointment.routes.js';
import authRoutes from './auth.routes.js';
import dashboardRoutes from './dashboard.routes.js';
import doctorRoutes from './doctor.routes.js';
import doctorQueueRoutes from './doctorQueue.routes.js';
import healthRoutes from './health.routes.js';
import labBookingRoutes from './labBooking.routes.js';
import labTestRoutes from './labTest.routes.js';
import medicineRoutes from './medicine.routes.js';
import orderRoutes from './order.routes.js';
import prescriptionRoutes from './prescription.routes.js';
import profileRoutes from './profile.routes.js';

const router = Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/profile', profileRoutes);
router.use('/doctors', doctorRoutes);
router.use('/doctor', doctorQueueRoutes);
router.use('/appointments', appointmentRoutes);
router.use('/prescriptions', prescriptionRoutes);
router.use('/medicines', medicineRoutes);
router.use('/orders', orderRoutes);
router.use('/lab-tests', labTestRoutes);
router.use('/lab-bookings', labBookingRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/admin', adminRoutes);

export default router;
