# MediCare API — Auth & Profile Test Collection

Base URL: `http://localhost:5000/api`

All error responses follow:

```json
{
  "message": "Error details",
  "status": 400,
  "timestamp": "2026-12-05T17:30:00.000Z"
}
```

---

## 1. Register Patient (Public — Patients Only)

**Request**
```http
POST /api/auth/register
Content-Type: application/json

{
  "name": "Neha Kapoor",
  "email": "neha.kapoor@example.in",
  "password": "password123",
  "phone": "9876543210"
}
```

- **201 Created**: Returns `{ token, user }` with `user.role === "PATIENT"` and linked `patientProfile`.
- **400 Bad Request**: Invalid email, password `< 6` chars, or phone not 10 digits.
- **409 Conflict**: Re-sending the same `email` returns `"An account with this email already exists."`.

---

## 2. Login

**Request (Seeded Patient)**
```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "priya@medicare.in",
  "password": "patient123"
}
```

- **200 OK**: Returns `{ token, user }`. JWT payload encodes `{ id, email, role }`.
- **401 Unauthorized**: Wrong password or unknown email returns `"Invalid email or password."`.
- **403 Forbidden**: Account with `is_active = false` returns `"Your account has been deactivated. Please contact an administrator."`.

Other seeded credentials for role testing:
- Admin: `admin@medicare.in` / `admin123`
- Doctor: `dr.rao@medicare.in` / `doctor123`
- Pharmacist: `pharma@medicare.in` / `pharma123`

---

## 3. Get Current User

**Request**
```http
GET /api/auth/me
Authorization: Bearer <TOKEN>
```

- **200 OK**: Returns `{ user }` without `passwordHash`.
- **401 Unauthorized**: Missing or invalid `Authorization` header.

---

## 4. Change Password

**Request**
```http
PUT /api/auth/change-password
Authorization: Bearer <TOKEN>
Content-Type: application/json

{
  "currentPassword": "patient123",
  "newPassword": "newpassword123"
}
```

- **200 OK**: Returns `{ "message": "Password updated successfully." }`.
- **401 Unauthorized**: Incorrect `currentPassword`.
- **400 Bad Request**: `newPassword` shorter than 6 characters or identical to `currentPassword`.

---

## 5. Get Own Profile (All Roles)

**Request**
```http
GET /api/profile
Authorization: Bearer <TOKEN>
```

- **200 OK**: Returns `{ user }` scoped to the JWT user ID (`patientProfile` for `PATIENT`, `doctorProfile` for `DOCTOR`).

---

## 6. Update Patient Health Profile

**Request (Patient token)**
```http
PUT /api/profile
Authorization: Bearer <PATIENT_TOKEN>
Content-Type: application/json

{
  "phone": "9880133001",
  "age": 30,
  "gender": "Female",
  "bloodGroup": "O+",
  "address": "42 Indiranagar 2nd Stage, Bengaluru",
  "allergies": "Penicillin",
  "emergencyContact": "Rakesh Sharma (+91-9880133099)"
}
```

- **200 OK**: Updates `users` and `patients` inside a transaction and returns `{ user }`.
- **403 Forbidden**: Sending `specialization` or `consultationFee` as a `PATIENT` returns `403`.

---

## 7. Update Doctor Practice Profile

**Request (Doctor token — `dr.rao@medicare.in`)**
```http
PUT /api/profile
Authorization: Bearer <DOCTOR_TOKEN>
Content-Type: application/json

{
  "specialization": "Interventional Cardiology",
  "consultationFee": 950,
  "isAvailable": true,
  "timings": {
    "days": ["MON", "TUE", "WED", "THU", "FRI"],
    "start": "10:00",
    "end": "17:00",
    "slotMinutes": 30,
    "breakStart": "13:00",
    "breakEnd": "14:00"
  }
}
```

- **200 OK**: Updates `doctors` inside a transaction and returns `{ user }` with updated `doctorProfile`.
- **403 Forbidden**: Sending patient-only fields (e.g., `bloodGroup`) as a `DOCTOR` returns `403`.
