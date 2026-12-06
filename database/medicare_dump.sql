--
-- PostgreSQL database dump
--

\restrict PAyFGBCQnqELxLJHIG32xzspQjewTKq0nbclYe6HF9S4f2j32WSSsNzy3hNmdhH

-- Dumped from database version 19.0
-- Dumped by pg_dump version 19.0

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: AppointmentStatus; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public."AppointmentStatus" AS ENUM (
    'CONFIRMED',
    'COMPLETED',
    'CANCELLED',
    'NO_SHOW'
);


ALTER TYPE public."AppointmentStatus" OWNER TO postgres;

--
-- Name: LabBookingStatus; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public."LabBookingStatus" AS ENUM (
    'BOOKED',
    'SAMPLE_COLLECTED',
    'REPORT_READY'
);


ALTER TYPE public."LabBookingStatus" OWNER TO postgres;

--
-- Name: OrderStatus; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public."OrderStatus" AS ENUM (
    'PENDING',
    'DELIVERED',
    'CANCELLED'
);


ALTER TYPE public."OrderStatus" OWNER TO postgres;

--
-- Name: Role; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public."Role" AS ENUM (
    'ADMIN',
    'DOCTOR',
    'PATIENT',
    'PHARMACIST'
);


ALTER TYPE public."Role" OWNER TO postgres;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: _prisma_migrations; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public._prisma_migrations (
    id character varying(36) NOT NULL,
    checksum character varying(64) NOT NULL,
    finished_at timestamp with time zone,
    migration_name character varying(255) NOT NULL,
    logs text,
    rolled_back_at timestamp with time zone,
    started_at timestamp with time zone DEFAULT now() NOT NULL,
    applied_steps_count integer DEFAULT 0 NOT NULL
);


ALTER TABLE public._prisma_migrations OWNER TO postgres;

--
-- Name: appointments; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.appointments (
    id text NOT NULL,
    patient_id text NOT NULL,
    doctor_id text NOT NULL,
    appointment_date date NOT NULL,
    slot_time time(0) without time zone NOT NULL,
    reason text NOT NULL,
    status public."AppointmentStatus" DEFAULT 'CONFIRMED'::public."AppointmentStatus" NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.appointments OWNER TO postgres;

--
-- Name: doctors; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.doctors (
    id text NOT NULL,
    user_id text NOT NULL,
    specialization text NOT NULL,
    qualifications text NOT NULL,
    experience_years integer NOT NULL,
    consultation_fee numeric(10,2) NOT NULL,
    rating numeric(3,2) DEFAULT 0 NOT NULL,
    bio text NOT NULL,
    timings jsonb NOT NULL,
    is_available boolean DEFAULT true NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.doctors OWNER TO postgres;

--
-- Name: lab_bookings; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.lab_bookings (
    id text NOT NULL,
    patient_id text NOT NULL,
    lab_test_id text NOT NULL,
    ordered_by_doctor_id text,
    booking_date date NOT NULL,
    status public."LabBookingStatus" DEFAULT 'BOOKED'::public."LabBookingStatus" NOT NULL,
    report_url text,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.lab_bookings OWNER TO postgres;

--
-- Name: lab_tests; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.lab_tests (
    id text NOT NULL,
    name text NOT NULL,
    description text,
    price numeric(10,2) NOT NULL,
    turnaround_hours integer NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.lab_tests OWNER TO postgres;

--
-- Name: medicines; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.medicines (
    id text NOT NULL,
    name text NOT NULL,
    category text NOT NULL,
    description text,
    price numeric(10,2) NOT NULL,
    stock integer DEFAULT 0 NOT NULL,
    expiry_date date NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL,
    CONSTRAINT medicines_stock_non_negative CHECK ((stock >= 0))
);


ALTER TABLE public.medicines OWNER TO postgres;

--
-- Name: order_items; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.order_items (
    id text NOT NULL,
    order_id text NOT NULL,
    medicine_id text NOT NULL,
    qty integer NOT NULL,
    price numeric(10,2) NOT NULL
);


ALTER TABLE public.order_items OWNER TO postgres;

--
-- Name: orders; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.orders (
    id text NOT NULL,
    patient_id text NOT NULL,
    prescription_id text,
    total_amount numeric(10,2) NOT NULL,
    status public."OrderStatus" DEFAULT 'PENDING'::public."OrderStatus" NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.orders OWNER TO postgres;

--
-- Name: patients; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.patients (
    id text NOT NULL,
    user_id text NOT NULL,
    age integer,
    gender text,
    blood_group text,
    address text,
    allergies text,
    emergency_contact text,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.patients OWNER TO postgres;

--
-- Name: prescription_items; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.prescription_items (
    id text NOT NULL,
    prescription_id text NOT NULL,
    medicine_id text NOT NULL,
    dose text NOT NULL,
    frequency text NOT NULL,
    duration text NOT NULL,
    quantity integer NOT NULL
);


ALTER TABLE public.prescription_items OWNER TO postgres;

--
-- Name: prescriptions; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.prescriptions (
    id text NOT NULL,
    appointment_id text NOT NULL,
    doctor_id text NOT NULL,
    patient_id text NOT NULL,
    notes text,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.prescriptions OWNER TO postgres;

--
-- Name: reviews; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.reviews (
    id text NOT NULL,
    doctor_id text NOT NULL,
    patient_id text NOT NULL,
    appointment_id text NOT NULL,
    rating integer NOT NULL,
    comment text,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT reviews_rating_range CHECK (((rating >= 1) AND (rating <= 5)))
);


ALTER TABLE public.reviews OWNER TO postgres;

--
-- Name: users; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.users (
    id text NOT NULL,
    name text NOT NULL,
    email text NOT NULL,
    password_hash text NOT NULL,
    phone text,
    role public."Role" DEFAULT 'PATIENT'::public."Role" NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.users OWNER TO postgres;

--
-- Data for Name: _prisma_migrations; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public._prisma_migrations (id, checksum, finished_at, migration_name, logs, rolled_back_at, started_at, applied_steps_count) FROM stdin;
62e98899-3d05-4f55-abbf-14b362242db1	02426c22157686b53250ec26670602e0a42723aee970bcf7ca69dec941258230	2026-12-07 00:24:31.481461+05:30	20261205000001_init	\N	\N	2026-12-07 00:24:31.352407+05:30	1
178b748c-f50f-4890-8c1d-c9e6d3e6f89b	dbbabf25e51286a913bd3b28e7c12e6ec425b024cda1cac4a7aafeabc557e569	2026-12-07 00:24:31.495022+05:30	20261205000002_constraints_and_indexes	\N	\N	2026-12-07 00:24:31.482329+05:30	1
\.


--
-- Data for Name: appointments; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.appointments (id, patient_id, doctor_id, appointment_date, slot_time, reason, status, created_at) FROM stdin;
aecc7345-e857-4750-baef-75677f74cc97	6cd10736-5b7e-4c8d-907e-7ea7084eedea	33a706ff-915d-47a8-aa51-b7bcaafc7b43	2026-11-23	10:00:00	Annual blood pressure and ECG follow-up	COMPLETED	2026-12-06 18:59:12.283
534e7d48-23a7-483a-925e-055960950731	2b7e5c66-745c-4b22-9b16-030f45c129a5	33a706ff-915d-47a8-aa51-b7bcaafc7b43	2026-11-27	11:00:00	Elevated LDL cholesterol review	COMPLETED	2026-12-06 18:59:12.285
bbb3a8fc-6c15-4cb5-8669-0ecaccafab51	d6ce68a8-a353-4d65-ba1a-ec11fb1c531e	33a706ff-915d-47a8-aa51-b7bcaafc7b43	2026-12-02	14:30:00	Mild exertional palpitations	COMPLETED	2026-12-06 18:59:12.286
2ec66aa3-fab2-4852-8478-817fb785c7fa	6cd10736-5b7e-4c8d-907e-7ea7084eedea	a361fa8f-93ad-4193-95a9-3520dc9cf93f	2026-11-25	10:30:00	Seasonal contact dermatitis flare-up	COMPLETED	2026-12-06 18:59:12.287
95d1f202-6a96-4c53-aa89-7618b7836cd1	59f01461-bfab-4563-9628-7a13c76ffaeb	a361fa8f-93ad-4193-95a9-3520dc9cf93f	2026-11-29	11:30:00	Persistent facial acne and pigmentation	COMPLETED	2026-12-06 18:59:12.288
dec29d33-630c-4de4-a8aa-9c697916ec7b	f1bda1af-834e-4658-83a1-aceaff975663	a361fa8f-93ad-4193-95a9-3520dc9cf93f	2026-12-04	15:00:00	Recurrent scalp itching	COMPLETED	2026-12-06 18:59:12.29
3609aad8-47ed-4dcf-9198-215c04cec5b0	2b7e5c66-745c-4b22-9b16-030f45c129a5	6b76d532-3551-400c-a513-e497faffc4bb	2026-11-26	10:00:00	Pediatric viral fever and hydration check	COMPLETED	2026-12-06 18:59:12.291
cbcce19a-a074-4158-ae55-d8bd2743fa7b	59f01461-bfab-4563-9628-7a13c76ffaeb	6b76d532-3551-400c-a513-e497faffc4bb	2026-11-30	12:00:00	Routine immunization review	COMPLETED	2026-12-06 18:59:12.292
791ebefd-3545-49e6-8226-02d3ae4a905c	f1bda1af-834e-4658-83a1-aceaff975663	6b76d532-3551-400c-a513-e497faffc4bb	2026-12-05	16:00:00	Post-recovery appetite and growth check	COMPLETED	2026-12-06 18:59:12.293
13b25281-f4b3-4da4-be8e-b89883ef78a3	d6ce68a8-a353-4d65-ba1a-ec11fb1c531e	36e0c355-f24b-49ca-85f6-bb7c63839043	2026-11-24	11:00:00	Right knee stiffness after morning walks	COMPLETED	2026-12-06 18:59:12.294
ec0f8bb2-3280-4e07-a79b-460b446ec306	2b7e5c66-745c-4b22-9b16-030f45c129a5	36e0c355-f24b-49ca-85f6-bb7c63839043	2026-12-01	15:30:00	Lower back strain from desk posture	COMPLETED	2026-12-06 18:59:12.295
25118b19-d217-41a0-bc0f-de72a0d0cdd3	6cd10736-5b7e-4c8d-907e-7ea7084eedea	2e0a8666-1d75-40d5-b8fe-1792feda3f05	2026-11-28	10:00:00	Three-day fever and sore throat	COMPLETED	2026-12-06 18:59:12.296
3eeb881c-9eb8-48ac-87aa-9ccc6a653683	d6ce68a8-a353-4d65-ba1a-ec11fb1c531e	2e0a8666-1d75-40d5-b8fe-1792feda3f05	2026-12-03	11:30:00	Fasting glucose and HbA1c review	COMPLETED	2026-12-06 18:59:12.297
657ff97e-2501-486a-a4e8-4d04fbf0ae41	59f01461-bfab-4563-9628-7a13c76ffaeb	78f82d41-689e-4feb-853b-e44355e5171c	2026-11-22	14:00:00	Frequent migraine episodes with aura	COMPLETED	2026-12-06 18:59:12.298
028e7ef8-598f-47de-921c-54b45a1486ce	f1bda1af-834e-4658-83a1-aceaff975663	78f82d41-689e-4feb-853b-e44355e5171c	2026-12-02	16:00:00	Tingling sensation in fingertips	COMPLETED	2026-12-06 18:59:12.299
43e1ef0e-87a0-4835-a798-372c7f6b2b3f	59f01461-bfab-4563-9628-7a13c76ffaeb	33a706ff-915d-47a8-aa51-b7bcaafc7b43	2026-12-07	10:30:00	Blood pressure titration check	COMPLETED	2026-12-06 18:59:12.3
ab07c4db-a0a5-4c44-8fef-2d18718277b6	d6ce68a8-a353-4d65-ba1a-ec11fb1c531e	a361fa8f-93ad-4193-95a9-3520dc9cf93f	2026-12-07	11:00:00	Dry skin patch evaluation	CONFIRMED	2026-12-06 18:59:12.302
a7585e08-4cb8-4ee0-8562-171df76fca90	2b7e5c66-745c-4b22-9b16-030f45c129a5	2e0a8666-1d75-40d5-b8fe-1792feda3f05	2026-12-07	14:30:00	Routine preventive health check	CONFIRMED	2026-12-06 18:59:12.303
d40d7ee4-7fe9-4e8b-809f-d29e73f09d4f	6cd10736-5b7e-4c8d-907e-7ea7084eedea	78f82d41-689e-4feb-853b-e44355e5171c	2026-12-07	16:00:00	Tension headache follow-up	CONFIRMED	2026-12-06 18:59:12.305
bb890da0-c575-4988-b41f-e3287d6f6726	6cd10736-5b7e-4c8d-907e-7ea7084eedea	36e0c355-f24b-49ca-85f6-bb7c63839043	2026-12-09	10:00:00	Wrist sprain assessment	CONFIRMED	2026-12-06 18:59:12.306
ea5b31e7-52a0-49ec-ae0e-5a8407fdd389	d6ce68a8-a353-4d65-ba1a-ec11fb1c531e	6b76d532-3551-400c-a513-e497faffc4bb	2026-12-04	14:00:00	Follow-up consultation (rescheduled by patient)	CANCELLED	2026-12-06 18:59:12.308
d7bab402-2ff3-4c5a-b308-cfa6722f0d42	f1bda1af-834e-4658-83a1-aceaff975663	2e0a8666-1d75-40d5-b8fe-1792feda3f05	2026-12-07	12:00:00	General checkup (cancelled due to travel)	CANCELLED	2026-12-06 18:59:12.309
831376ae-bd10-4d90-9b8c-c1bbc183ce3e	2b7e5c66-745c-4b22-9b16-030f45c129a5	a361fa8f-93ad-4193-95a9-3520dc9cf93f	2026-12-03	16:30:00	Follow-up dermatology review	NO_SHOW	2026-12-06 18:59:12.31
32126f31-a578-425b-a2e6-49898785a0da	a83a9a78-3b22-4799-9e33-944b22165e9b	78f82d41-689e-4feb-853b-e44355e5171c	2026-12-16	15:00:00	tooth	CONFIRMED	2026-12-06 19:16:56.491
\.


--
-- Data for Name: doctors; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.doctors (id, user_id, specialization, qualifications, experience_years, consultation_fee, rating, bio, timings, is_available, is_active, created_at, updated_at) FROM stdin;
33a706ff-915d-47a8-aa51-b7bcaafc7b43	3e758642-0c11-47d4-9e17-d33e6feef3c5	Cardiologist	MBBS, MD (General Medicine), DM (Cardiology)	16	900.00	4.67	Senior interventional cardiologist focusing on preventive cardiac care, hypertension management, and lipid disorders.	{"end": "17:00", "days": ["MON", "TUE", "WED", "THU", "FRI"], "start": "10:00", "breakEnd": "14:00", "breakStart": "13:00", "slotMinutes": 30}	t	t	2026-12-06 18:59:12.23	2026-12-06 18:59:12.329
a361fa8f-93ad-4193-95a9-3520dc9cf93f	f95b746b-4f54-4fca-94c8-4922d712c2e9	Dermatologist	MBBS, MD (Dermatology, Venereology & Leprology)	9	650.00	4.67	Clinical dermatologist treating eczema, acne, autoimmune skin conditions, and pediatric dermatology.	{"end": "17:00", "days": ["MON", "TUE", "WED", "THU", "FRI"], "start": "10:00", "breakEnd": "14:00", "breakStart": "13:00", "slotMinutes": 30}	t	t	2026-12-06 18:59:12.233	2026-12-06 18:59:12.333
6b76d532-3551-400c-a513-e497faffc4bb	ce50bdd5-9277-4b6e-b7bb-3accf358c6d2	Pediatrician	MBBS, MD (Pediatrics), IAP Fellowship	11	600.00	4.67	Pediatric specialist covering newborn follow-ups, childhood immunization schedules, and respiratory infections.	{"end": "17:00", "days": ["MON", "TUE", "WED", "THU", "FRI", "SAT"], "start": "10:00", "breakEnd": "14:00", "breakStart": "13:00", "slotMinutes": 30}	t	t	2026-12-06 18:59:12.236	2026-12-06 18:59:12.334
36e0c355-f24b-49ca-85f6-bb7c63839043	e0fd8b7e-2c98-461d-a352-1fb55ba07eea	Orthopedic	MBBS, MS (Orthopedics)	14	850.00	4.50	Orthopedic consultant specializing in joint preservation, sports injuries, and degenerative spine care.	{"end": "17:00", "days": ["MON", "TUE", "WED", "THU", "FRI"], "start": "10:00", "breakEnd": "14:00", "breakStart": "13:00", "slotMinutes": 30}	t	t	2026-12-06 18:59:12.238	2026-12-06 18:59:12.335
2e0a8666-1d75-40d5-b8fe-1792feda3f05	dd1ef6d5-3dab-489d-812a-5f83e7707901	General Physician	MBBS, MD (Internal Medicine)	8	500.00	4.50	Primary care internist managing fever workups, diabetes titration, thyroid care, and chronic lifestyle conditions.	{"end": "17:00", "days": ["MON", "TUE", "WED", "THU", "FRI", "SAT"], "start": "10:00", "breakEnd": "14:00", "breakStart": "13:00", "slotMinutes": 30}	t	t	2026-12-06 18:59:12.24	2026-12-06 18:59:12.337
78f82d41-689e-4feb-853b-e44355e5171c	d809d16a-d72f-44f2-9a4e-e317bc07aeb2	Neurologist	MBBS, MD, DM (Neurology)	12	1000.00	5.00	Consultant neurologist managing chronic migraine, peripheral neuropathy, epilepsy, and stroke rehabilitation.	{"end": "17:00", "days": ["MON", "TUE", "WED", "THU", "FRI"], "start": "10:00", "breakEnd": "14:00", "breakStart": "13:00", "slotMinutes": 30}	t	t	2026-12-06 18:59:12.243	2026-12-06 18:59:12.338
\.


--
-- Data for Name: lab_bookings; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.lab_bookings (id, patient_id, lab_test_id, ordered_by_doctor_id, booking_date, status, report_url, created_at) FROM stdin;
5c77d156-f648-4826-8f30-33965806c43b	6cd10736-5b7e-4c8d-907e-7ea7084eedea	184c4fc1-9be3-4430-8905-fd6822ef3830	33a706ff-915d-47a8-aa51-b7bcaafc7b43	2026-11-27	REPORT_READY	/reports/lipid-profile-priya.pdf	2026-12-06 18:59:12.359
14fef4c5-ccee-4e42-be79-ca22103c8071	d6ce68a8-a353-4d65-ba1a-ec11fb1c531e	1bbfcfb6-e9e2-493f-9609-d4c20aad64f6	2e0a8666-1d75-40d5-b8fe-1792feda3f05	2026-12-03	REPORT_READY	/reports/hba1c-vikram.pdf	2026-12-06 18:59:12.359
7ddd6c42-58c1-4c67-9a71-fcdc7c630dd5	59f01461-bfab-4563-9628-7a13c76ffaeb	7a4f5419-fe26-4a03-9907-253de73148fc	\N	2026-12-06	SAMPLE_COLLECTED	\N	2026-12-06 18:59:12.359
7977909e-bd21-4a36-b21c-f775ce09013d	2b7e5c66-745c-4b22-9b16-030f45c129a5	b3027a72-6d1a-450b-a4d3-7d5fba5597aa	2e0a8666-1d75-40d5-b8fe-1792feda3f05	2026-12-07	BOOKED	\N	2026-12-06 18:59:12.359
40463054-495c-4111-a6bc-f39117ae4bc3	f1bda1af-834e-4658-83a1-aceaff975663	cbf82986-763c-4bbc-9467-65fb7fde5b9c	78f82d41-689e-4feb-853b-e44355e5171c	2026-12-08	BOOKED	\N	2026-12-06 18:59:12.359
\.


--
-- Data for Name: lab_tests; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.lab_tests (id, name, description, price, turnaround_hours, created_at) FROM stdin;
b3027a72-6d1a-450b-a4d3-7d5fba5597aa	Complete Blood Count (CBC)	Hemoglobin, WBC differential, platelet count, and RBC indices.	450.00	6	2026-12-06 18:59:12.277
184c4fc1-9be3-4430-8905-fd6822ef3830	Lipid Profile	Total cholesterol, LDL, HDL, VLDL, and fasting triglycerides.	750.00	12	2026-12-06 18:59:12.278
1bbfcfb6-e9e2-493f-9609-d4c20aad64f6	HbA1c (Glycated Hemoglobin)	Three-month average blood glucose indicator.	550.00	8	2026-12-06 18:59:12.279
7a4f5419-fe26-4a03-9907-253de73148fc	Thyroid Profile (T3, T4, TSH)	Quantitative thyroid hormone and TSH immunoassay.	850.00	12	2026-12-06 18:59:12.28
1361b8c8-0195-44af-a2ca-17849bb18658	Liver Function Test (LFT)	Bilirubin, SGOT, SGPT, alkaline phosphatase, and serum albumin.	700.00	10	2026-12-06 18:59:12.281
cbf82986-763c-4bbc-9467-65fb7fde5b9c	Vitamin D (25-Hydroxy)	Serum 25-OH Vitamin D deficiency screening.	1200.00	24	2026-12-06 18:59:12.282
\.


--
-- Data for Name: medicines; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.medicines (id, name, category, description, price, stock, expiry_date, is_active, created_at, updated_at) FROM stdin;
6e11392a-b226-4cd1-be5c-5711c2af9898	Atorvastatin 20mg	Cardiology	HMG-CoA reductase inhibitor for cholesterol and cardiovascular risk reduction.	145.00	5	2027-10-23	t	2026-12-06 18:59:12.258	2026-12-06 18:59:12.258
886ab2cf-b1d4-400b-a8ae-ff98d8b5b267	Azithromycin 500mg	Antibiotics	Macrolide antibiotic for bacterial respiratory and skin infections.	118.00	0	2027-08-24	t	2026-12-06 18:59:12.259	2026-12-06 18:59:12.259
c57ebbeb-fd73-4a46-80ad-349201368fae	Cefuroxime Axetil 500mg	Antibiotics	Second-generation cephalosporin antibiotic.	210.00	18	2026-10-23	t	2026-12-06 18:59:12.26	2026-12-06 18:59:12.26
6eb830c0-6d5f-488f-9582-a3c8812c0d84	Telmisartan 40mg	Cardiology	Angiotensin II receptor blocker for hypertension.	132.00	120	2028-01-11	t	2026-12-06 18:59:12.262	2026-12-06 18:59:12.262
e03defe5-5478-409a-b86d-baf76bb4a90a	Amlodipine 5mg	Cardiology	Calcium channel blocker for blood pressure and angina.	68.00	140	2028-03-01	t	2026-12-06 18:59:12.263	2026-12-06 18:59:12.263
93d84266-7098-4ee7-a9ae-01481ee186b2	Metformin 500mg SR	Endocrinology	Extended-release biguanide for type 2 diabetes mellitus.	84.00	165	2028-04-20	t	2026-12-06 18:59:12.264	2026-12-06 18:59:12.264
172adc22-687a-4303-a5b3-7b5620f1507d	Paracetamol 650mg	Analgesics	Antipyretic and analgesic tablets for fever and mild pain.	32.00	250	2028-05-30	t	2026-12-06 18:59:12.265	2026-12-06 18:59:12.265
a4f09e39-48cc-470f-8b61-7d75f037ba44	Pantoprazole 40mg	Gastrointestinal	Proton pump inhibitor for acid reflux and gastritis prophylaxis.	96.00	110	2027-12-22	t	2026-12-06 18:59:12.266	2026-12-06 18:59:12.266
3acdbd3b-de59-412a-915f-bb3a73dd1138	Cetirizine 10mg	Dermatology	Non-sedating antihistamine for urticaria and allergic rhinitis.	42.00	95	2028-01-31	t	2026-12-06 18:59:12.267	2026-12-06 18:59:12.267
8625d3c2-3a07-4b11-bbab-3979d20d793c	Mometasone Furoate Cream 0.1%	Dermatology	Topical corticosteroid for inflammatory dermatoses.	175.00	44	2027-09-23	t	2026-12-06 18:59:12.268	2026-12-06 18:59:12.268
c765f00b-15b2-4e9f-b23e-c840bf97f6da	Amoxicillin + Clavulanate 625mg	Antibiotics	Broad-spectrum beta-lactam antibiotic combination.	198.00	64	2027-10-13	t	2026-12-06 18:59:12.269	2026-12-06 18:59:12.269
ff08364d-e798-438b-9177-bc59518d99b5	Montelukast + Levocetirizine	Respiratory	Dual leukotriene antagonist and antihistamine.	156.00	72	2027-12-02	t	2026-12-06 18:59:12.27	2026-12-06 18:59:12.27
39c1ae06-e089-41ea-84aa-e4c3a7d8b7f5	Diclofenac + Paracetamol	Orthopedics	Anti-inflammatory analgesic for musculoskeletal pain.	78.00	85	2027-11-02	t	2026-12-06 18:59:12.27	2026-12-06 18:59:12.27
1c3a60b8-2a3c-4dbf-bebe-7f5292032512	Sumatriptan 50mg	Neurology	Selective serotonin agonist for acute migraine attacks.	240.00	36	2027-10-03	t	2026-12-06 18:59:12.272	2026-12-06 18:59:12.272
8ba63b0a-58a9-4ba9-ac6f-952283c1579e	Propranolol 40mg	Neurology	Beta-blocker used for migraine prophylaxis and essential tremor.	88.00	75	2028-01-21	t	2026-12-06 18:59:12.273	2026-12-06 18:59:12.273
4eb6c57a-0fc4-4190-a14b-6f11fd14bbc2	ORS Electrolyte Sachet	Pediatrics	WHO-formula oral rehydration salts for pediatric and adult hydration.	24.00	180	2028-07-29	t	2026-12-06 18:59:12.274	2026-12-06 18:59:12.274
76189d81-1940-4733-82b1-299466020fd5	Zinc Sulfate Syrup 100ml	Pediatrics	Pediatric zinc supplementation for acute diarrhea recovery.	65.00	52	2027-11-12	t	2026-12-06 18:59:12.275	2026-12-06 18:59:12.275
b0f52562-77fe-4ab3-acfc-af411bab078d	Calcium + Vitamin D3 500mg	Orthopedics	Bone mineral supplement for osteopenia and fracture recovery.	164.00	90	2028-03-31	t	2026-12-06 18:59:12.271	2026-12-06 19:56:39.99
\.


--
-- Data for Name: order_items; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.order_items (id, order_id, medicine_id, qty, price) FROM stdin;
bb6687b3-251c-4671-84c5-50d38fd3cefa	eddfe9b1-901d-45ac-b6a4-d59480e9fe84	8625d3c2-3a07-4b11-bbab-3979d20d793c	1	175.00
e9723848-d429-481c-90c5-a57e41a768be	eddfe9b1-901d-45ac-b6a4-d59480e9fe84	3acdbd3b-de59-412a-915f-bb3a73dd1138	10	42.00
a6187e93-2924-464d-9e39-2f209942e59f	42de6cba-c406-47af-a328-1d90bd717d81	8ba63b0a-58a9-4ba9-ac6f-952283c1579e	30	88.00
63e1ba1c-41e5-4993-aa8f-ddd4d61ed1cc	42de6cba-c406-47af-a328-1d90bd717d81	1c3a60b8-2a3c-4dbf-bebe-7f5292032512	6	240.00
6bb5e411-75d9-4067-b449-2fb6e423195c	1878e58f-6cd5-4851-ab51-39310a1b478c	b0f52562-77fe-4ab3-acfc-af411bab078d	2	164.00
2cd021df-2d7c-4c29-8753-be686ba21269	1878e58f-6cd5-4851-ab51-39310a1b478c	172adc22-687a-4303-a5b3-7b5620f1507d	10	32.00
\.


--
-- Data for Name: orders; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.orders (id, patient_id, prescription_id, total_amount, status, created_at) FROM stdin;
eddfe9b1-901d-45ac-b6a4-d59480e9fe84	6cd10736-5b7e-4c8d-907e-7ea7084eedea	0d3abe74-df09-4708-8015-017bf44ad354	595.00	DELIVERED	2026-11-26 00:00:00
42de6cba-c406-47af-a328-1d90bd717d81	59f01461-bfab-4563-9628-7a13c76ffaeb	f9f9cd6a-08e2-4909-a13a-3b63aa0f55ec	4080.00	PENDING	2026-12-06 00:00:00
1878e58f-6cd5-4851-ab51-39310a1b478c	2b7e5c66-745c-4b22-9b16-030f45c129a5	\N	648.00	DELIVERED	2026-12-01 00:00:00
\.


--
-- Data for Name: patients; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.patients (id, user_id, age, gender, blood_group, address, allergies, emergency_contact, created_at, updated_at) FROM stdin;
6cd10736-5b7e-4c8d-907e-7ea7084eedea	9eb606c9-6097-4d29-943c-2e0e6c215384	29	Female	O+	42 Indiranagar 2nd Stage, Bengaluru 560038	Penicillin	Rakesh Sharma (+91-9880133099)	2026-12-06 18:59:12.247	2026-12-06 18:59:12.247
2b7e5c66-745c-4b22-9b16-030f45c129a5	727a3626-332d-46c9-aa37-9d0b488f392d	44	Male	B+	18 Kothrud DP Road, Pune 411038	None known	Nandini Kulkarni (+91-9880133098)	2026-12-06 18:59:12.25	2026-12-06 18:59:12.25
59f01461-bfab-4563-9628-7a13c76ffaeb	02cec6cd-d01c-464d-a670-5168d247aebf	34	Female	A+	7-1-214 Jubilee Hills, Hyderabad 500033	Sulfonamides	Vikram Reddy (+91-9880133097)	2026-12-06 18:59:12.252	2026-12-06 18:59:12.252
d6ce68a8-a353-4d65-ba1a-ec11fb1c531e	eb67ea81-307a-437f-b3ef-308b316d92cf	57	Male	AB+	C-19 Greater Kailash I, New Delhi 110048	Ibuprofen sensitivity	Sunita Malhotra (+91-9880133096)	2026-12-06 18:59:12.254	2026-12-06 18:59:12.254
f1bda1af-834e-4658-83a1-aceaff975663	38f78cdf-8148-4e26-b9ba-b0a66857cdc3	25	Female	O-	304 Pali Hill, Bandra West, Mumbai 400050	None known	Imran Khan (+91-9880133095)	2026-12-06 18:59:12.256	2026-12-06 18:59:12.256
a83a9a78-3b22-4799-9e33-944b22165e9b	564e2c2e-39c7-4331-af9d-d6bae62fe9a7	\N	\N	\N	\N	\N	\N	2026-12-06 19:13:27.696	2026-12-06 19:13:27.696
\.


--
-- Data for Name: prescription_items; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.prescription_items (id, prescription_id, medicine_id, dose, frequency, duration, quantity) FROM stdin;
e686e2bc-ea1d-4271-8716-90a93f759987	3dc17757-e054-4b27-bbab-7ee29ebeec6e	6eb830c0-6d5f-488f-9582-a3c8812c0d84	40mg	Once daily (morning)	30 days	30
7b85fe66-2317-4929-b218-931276ae5762	3dc17757-e054-4b27-bbab-7ee29ebeec6e	6e11392a-b226-4cd1-be5c-5711c2af9898	20mg	Once daily (night)	30 days	30
affae7f3-14ef-40cb-88a6-62ffd4a93825	0d3abe74-df09-4708-8015-017bf44ad354	8625d3c2-3a07-4b11-bbab-3979d20d793c	Topical thin film	Once daily at night	14 days	1
228c0d5b-5721-42cb-b5be-7dbf9b03d022	0d3abe74-df09-4708-8015-017bf44ad354	3acdbd3b-de59-412a-915f-bb3a73dd1138	10mg	Once daily after dinner	10 days	10
dc238043-8170-4700-8755-fb45ba087b4d	0d3abe74-df09-4708-8015-017bf44ad354	a4f09e39-48cc-470f-8b61-7d75f037ba44	40mg	Once daily before breakfast	10 days	10
574a42d1-1f37-4425-aef9-201609dcd39c	dab2d940-5856-4ef0-8786-0f29f2fa3cfc	c765f00b-15b2-4e9f-b23e-c840bf97f6da	625mg	Twice daily after meals	5 days	10
e34deb54-bdcc-4543-9b4d-435029216bad	dab2d940-5856-4ef0-8786-0f29f2fa3cfc	172adc22-687a-4303-a5b3-7b5620f1507d	650mg	SOS for fever > 100.4F (max 3/day)	5 days	10
29c999fb-5178-4894-8f74-d7027fdf96a0	dab2d940-5856-4ef0-8786-0f29f2fa3cfc	a4f09e39-48cc-470f-8b61-7d75f037ba44	40mg	Once daily before breakfast	5 days	5
e3a3ef0f-6de9-42da-b05a-a307d8dca591	dab2d940-5856-4ef0-8786-0f29f2fa3cfc	4eb6c57a-0fc4-4190-a14b-6f11fd14bbc2	1 sachet in 1L water	Sip through the day	3 days	3
f36b6383-882f-44d1-8c12-f9d6063ef9a4	f9f9cd6a-08e2-4909-a13a-3b63aa0f55ec	8ba63b0a-58a9-4ba9-ac6f-952283c1579e	40mg	Once daily	30 days	30
c2442945-c87b-4324-ac32-e61ef4aefe0a	f9f9cd6a-08e2-4909-a13a-3b63aa0f55ec	1c3a60b8-2a3c-4dbf-bebe-7f5292032512	50mg	At migraine onset (max 2/24h)	As needed	6
05264998-7c9c-4707-ad2b-5233d91b023a	7a90eb52-0a27-436b-8231-f9583b06c480	886ab2cf-b1d4-400b-a8ae-ff98d8b5b267	500	1	2	1
\.


--
-- Data for Name: prescriptions; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.prescriptions (id, appointment_id, doctor_id, patient_id, notes, created_at) FROM stdin;
3dc17757-e054-4b27-bbab-7ee29ebeec6e	aecc7345-e857-4750-baef-75677f74cc97	33a706ff-915d-47a8-aa51-b7bcaafc7b43	6cd10736-5b7e-4c8d-907e-7ea7084eedea	Continue low-sodium diet, brisk walk 30 mins daily, repeat lipid panel in 8 weeks.	2026-12-06 18:59:12.339
0d3abe74-df09-4708-8015-017bf44ad354	2ec66aa3-fab2-4852-8478-817fb785c7fa	a361fa8f-93ad-4193-95a9-3520dc9cf93f	6cd10736-5b7e-4c8d-907e-7ea7084eedea	Apply thin layer over affected forearm patches at bedtime. Avoid fragranced soaps.	2026-12-06 18:59:12.343
dab2d940-5856-4ef0-8786-0f29f2fa3cfc	25118b19-d217-41a0-bc0f-de72a0d0cdd3	2e0a8666-1d75-40d5-b8fe-1792feda3f05	6cd10736-5b7e-4c8d-907e-7ea7084eedea	Maintain oral hydration and rest. Return if fever persists beyond 72 hours.	2026-12-06 18:59:12.345
f9f9cd6a-08e2-4909-a13a-3b63aa0f55ec	657ff97e-2501-486a-a4e8-4d04fbf0ae41	78f82d41-689e-4feb-853b-e44355e5171c	59f01461-bfab-4563-9628-7a13c76ffaeb	Keep headache trigger diary; take Sumatriptan at onset of visual aura.	2026-12-06 18:59:12.347
7a90eb52-0a27-436b-8231-f9583b06c480	43e1ef0e-87a0-4835-a798-372c7f6b2b3f	33a706ff-915d-47a8-aa51-b7bcaafc7b43	59f01461-bfab-4563-9628-7a13c76ffaeb	rest , eat clean food etc	2026-12-06 19:28:07.542
\.


--
-- Data for Name: reviews; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.reviews (id, doctor_id, patient_id, appointment_id, rating, comment, created_at) FROM stdin;
4f1ba511-81a2-43cd-af27-d962e7cc3148	33a706ff-915d-47a8-aa51-b7bcaafc7b43	6cd10736-5b7e-4c8d-907e-7ea7084eedea	aecc7345-e857-4750-baef-75677f74cc97	5	Clear explanation of ECG findings and medication plan.	2026-12-06 18:59:12.312
824fb731-26c3-4504-bd1c-38505bb8a16e	33a706ff-915d-47a8-aa51-b7bcaafc7b43	2b7e5c66-745c-4b22-9b16-030f45c129a5	534e7d48-23a7-483a-925e-055960950731	5	Thorough consultation, no rushed answers.	2026-12-06 18:59:12.314
2e97ea3c-61e4-4d8b-9246-1037696c9267	33a706ff-915d-47a8-aa51-b7bcaafc7b43	d6ce68a8-a353-4d65-ba1a-ec11fb1c531e	bbb3a8fc-6c15-4cb5-8669-0ecaccafab51	4	Very systematic cardiac workup and clear follow-up schedule.	2026-12-06 18:59:12.315
1ec104a9-dcae-4c1f-b25e-c5b2b1236e84	a361fa8f-93ad-4193-95a9-3520dc9cf93f	6cd10736-5b7e-4c8d-907e-7ea7084eedea	2ec66aa3-fab2-4852-8478-817fb785c7fa	5	Topical regimen worked within four days.	2026-12-06 18:59:12.316
2469015a-deec-4ea2-9cef-c0b184a741fa	a361fa8f-93ad-4193-95a9-3520dc9cf93f	59f01461-bfab-4563-9628-7a13c76ffaeb	95d1f202-6a96-4c53-aa89-7618b7836cd1	4	Practical skincare routine without unnecessary products.	2026-12-06 18:59:12.317
17d07e70-1e7d-4d19-bde6-7082853740a7	a361fa8f-93ad-4193-95a9-3520dc9cf93f	f1bda1af-834e-4658-83a1-aceaff975663	dec29d33-630c-4de4-a8aa-9c697916ec7b	5	Listened patiently and adjusted shampoo frequency.	2026-12-06 18:59:12.318
9fd76b9e-6f1a-4330-aadd-77ce73f33963	6b76d532-3551-400c-a513-e497faffc4bb	2b7e5c66-745c-4b22-9b16-030f45c129a5	3609aad8-47ed-4dcf-9198-215c04cec5b0	5	Reassuring with children and clear fever instructions.	2026-12-06 18:59:12.319
56191344-73b7-44ce-8680-db403788d6bc	6b76d532-3551-400c-a513-e497faffc4bb	59f01461-bfab-4563-9628-7a13c76ffaeb	cbcce19a-a074-4158-ae55-d8bd2743fa7b	5	On time and answered every vaccination question.	2026-12-06 18:59:12.32
cf548271-c6c0-4d66-b2b4-7c6b9b5c2d1e	6b76d532-3551-400c-a513-e497faffc4bb	f1bda1af-834e-4658-83a1-aceaff975663	791ebefd-3545-49e6-8226-02d3ae4a905c	4	Helpful dietary advice for recovery.	2026-12-06 18:59:12.322
b480cab7-ee25-4aa7-be43-b6a98cdd6f54	36e0c355-f24b-49ca-85f6-bb7c63839043	d6ce68a8-a353-4d65-ba1a-ec11fb1c531e	13b25281-f4b3-4da4-be8e-b89883ef78a3	5	Recommended targeted physiotherapy before any imaging.	2026-12-06 18:59:12.323
dbc3c63b-2588-4266-8d88-2e58a107ae32	36e0c355-f24b-49ca-85f6-bb7c63839043	2b7e5c66-745c-4b22-9b16-030f45c129a5	ec0f8bb2-3280-4e07-a79b-460b446ec306	4	Ergonomic stretches and short analgesic course helped.	2026-12-06 18:59:12.324
9ab0f552-d7f7-41df-8308-a33f1523c6bd	2e0a8666-1d75-40d5-b8fe-1792feda3f05	6cd10736-5b7e-4c8d-907e-7ea7084eedea	25118b19-d217-41a0-bc0f-de72a0d0cdd3	5	Accurate diagnosis and minimal medication.	2026-12-06 18:59:12.325
1e65ac13-aec6-417a-bc75-463ad13167c6	2e0a8666-1d75-40d5-b8fe-1792feda3f05	d6ce68a8-a353-4d65-ba1a-ec11fb1c531e	3eeb881c-9eb8-48ac-87aa-9ccc6a653683	4	Good guidance on meal timing and monitoring.	2026-12-06 18:59:12.326
8ffc7e4d-339f-4aca-8283-08cbb91d97dd	78f82d41-689e-4feb-853b-e44355e5171c	59f01461-bfab-4563-9628-7a13c76ffaeb	657ff97e-2501-486a-a4e8-4d04fbf0ae41	5	Preventive plan cut migraine days significantly.	2026-12-06 18:59:12.327
b69e3ebf-c5f7-4a3b-a8e6-1cbc0f346f3a	78f82d41-689e-4feb-853b-e44355e5171c	f1bda1af-834e-4658-83a1-aceaff975663	028e7ef8-598f-47de-921c-54b45a1486ce	5	Detailed neurological exam and clear lab workup.	2026-12-06 18:59:12.328
\.


--
-- Data for Name: users; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.users (id, name, email, password_hash, phone, role, is_active, created_at, updated_at) FROM stdin;
c52fc557-4614-4b11-8803-449f54b731b5	Rajeshwari Menon	admin@medicare.in	$2b$10$QMYeU4xClmRYD5Qzmy14tuv8ApJeFcj0JvsK1ghy8NL9Wd3u6EHw2	+91-9845011001	ADMIN	t	2026-12-06 18:59:12.226	2026-12-06 18:59:12.226
2aa01633-1e7d-425c-b998-fd67d3fe8c78	Karthik Subramanian	pharma@medicare.in	$2b$10$2vgLmfxTqcInOW1.Zw30TuGtpN25ABWiLqlcu2UFhFHwXaAO7ZldC	+91-9845011002	PHARMACIST	t	2026-12-06 18:59:12.226	2026-12-06 18:59:12.226
3e758642-0c11-47d4-9e17-d33e6feef3c5	Dr. Arvind Rao	dr.rao@medicare.in	$2b$10$K30AFtGnm34TEIbqgBuSn.yrSoOpEQzDfXqn8FaZktgl0b6oGi7QC	+91-9845022001	DOCTOR	t	2026-12-06 18:59:12.229	2026-12-06 18:59:12.229
f95b746b-4f54-4fca-94c8-4922d712c2e9	Dr. Meera Nair	dr.nair@medicare.in	$2b$10$K30AFtGnm34TEIbqgBuSn.yrSoOpEQzDfXqn8FaZktgl0b6oGi7QC	+91-9845022002	DOCTOR	t	2026-12-06 18:59:12.232	2026-12-06 18:59:12.232
ce50bdd5-9277-4b6e-b7bb-3accf358c6d2	Dr. Rohan Deshmukh	dr.deshmukh@medicare.in	$2b$10$K30AFtGnm34TEIbqgBuSn.yrSoOpEQzDfXqn8FaZktgl0b6oGi7QC	+91-9845022003	DOCTOR	t	2026-12-06 18:59:12.235	2026-12-06 18:59:12.235
e0fd8b7e-2c98-461d-a352-1fb55ba07eea	Dr. Kavita Iyer	dr.iyer@medicare.in	$2b$10$K30AFtGnm34TEIbqgBuSn.yrSoOpEQzDfXqn8FaZktgl0b6oGi7QC	+91-9845022004	DOCTOR	t	2026-12-06 18:59:12.237	2026-12-06 18:59:12.237
dd1ef6d5-3dab-489d-812a-5f83e7707901	Dr. Siddharth Verma	dr.verma@medicare.in	$2b$10$K30AFtGnm34TEIbqgBuSn.yrSoOpEQzDfXqn8FaZktgl0b6oGi7QC	+91-9845022005	DOCTOR	t	2026-12-06 18:59:12.239	2026-12-06 18:59:12.239
d809d16a-d72f-44f2-9a4e-e317bc07aeb2	Dr. Ananya Sen	dr.sen@medicare.in	$2b$10$K30AFtGnm34TEIbqgBuSn.yrSoOpEQzDfXqn8FaZktgl0b6oGi7QC	+91-9845022006	DOCTOR	t	2026-12-06 18:59:12.241	2026-12-06 18:59:12.241
02cec6cd-d01c-464d-a670-5168d247aebf	Sneha Reddy	sneha@medicare.in	$2b$10$qHhSdTnxB8cqnJnZfRKjduR7wcFStLP8mSA01.WyjmkUvnnqXzchC	+91-9880133003	PATIENT	t	2026-12-06 18:59:12.251	2026-12-06 18:59:12.251
eb67ea81-307a-437f-b3ef-308b316d92cf	Vikram Malhotra	vikram@medicare.in	$2b$10$qHhSdTnxB8cqnJnZfRKjduR7wcFStLP8mSA01.WyjmkUvnnqXzchC	+91-9880133004	PATIENT	t	2026-12-06 18:59:12.253	2026-12-06 18:59:12.253
38f78cdf-8148-4e26-b9ba-b0a66857cdc3	Fatima Khan	fatima@medicare.in	$2b$10$qHhSdTnxB8cqnJnZfRKjduR7wcFStLP8mSA01.WyjmkUvnnqXzchC	+91-9880133005	PATIENT	t	2026-12-06 18:59:12.255	2026-12-06 18:59:12.255
9eb606c9-6097-4d29-943c-2e0e6c215384	Priya Sharma	priya@medicare.in	$2b$10$qHhSdTnxB8cqnJnZfRKjduR7wcFStLP8mSA01.WyjmkUvnnqXzchC	+91-9880133001	PATIENT	f	2026-12-06 18:59:12.246	2026-12-06 19:38:51.488
727a3626-332d-46c9-aa37-9d0b488f392d	Aarav Kulkarni	aarav@medicare.in	$2b$10$qHhSdTnxB8cqnJnZfRKjduR7wcFStLP8mSA01.WyjmkUvnnqXzchC	+91-9880133002	PATIENT	f	2026-12-06 18:59:12.249	2026-12-06 19:39:18.327
564e2c2e-39c7-4331-af9d-d6bae62fe9a7	test1	test1@gmail.com	$2b$10$WKCHhyOlP.Ut6TuFM314MOWKMv.cemAtNTSQYy0TTMcXxaAa24Stq	6396458712	PATIENT	t	2026-12-06 19:13:27.696	2026-12-06 19:41:07.64
\.


--
-- Name: _prisma_migrations _prisma_migrations_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public._prisma_migrations
    ADD CONSTRAINT _prisma_migrations_pkey PRIMARY KEY (id);


--
-- Name: appointments appointments_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.appointments
    ADD CONSTRAINT appointments_pkey PRIMARY KEY (id);


--
-- Name: doctors doctors_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.doctors
    ADD CONSTRAINT doctors_pkey PRIMARY KEY (id);


--
-- Name: lab_bookings lab_bookings_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.lab_bookings
    ADD CONSTRAINT lab_bookings_pkey PRIMARY KEY (id);


--
-- Name: lab_tests lab_tests_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.lab_tests
    ADD CONSTRAINT lab_tests_pkey PRIMARY KEY (id);


--
-- Name: medicines medicines_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.medicines
    ADD CONSTRAINT medicines_pkey PRIMARY KEY (id);


--
-- Name: order_items order_items_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.order_items
    ADD CONSTRAINT order_items_pkey PRIMARY KEY (id);


--
-- Name: orders orders_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.orders
    ADD CONSTRAINT orders_pkey PRIMARY KEY (id);


--
-- Name: patients patients_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.patients
    ADD CONSTRAINT patients_pkey PRIMARY KEY (id);


--
-- Name: prescription_items prescription_items_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.prescription_items
    ADD CONSTRAINT prescription_items_pkey PRIMARY KEY (id);


--
-- Name: prescriptions prescriptions_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.prescriptions
    ADD CONSTRAINT prescriptions_pkey PRIMARY KEY (id);


--
-- Name: reviews reviews_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.reviews
    ADD CONSTRAINT reviews_pkey PRIMARY KEY (id);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: appointments_doctor_date_slot_active_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX appointments_doctor_date_slot_active_key ON public.appointments USING btree (doctor_id, appointment_date, slot_time) WHERE (status <> 'CANCELLED'::public."AppointmentStatus");


--
-- Name: appointments_doctor_id_appointment_date_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX appointments_doctor_id_appointment_date_idx ON public.appointments USING btree (doctor_id, appointment_date);


--
-- Name: appointments_patient_id_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX appointments_patient_id_idx ON public.appointments USING btree (patient_id);


--
-- Name: doctors_specialization_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX doctors_specialization_idx ON public.doctors USING btree (specialization);


--
-- Name: doctors_user_id_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX doctors_user_id_key ON public.doctors USING btree (user_id);


--
-- Name: patients_user_id_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX patients_user_id_key ON public.patients USING btree (user_id);


--
-- Name: prescriptions_appointment_id_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX prescriptions_appointment_id_key ON public.prescriptions USING btree (appointment_id);


--
-- Name: reviews_appointment_id_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX reviews_appointment_id_key ON public.reviews USING btree (appointment_id);


--
-- Name: users_email_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX users_email_key ON public.users USING btree (email);


--
-- Name: appointments appointments_doctor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.appointments
    ADD CONSTRAINT appointments_doctor_id_fkey FOREIGN KEY (doctor_id) REFERENCES public.doctors(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: appointments appointments_patient_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.appointments
    ADD CONSTRAINT appointments_patient_id_fkey FOREIGN KEY (patient_id) REFERENCES public.patients(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: doctors doctors_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.doctors
    ADD CONSTRAINT doctors_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: lab_bookings lab_bookings_lab_test_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.lab_bookings
    ADD CONSTRAINT lab_bookings_lab_test_id_fkey FOREIGN KEY (lab_test_id) REFERENCES public.lab_tests(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: lab_bookings lab_bookings_ordered_by_doctor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.lab_bookings
    ADD CONSTRAINT lab_bookings_ordered_by_doctor_id_fkey FOREIGN KEY (ordered_by_doctor_id) REFERENCES public.doctors(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: lab_bookings lab_bookings_patient_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.lab_bookings
    ADD CONSTRAINT lab_bookings_patient_id_fkey FOREIGN KEY (patient_id) REFERENCES public.patients(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: order_items order_items_medicine_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.order_items
    ADD CONSTRAINT order_items_medicine_id_fkey FOREIGN KEY (medicine_id) REFERENCES public.medicines(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: order_items order_items_order_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.order_items
    ADD CONSTRAINT order_items_order_id_fkey FOREIGN KEY (order_id) REFERENCES public.orders(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: orders orders_patient_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.orders
    ADD CONSTRAINT orders_patient_id_fkey FOREIGN KEY (patient_id) REFERENCES public.patients(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: orders orders_prescription_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.orders
    ADD CONSTRAINT orders_prescription_id_fkey FOREIGN KEY (prescription_id) REFERENCES public.prescriptions(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: patients patients_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.patients
    ADD CONSTRAINT patients_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: prescription_items prescription_items_medicine_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.prescription_items
    ADD CONSTRAINT prescription_items_medicine_id_fkey FOREIGN KEY (medicine_id) REFERENCES public.medicines(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: prescription_items prescription_items_prescription_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.prescription_items
    ADD CONSTRAINT prescription_items_prescription_id_fkey FOREIGN KEY (prescription_id) REFERENCES public.prescriptions(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: prescriptions prescriptions_appointment_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.prescriptions
    ADD CONSTRAINT prescriptions_appointment_id_fkey FOREIGN KEY (appointment_id) REFERENCES public.appointments(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: prescriptions prescriptions_doctor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.prescriptions
    ADD CONSTRAINT prescriptions_doctor_id_fkey FOREIGN KEY (doctor_id) REFERENCES public.doctors(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: prescriptions prescriptions_patient_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.prescriptions
    ADD CONSTRAINT prescriptions_patient_id_fkey FOREIGN KEY (patient_id) REFERENCES public.patients(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: reviews reviews_appointment_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.reviews
    ADD CONSTRAINT reviews_appointment_id_fkey FOREIGN KEY (appointment_id) REFERENCES public.appointments(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: reviews reviews_doctor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.reviews
    ADD CONSTRAINT reviews_doctor_id_fkey FOREIGN KEY (doctor_id) REFERENCES public.doctors(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: reviews reviews_patient_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.reviews
    ADD CONSTRAINT reviews_patient_id_fkey FOREIGN KEY (patient_id) REFERENCES public.patients(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- PostgreSQL database dump complete
--

\unrestrict PAyFGBCQnqELxLJHIG32xzspQjewTKq0nbclYe6HF9S4f2j32WSSsNzy3hNmdhH

