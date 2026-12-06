import 'dotenv/config';
import bcrypt from 'bcrypt';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

function relativeDate(daysOffset) {
  const now = new Date();
  return new Date(
    Date.UTC(now.getFullYear(), now.getMonth(), now.getDate() + daysOffset)
  );
}

function timeSlot(hhmm) {
  const [hours, minutes] = hhmm.split(':').map(Number);
  return new Date(Date.UTC(1970, 0, 1, hours, minutes, 0));
}

const DEFAULT_TIMINGS = {
  days: ['MON', 'TUE', 'WED', 'THU', 'FRI'],
  start: '10:00',
  end: '17:00',
  slotMinutes: 30,
  breakStart: '13:00',
  breakEnd: '14:00',
};

const SIX_DAY_TIMINGS = {
  days: ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'],
  start: '10:00',
  end: '17:00',
  slotMinutes: 30,
  breakStart: '13:00',
  breakEnd: '14:00',
};

async function main() {
  console.log('Seeding MediCare database...');

  const [adminHash, doctorHash, patientHash, pharmaHash] = await Promise.all([
    bcrypt.hash('admin123', 10),
    bcrypt.hash('doctor123', 10),
    bcrypt.hash('patient123', 10),
    bcrypt.hash('pharma123', 10),
  ]);

  await prisma.$transaction(async (tx) => {
    // Clear existing records in reverse dependency order for repeatable seeding
    await tx.review.deleteMany();
    await tx.labBooking.deleteMany();
    await tx.orderItem.deleteMany();
    await tx.order.deleteMany();
    await tx.prescriptionItem.deleteMany();
    await tx.prescription.deleteMany();
    await tx.appointment.deleteMany();
    await tx.labTest.deleteMany();
    await tx.medicine.deleteMany();
    await tx.doctor.deleteMany();
    await tx.patient.deleteMany();
    await tx.user.deleteMany();

    // 1. Core staff users (Admin & Pharmacist)
    await tx.user.createMany({
      data: [
        {
          name: 'Rajeshwari Menon',
          email: 'admin@medicare.in',
          passwordHash: adminHash,
          phone: '+91-9845011001',
          role: 'ADMIN',
        },
        {
          name: 'Karthik Subramanian',
          email: 'pharma@medicare.in',
          passwordHash: pharmaHash,
          phone: '+91-9845011002',
          role: 'PHARMACIST',
        },
      ],
    });

    // 2. Doctors (6 specializations)
    const doctorSeeds = [
      {
        name: 'Dr. Arvind Rao',
        email: 'dr.rao@medicare.in',
        phone: '+91-9845022001',
        specialization: 'Cardiologist',
        qualifications: 'MBBS, MD (General Medicine), DM (Cardiology)',
        experienceYears: 16,
        consultationFee: '900.00',
        bio: 'Senior interventional cardiologist focusing on preventive cardiac care, hypertension management, and lipid disorders.',
        timings: DEFAULT_TIMINGS,
      },
      {
        name: 'Dr. Meera Nair',
        email: 'dr.nair@medicare.in',
        phone: '+91-9845022002',
        specialization: 'Dermatologist',
        qualifications: 'MBBS, MD (Dermatology, Venereology & Leprology)',
        experienceYears: 9,
        consultationFee: '650.00',
        bio: 'Clinical dermatologist treating eczema, acne, autoimmune skin conditions, and pediatric dermatology.',
        timings: DEFAULT_TIMINGS,
      },
      {
        name: 'Dr. Rohan Deshmukh',
        email: 'dr.deshmukh@medicare.in',
        phone: '+91-9845022003',
        specialization: 'Pediatrician',
        qualifications: 'MBBS, MD (Pediatrics), IAP Fellowship',
        experienceYears: 11,
        consultationFee: '600.00',
        bio: 'Pediatric specialist covering newborn follow-ups, childhood immunization schedules, and respiratory infections.',
        timings: SIX_DAY_TIMINGS,
      },
      {
        name: 'Dr. Kavita Iyer',
        email: 'dr.iyer@medicare.in',
        phone: '+91-9845022004',
        specialization: 'Orthopedic',
        qualifications: 'MBBS, MS (Orthopedics)',
        experienceYears: 14,
        consultationFee: '850.00',
        bio: 'Orthopedic consultant specializing in joint preservation, sports injuries, and degenerative spine care.',
        timings: DEFAULT_TIMINGS,
      },
      {
        name: 'Dr. Siddharth Verma',
        email: 'dr.verma@medicare.in',
        phone: '+91-9845022005',
        specialization: 'General Physician',
        qualifications: 'MBBS, MD (Internal Medicine)',
        experienceYears: 8,
        consultationFee: '500.00',
        bio: 'Primary care internist managing fever workups, diabetes titration, thyroid care, and chronic lifestyle conditions.',
        timings: SIX_DAY_TIMINGS,
      },
      {
        name: 'Dr. Ananya Sen',
        email: 'dr.sen@medicare.in',
        phone: '+91-9845022006',
        specialization: 'Neurologist',
        qualifications: 'MBBS, MD, DM (Neurology)',
        experienceYears: 12,
        consultationFee: '1000.00',
        bio: 'Consultant neurologist managing chronic migraine, peripheral neuropathy, epilepsy, and stroke rehabilitation.',
        timings: DEFAULT_TIMINGS,
      },
    ];

    const doctors = [];
    for (const d of doctorSeeds) {
      const user = await tx.user.create({
        data: {
          name: d.name,
          email: d.email,
          passwordHash: doctorHash,
          phone: d.phone,
          role: 'DOCTOR',
        },
      });
      const doctor = await tx.doctor.create({
        data: {
          userId: user.id,
          specialization: d.specialization,
          qualifications: d.qualifications,
          experienceYears: d.experienceYears,
          consultationFee: d.consultationFee,
          rating: '0.00',
          bio: d.bio,
          timings: d.timings,
          isAvailable: true,
        },
      });
      doctors.push({ ...doctor, name: user.name, email: user.email });
    }

    // 3. Patients (5 total)
    const patientSeeds = [
      {
        name: 'Priya Sharma',
        email: 'priya@medicare.in',
        phone: '+91-9880133001',
        age: 29,
        gender: 'Female',
        bloodGroup: 'O+',
        address: '42 Indiranagar 2nd Stage, Bengaluru 560038',
        allergies: 'Penicillin',
        emergencyContact: 'Rakesh Sharma (+91-9880133099)',
      },
      {
        name: 'Aarav Kulkarni',
        email: 'aarav@medicare.in',
        phone: '+91-9880133002',
        age: 44,
        gender: 'Male',
        bloodGroup: 'B+',
        address: '18 Kothrud DP Road, Pune 411038',
        allergies: 'None known',
        emergencyContact: 'Nandini Kulkarni (+91-9880133098)',
      },
      {
        name: 'Sneha Reddy',
        email: 'sneha@medicare.in',
        phone: '+91-9880133003',
        age: 34,
        gender: 'Female',
        bloodGroup: 'A+',
        address: '7-1-214 Jubilee Hills, Hyderabad 500033',
        allergies: 'Sulfonamides',
        emergencyContact: 'Vikram Reddy (+91-9880133097)',
      },
      {
        name: 'Vikram Malhotra',
        email: 'vikram@medicare.in',
        phone: '+91-9880133004',
        age: 57,
        gender: 'Male',
        bloodGroup: 'AB+',
        address: 'C-19 Greater Kailash I, New Delhi 110048',
        allergies: 'Ibuprofen sensitivity',
        emergencyContact: 'Sunita Malhotra (+91-9880133096)',
      },
      {
        name: 'Fatima Khan',
        email: 'fatima@medicare.in',
        phone: '+91-9880133005',
        age: 25,
        gender: 'Female',
        bloodGroup: 'O-',
        address: '304 Pali Hill, Bandra West, Mumbai 400050',
        allergies: 'None known',
        emergencyContact: 'Imran Khan (+91-9880133095)',
      },
    ];

    const patients = [];
    for (const p of patientSeeds) {
      const user = await tx.user.create({
        data: {
          name: p.name,
          email: p.email,
          passwordHash: patientHash,
          phone: p.phone,
          role: 'PATIENT',
        },
      });
      const patient = await tx.patient.create({
        data: {
          userId: user.id,
          age: p.age,
          gender: p.gender,
          bloodGroup: p.bloodGroup,
          address: p.address,
          allergies: p.allergies,
          emergencyContact: p.emergencyContact,
        },
      });
      patients.push({ ...patient, name: user.name, email: user.email });
    }

    // 4. Medicines (18 total: includes stock=5, stock=0, and 1 expired)
    const medicineSeeds = [
      {
        name: 'Atorvastatin 20mg',
        category: 'Cardiology',
        description: 'HMG-CoA reductase inhibitor for cholesterol and cardiovascular risk reduction.',
        price: '145.00',
        stock: 5, // Low-stock alert sample
        expiryDate: relativeDate(320),
      },
      {
        name: 'Azithromycin 500mg',
        category: 'Antibiotics',
        description: 'Macrolide antibiotic for bacterial respiratory and skin infections.',
        price: '118.00',
        stock: 0, // Out-of-stock sample
        expiryDate: relativeDate(260),
      },
      {
        name: 'Cefuroxime Axetil 500mg',
        category: 'Antibiotics',
        description: 'Second-generation cephalosporin antibiotic.',
        price: '210.00',
        stock: 18,
        expiryDate: relativeDate(-45), // Expired sample
      },
      {
        name: 'Telmisartan 40mg',
        category: 'Cardiology',
        description: 'Angiotensin II receptor blocker for hypertension.',
        price: '132.00',
        stock: 120,
        expiryDate: relativeDate(400),
      },
      {
        name: 'Amlodipine 5mg',
        category: 'Cardiology',
        description: 'Calcium channel blocker for blood pressure and angina.',
        price: '68.00',
        stock: 140,
        expiryDate: relativeDate(450),
      },
      {
        name: 'Metformin 500mg SR',
        category: 'Endocrinology',
        description: 'Extended-release biguanide for type 2 diabetes mellitus.',
        price: '84.00',
        stock: 165,
        expiryDate: relativeDate(500),
      },
      {
        name: 'Paracetamol 650mg',
        category: 'Analgesics',
        description: 'Antipyretic and analgesic tablets for fever and mild pain.',
        price: '32.00',
        stock: 250,
        expiryDate: relativeDate(540),
      },
      {
        name: 'Pantoprazole 40mg',
        category: 'Gastrointestinal',
        description: 'Proton pump inhibitor for acid reflux and gastritis prophylaxis.',
        price: '96.00',
        stock: 110,
        expiryDate: relativeDate(380),
      },
      {
        name: 'Cetirizine 10mg',
        category: 'Dermatology',
        description: 'Non-sedating antihistamine for urticaria and allergic rhinitis.',
        price: '42.00',
        stock: 95,
        expiryDate: relativeDate(420),
      },
      {
        name: 'Mometasone Furoate Cream 0.1%',
        category: 'Dermatology',
        description: 'Topical corticosteroid for inflammatory dermatoses.',
        price: '175.00',
        stock: 44,
        expiryDate: relativeDate(290),
      },
      {
        name: 'Amoxicillin + Clavulanate 625mg',
        category: 'Antibiotics',
        description: 'Broad-spectrum beta-lactam antibiotic combination.',
        price: '198.00',
        stock: 64,
        expiryDate: relativeDate(310),
      },
      {
        name: 'Montelukast + Levocetirizine',
        category: 'Respiratory',
        description: 'Dual leukotriene antagonist and antihistamine.',
        price: '156.00',
        stock: 72,
        expiryDate: relativeDate(360),
      },
      {
        name: 'Diclofenac + Paracetamol',
        category: 'Orthopedics',
        description: 'Anti-inflammatory analgesic for musculoskeletal pain.',
        price: '78.00',
        stock: 85,
        expiryDate: relativeDate(330),
      },
      {
        name: 'Calcium + Vitamin D3 500mg',
        category: 'Orthopedics',
        description: 'Bone mineral supplement for osteopenia and fracture recovery.',
        price: '164.00',
        stock: 90,
        expiryDate: relativeDate(480),
      },
      {
        name: 'Sumatriptan 50mg',
        category: 'Neurology',
        description: 'Selective serotonin agonist for acute migraine attacks.',
        price: '240.00',
        stock: 36,
        expiryDate: relativeDate(300),
      },
      {
        name: 'Propranolol 40mg',
        category: 'Neurology',
        description: 'Beta-blocker used for migraine prophylaxis and essential tremor.',
        price: '88.00',
        stock: 75,
        expiryDate: relativeDate(410),
      },
      {
        name: 'ORS Electrolyte Sachet',
        category: 'Pediatrics',
        description: 'WHO-formula oral rehydration salts for pediatric and adult hydration.',
        price: '24.00',
        stock: 180,
        expiryDate: relativeDate(600),
      },
      {
        name: 'Zinc Sulfate Syrup 100ml',
        category: 'Pediatrics',
        description: 'Pediatric zinc supplementation for acute diarrhea recovery.',
        price: '65.00',
        stock: 52,
        expiryDate: relativeDate(340),
      },
    ];

    const medicines = [];
    for (const m of medicineSeeds) {
      const med = await tx.medicine.create({ data: m });
      medicines.push(med);
    }
    const medByName = Object.fromEntries(medicines.map((m) => [m.name, m]));

    // 5. Lab Tests (6 total)
    const labTestSeeds = [
      {
        name: 'Complete Blood Count (CBC)',
        description: 'Hemoglobin, WBC differential, platelet count, and RBC indices.',
        price: '450.00',
        turnaroundHours: 6,
      },
      {
        name: 'Lipid Profile',
        description: 'Total cholesterol, LDL, HDL, VLDL, and fasting triglycerides.',
        price: '750.00',
        turnaroundHours: 12,
      },
      {
        name: 'HbA1c (Glycated Hemoglobin)',
        description: 'Three-month average blood glucose indicator.',
        price: '550.00',
        turnaroundHours: 8,
      },
      {
        name: 'Thyroid Profile (T3, T4, TSH)',
        description: 'Quantitative thyroid hormone and TSH immunoassay.',
        price: '850.00',
        turnaroundHours: 12,
      },
      {
        name: 'Liver Function Test (LFT)',
        description: 'Bilirubin, SGOT, SGPT, alkaline phosphatase, and serum albumin.',
        price: '700.00',
        turnaroundHours: 10,
      },
      {
        name: 'Vitamin D (25-Hydroxy)',
        description: 'Serum 25-OH Vitamin D deficiency screening.',
        price: '1200.00',
        turnaroundHours: 24,
      },
    ];

    const labTests = [];
    for (const lt of labTestSeeds) {
      labTests.push(await tx.labTest.create({ data: lt }));
    }

    // 6. Appointments (22 total: 15 COMPLETED, 4 CONFIRMED today, 1 CONFIRMED upcoming, 2 CANCELLED, 1 NO_SHOW -> 23 total)
    // Every non-cancelled (doctorIdx, dateOffset, slot) pair is strictly unique.
    const appointmentSpecs = [
      // Past COMPLETED (15 total: 3 for Dr. Rao, 3 for Dr. Nair, 3 for Dr. Deshmukh, 2 for Dr. Iyer, 2 for Dr. Verma, 2 for Dr. Sen)
      { d: 0, p: 0, dateOffset: -14, slot: '10:00', status: 'COMPLETED', reason: 'Annual blood pressure and ECG follow-up', review: { rating: 5, comment: 'Clear explanation of ECG findings and medication plan.' } },
      { d: 0, p: 1, dateOffset: -10, slot: '11:00', status: 'COMPLETED', reason: 'Elevated LDL cholesterol review', review: { rating: 5, comment: 'Thorough consultation, no rushed answers.' } },
      { d: 0, p: 3, dateOffset: -5, slot: '14:30', status: 'COMPLETED', reason: 'Mild exertional palpitations', review: { rating: 4, comment: 'Very systematic cardiac workup and clear follow-up schedule.' } },

      { d: 1, p: 0, dateOffset: -12, slot: '10:30', status: 'COMPLETED', reason: 'Seasonal contact dermatitis flare-up', review: { rating: 5, comment: 'Topical regimen worked within four days.' } },
      { d: 1, p: 2, dateOffset: -8, slot: '11:30', status: 'COMPLETED', reason: 'Persistent facial acne and pigmentation', review: { rating: 4, comment: 'Practical skincare routine without unnecessary products.' } },
      { d: 1, p: 4, dateOffset: -3, slot: '15:00', status: 'COMPLETED', reason: 'Recurrent scalp itching', review: { rating: 5, comment: 'Listened patiently and adjusted shampoo frequency.' } },

      { d: 2, p: 1, dateOffset: -11, slot: '10:00', status: 'COMPLETED', reason: 'Pediatric viral fever and hydration check', review: { rating: 5, comment: 'Reassuring with children and clear fever instructions.' } },
      { d: 2, p: 2, dateOffset: -7, slot: '12:00', status: 'COMPLETED', reason: 'Routine immunization review', review: { rating: 5, comment: 'On time and answered every vaccination question.' } },
      { d: 2, p: 4, dateOffset: -2, slot: '16:00', status: 'COMPLETED', reason: 'Post-recovery appetite and growth check', review: { rating: 4, comment: 'Helpful dietary advice for recovery.' } },

      { d: 3, p: 3, dateOffset: -13, slot: '11:00', status: 'COMPLETED', reason: 'Right knee stiffness after morning walks', review: { rating: 5, comment: 'Recommended targeted physiotherapy before any imaging.' } },
      { d: 3, p: 1, dateOffset: -6, slot: '15:30', status: 'COMPLETED', reason: 'Lower back strain from desk posture', review: { rating: 4, comment: 'Ergonomic stretches and short analgesic course helped.' } },

      { d: 4, p: 0, dateOffset: -9, slot: '10:00', status: 'COMPLETED', reason: 'Three-day fever and sore throat', review: { rating: 5, comment: 'Accurate diagnosis and minimal medication.' } },
      { d: 4, p: 3, dateOffset: -4, slot: '11:30', status: 'COMPLETED', reason: 'Fasting glucose and HbA1c review', review: { rating: 4, comment: 'Good guidance on meal timing and monitoring.' } },

      { d: 5, p: 2, dateOffset: -15, slot: '14:00', status: 'COMPLETED', reason: 'Frequent migraine episodes with aura', review: { rating: 5, comment: 'Preventive plan cut migraine days significantly.' } },
      { d: 5, p: 4, dateOffset: -5, slot: '16:00', status: 'COMPLETED', reason: 'Tingling sensation in fingertips', review: { rating: 5, comment: 'Detailed neurological exam and clear lab workup.' } },

      // Today's CONFIRMED appointments (4)
      { d: 0, p: 2, dateOffset: 0, slot: '10:30', status: 'CONFIRMED', reason: 'Blood pressure titration check' },
      { d: 1, p: 3, dateOffset: 0, slot: '11:00', status: 'CONFIRMED', reason: 'Dry skin patch evaluation' },
      { d: 4, p: 1, dateOffset: 0, slot: '14:30', status: 'CONFIRMED', reason: 'Routine preventive health check' },
      { d: 5, p: 0, dateOffset: 0, slot: '16:00', status: 'CONFIRMED', reason: 'Tension headache follow-up' },

      // Upcoming CONFIRMED appointment (1)
      { d: 3, p: 0, dateOffset: 2, slot: '10:00', status: 'CONFIRMED', reason: 'Wrist sprain assessment' },

      // CANCELLED appointments (2)
      { d: 2, p: 3, dateOffset: -3, slot: '14:00', status: 'CANCELLED', reason: 'Follow-up consultation (rescheduled by patient)' },
      { d: 4, p: 4, dateOffset: 0, slot: '12:00', status: 'CANCELLED', reason: 'General checkup (cancelled due to travel)' },

      // NO_SHOW appointment (1)
      { d: 1, p: 1, dateOffset: -4, slot: '16:30', status: 'NO_SHOW', reason: 'Follow-up dermatology review' },
    ];

    const createdAppointments = [];
    for (const spec of appointmentSpecs) {
      const appt = await tx.appointment.create({
        data: {
          patientId: patients[spec.p].id,
          doctorId: doctors[spec.d].id,
          appointmentDate: relativeDate(spec.dateOffset),
          slotTime: timeSlot(spec.slot),
          reason: spec.reason,
          status: spec.status,
        },
      });
      createdAppointments.push({ appt, spec });
    }

    // 7. Reviews (15 total, 2-3 per doctor on completed appointments) & recalculate doctor ratings
    const doctorRatingBuckets = new Map();
    for (const { appt, spec } of createdAppointments) {
      if (!spec.review) continue;
      await tx.review.create({
        data: {
          doctorId: appt.doctorId,
          patientId: appt.patientId,
          appointmentId: appt.id,
          rating: spec.review.rating,
          comment: spec.review.comment,
        },
      });
      const list = doctorRatingBuckets.get(appt.doctorId) || [];
      list.push(spec.review.rating);
      doctorRatingBuckets.set(appt.doctorId, list);
    }

    for (const [doctorId, ratings] of doctorRatingBuckets.entries()) {
      const avg = ratings.reduce((sum, r) => sum + r, 0) / ratings.length;
      await tx.doctor.update({
        where: { id: doctorId },
        data: { rating: avg.toFixed(2) },
      });
    }

    // 8. Prescriptions (4 prescriptions on completed appointments, each with 2-4 items)
    const prescriptionPlans = [
      {
        apptIndex: 0, // Dr. Rao -> Priya
        notes: 'Continue low-sodium diet, brisk walk 30 mins daily, repeat lipid panel in 8 weeks.',
        items: [
          { med: 'Telmisartan 40mg', dose: '40mg', frequency: 'Once daily (morning)', duration: '30 days', quantity: 30 },
          { med: 'Atorvastatin 20mg', dose: '20mg', frequency: 'Once daily (night)', duration: '30 days', quantity: 30 },
        ],
      },
      {
        apptIndex: 3, // Dr. Nair -> Priya
        notes: 'Apply thin layer over affected forearm patches at bedtime. Avoid fragranced soaps.',
        items: [
          { med: 'Mometasone Furoate Cream 0.1%', dose: 'Topical thin film', frequency: 'Once daily at night', duration: '14 days', quantity: 1 },
          { med: 'Cetirizine 10mg', dose: '10mg', frequency: 'Once daily after dinner', duration: '10 days', quantity: 10 },
          { med: 'Pantoprazole 40mg', dose: '40mg', frequency: 'Once daily before breakfast', duration: '10 days', quantity: 10 },
        ],
      },
      {
        apptIndex: 11, // Dr. Verma -> Priya
        notes: 'Maintain oral hydration and rest. Return if fever persists beyond 72 hours.',
        items: [
          { med: 'Amoxicillin + Clavulanate 625mg', dose: '625mg', frequency: 'Twice daily after meals', duration: '5 days', quantity: 10 },
          { med: 'Paracetamol 650mg', dose: '650mg', frequency: 'SOS for fever > 100.4F (max 3/day)', duration: '5 days', quantity: 10 },
          { med: 'Pantoprazole 40mg', dose: '40mg', frequency: 'Once daily before breakfast', duration: '5 days', quantity: 5 },
          { med: 'ORS Electrolyte Sachet', dose: '1 sachet in 1L water', frequency: 'Sip through the day', duration: '3 days', quantity: 3 },
        ],
      },
      {
        apptIndex: 13, // Dr. Sen -> Sneha
        notes: 'Keep headache trigger diary; take Sumatriptan at onset of visual aura.',
        items: [
          { med: 'Propranolol 40mg', dose: '40mg', frequency: 'Once daily', duration: '30 days', quantity: 30 },
          { med: 'Sumatriptan 50mg', dose: '50mg', frequency: 'At migraine onset (max 2/24h)', duration: 'As needed', quantity: 6 },
        ],
      },
    ];

    const createdPrescriptions = [];
    for (const plan of prescriptionPlans) {
      const targetAppt = createdAppointments[plan.apptIndex].appt;
      const rx = await tx.prescription.create({
        data: {
          appointmentId: targetAppt.id,
          doctorId: targetAppt.doctorId,
          patientId: targetAppt.patientId,
          notes: plan.notes,
          items: {
            create: plan.items.map((item) => ({
              medicineId: medByName[item.med].id,
              dose: item.dose,
              frequency: item.frequency,
              duration: item.duration,
              quantity: item.quantity,
            })),
          },
        },
        include: { items: true },
      });
      createdPrescriptions.push(rx);
    }

    // 9. Pharmacy Orders (3 realistic orders)
    const orderSpecs = [
      {
        patientId: createdPrescriptions[1].patientId,
        prescriptionId: createdPrescriptions[1].id,
        status: 'DELIVERED',
        createdAt: relativeDate(-11),
        items: [
          { medicine: medByName['Mometasone Furoate Cream 0.1%'], qty: 1 },
          { medicine: medByName['Cetirizine 10mg'], qty: 10 },
        ],
      },
      {
        patientId: createdPrescriptions[3].patientId,
        prescriptionId: createdPrescriptions[3].id,
        status: 'PENDING',
        createdAt: relativeDate(-1),
        items: [
          { medicine: medByName['Propranolol 40mg'], qty: 30 },
          { medicine: medByName['Sumatriptan 50mg'], qty: 6 },
        ],
      },
      {
        patientId: patients[1].id,
        prescriptionId: null,
        status: 'DELIVERED',
        createdAt: relativeDate(-6),
        items: [
          { medicine: medByName['Calcium + Vitamin D3 500mg'], qty: 2 },
          { medicine: medByName['Paracetamol 650mg'], qty: 10 },
        ],
      },
    ];

    for (const ord of orderSpecs) {
      const totalAmount = ord.items.reduce(
        (sum, item) => sum + Number(item.medicine.price) * item.qty,
        0
      );
      await tx.order.create({
        data: {
          patientId: ord.patientId,
          prescriptionId: ord.prescriptionId,
          totalAmount: totalAmount.toFixed(2),
          status: ord.status,
          createdAt: ord.createdAt,
          items: {
            create: ord.items.map((item) => ({
              medicineId: item.medicine.id,
              qty: item.qty,
              price: item.medicine.price,
            })),
          },
        },
      });
    }

    // 10. Lab Bookings (5 bookings across statuses)
    await tx.labBooking.createMany({
      data: [
        {
          patientId: patients[0].id,
          labTestId: labTests[1].id, // Lipid Profile
          orderedByDoctorId: doctors[0].id,
          bookingDate: relativeDate(-10),
          status: 'REPORT_READY',
          reportUrl: '/reports/lipid-profile-priya.pdf',
        },
        {
          patientId: patients[3].id,
          labTestId: labTests[2].id, // HbA1c
          orderedByDoctorId: doctors[4].id,
          bookingDate: relativeDate(-4),
          status: 'REPORT_READY',
          reportUrl: '/reports/hba1c-vikram.pdf',
        },
        {
          patientId: patients[2].id,
          labTestId: labTests[3].id, // Thyroid Profile
          orderedByDoctorId: null,
          bookingDate: relativeDate(-1),
          status: 'SAMPLE_COLLECTED',
          reportUrl: null,
        },
        {
          patientId: patients[1].id,
          labTestId: labTests[0].id, // CBC
          orderedByDoctorId: doctors[4].id,
          bookingDate: relativeDate(0),
          status: 'BOOKED',
          reportUrl: null,
        },
        {
          patientId: patients[4].id,
          labTestId: labTests[5].id, // Vitamin D
          orderedByDoctorId: doctors[5].id,
          bookingDate: relativeDate(1),
          status: 'BOOKED',
          reportUrl: null,
        },
      ],
    });
  });

  console.log('MediCare seed completed successfully.');
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
