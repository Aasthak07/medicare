/**
 * Maps patient-entered symptom keywords to clinical specializations.
 * Used by GET /api/doctors?search=... to match symptoms alongside names.
 */
export const SYMPTOM_SPECIALIZATION_MAP = {
  fever: 'General Physician',
  cold: 'General Physician',
  cough: 'General Physician',
  flu: 'General Physician',
  weakness: 'General Physician',
  diabetes: 'General Physician',
  thyroid: 'General Physician',

  'chest pain': 'Cardiologist',
  chest: 'Cardiologist',
  palpitations: 'Cardiologist',
  heart: 'Cardiologist',
  'blood pressure': 'Cardiologist',
  hypertension: 'Cardiologist',
  bp: 'Cardiologist',

  skin: 'Dermatologist',
  rash: 'Dermatologist',
  acne: 'Dermatologist',
  eczema: 'Dermatologist',
  itching: 'Dermatologist',
  allergy: 'Dermatologist',
  hair: 'Dermatologist',

  child: 'Pediatrician',
  kid: 'Pediatrician',
  baby: 'Pediatrician',
  infant: 'Pediatrician',
  pediatric: 'Pediatrician',
  vaccination: 'Pediatrician',

  joint: 'Orthopedic',
  bone: 'Orthopedic',
  knee: 'Orthopedic',
  back: 'Orthopedic',
  spine: 'Orthopedic',
  fracture: 'Orthopedic',
  sprain: 'Orthopedic',

  headache: 'Neurologist',
  migraine: 'Neurologist',
  seizure: 'Neurologist',
  nerve: 'Neurologist',
  tingling: 'Neurologist',
  numbness: 'Neurologist',
  dizziness: 'Neurologist',
};

export function resolveSpecializationsFromSearch(search) {
  if (!search) return [];
  const normalized = search.trim().toLowerCase();
  if (!normalized) return [];

  const matched = new Set();
  for (const [keyword, specialization] of Object.entries(SYMPTOM_SPECIALIZATION_MAP)) {
    if (normalized.includes(keyword) || keyword.includes(normalized)) {
      matched.add(specialization);
    }
  }

  return Array.from(matched);
}
