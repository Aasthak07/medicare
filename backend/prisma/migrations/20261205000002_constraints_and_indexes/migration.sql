-- (a) Prevent double-booking a doctor's active slot while allowing rebooking if cancelled
CREATE UNIQUE INDEX "appointments_doctor_date_slot_active_key"
  ON "appointments" ("doctor_id", "appointment_date", "slot_time")
  WHERE "status" <> 'CANCELLED';

-- (b) Ensure medicine inventory never goes negative
ALTER TABLE "medicines"
  ADD CONSTRAINT "medicines_stock_non_negative"
  CHECK ("stock" >= 0);

-- (c) Enforce 1-5 star review ratings at the database level
ALTER TABLE "reviews"
  ADD CONSTRAINT "reviews_rating_range"
  CHECK ("rating" BETWEEN 1 AND 5);

-- (d) Query performance indexes
CREATE INDEX IF NOT EXISTS "doctors_specialization_idx"
  ON "doctors" ("specialization");

CREATE INDEX IF NOT EXISTS "appointments_doctor_id_appointment_date_idx"
  ON "appointments" ("doctor_id", "appointment_date");

CREATE INDEX IF NOT EXISTS "appointments_patient_id_idx"
  ON "appointments" ("patient_id");
