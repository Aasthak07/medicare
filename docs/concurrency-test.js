/**
 * Concurrency test: fires 5 simultaneous booking requests from 5 different patients
 * for the exact same doctor, date, and slot to verify PostgreSQL's partial unique index
 * allows exactly 1 booking (201) and rejects the other 4 with 409 "Slot already booked".
 *
 * Usage (while backend server is running):
 *   node docs/concurrency-test.js
 */

const BASE_URL = process.env.API_URL || 'http://localhost:5000/api';

const SEEDED_PATIENTS = [
  'priya@medicare.in',
  'aarav@medicare.in',
  'sneha@medicare.in',
  'vikram@medicare.in',
  'fatima@medicare.in',
];

async function login(email, password) {
  const res = await fetch(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(`Login failed for ${email}: ${res.status} ${data.message}`);
  }
  return data.token;
}

async function run() {
  console.log(`Target API: ${BASE_URL}`);

  // 1. Login all 5 seeded patients so R3 (same-patient overlap) does not mask the doctor slot race
  const tokens = await Promise.all(
    SEEDED_PATIENTS.map((email) => login(email, 'patient123'))
  );

  // 2. Find an available doctor and their next open slot
  const docsRes = await fetch(`${BASE_URL}/doctors?limit=10`);
  const docsData = await docsRes.json();
  if (!docsRes.ok) {
    throw new Error(`Failed to fetch doctors: ${docsRes.status} ${docsData.message}`);
  }

  const targetDoctor = docsData.data.find((doc) => doc.nextAvailableSlot);
  if (!targetDoctor) {
    throw new Error('No doctor with an available slot found in the next 14 days.');
  }

  const { date, time } = targetDoctor.nextAvailableSlot;
  console.log(
    `Testing 5 concurrent bookings for ${targetDoctor.name} (${targetDoctor.id}) on ${date} at ${time}...`
  );

  // 3. Fire 5 simultaneous POST /api/appointments requests
  const results = await Promise.all(
    tokens.map(async (token, idx) => {
      const res = await fetch(`${BASE_URL}/appointments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          doctorId: targetDoctor.id,
          appointmentDate: date,
          slotTime: time,
          reason: `Concurrency test request #${idx + 1}`,
        }),
      });

      const body = await res.json();
      return {
        patient: SEEDED_PATIENTS[idx],
        status: res.status,
        body,
      };
    })
  );

  for (const r of results) {
    const detail =
      r.status === 201 ? `BOOKED (${r.body.appointment.id})` : r.body.message;
    console.log(`  [${r.status}] ${r.patient} -> ${detail}`);
  }

  const successes = results.filter((r) => r.status === 201);
  const conflicts = results.filter((r) => r.status === 409);

  // Clean up the single created test appointment so seed state stays tidy
  if (successes.length === 1) {
    const winner = successes[0];
    const winnerToken = tokens[SEEDED_PATIENTS.indexOf(winner.patient)];
    await fetch(`${BASE_URL}/appointments/${winner.body.appointment.id}/cancel`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${winnerToken}` },
    });
    console.log(`Cleaned up test appointment ${winner.body.appointment.id}.`);
  }

  console.log(
    `Summary: ${successes.length} succeeded (201), ${conflicts.length} conflicted (409).`
  );

  if (successes.length !== 1 || conflicts.length !== 4) {
    process.exitCode = 1;
    throw new Error('Concurrency check failed: expected exactly 1 success and 4 conflicts.');
  }

  console.log('PASS: Exactly 1 concurrent booking succeeded and 4 were rejected with 409.');
}

run().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
