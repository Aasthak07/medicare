# MediCare Entity-Relationship Diagram

Derived from `backend/prisma/schema.prisma` and `database/schema.sql`.

```mermaid
erDiagram
  users {
    uuid id PK
    string name
    string email UK
    string password_hash
    string phone
    Role role
    boolean is_active
    datetime created_at
    datetime updated_at
  }

  doctors {
    uuid id PK
    uuid user_id UK,FK
    string specialization
    string qualifications
    int experience_years
    decimal consultation_fee
    decimal rating
    string bio
    json timings
    boolean is_available
    boolean is_active
    datetime created_at
    datetime updated_at
  }

  patients {
    uuid id PK
    uuid user_id UK,FK
    int age
    string gender
    string blood_group
    string address
    string allergies
    string emergency_contact
    datetime created_at
    datetime updated_at
  }

  appointments {
    uuid id PK
    uuid patient_id FK
    uuid doctor_id FK
    date appointment_date
    time slot_time
    string reason
    AppointmentStatus status
    datetime created_at
  }

  prescriptions {
    uuid id PK
    uuid appointment_id UK,FK
    uuid doctor_id FK
    uuid patient_id FK
    string notes
    datetime created_at
  }

  medicines {
    uuid id PK
    string name
    string category
    string description
    decimal price
    int stock
    date expiry_date
    boolean is_active
    datetime created_at
    datetime updated_at
  }

  prescription_items {
    uuid id PK
    uuid prescription_id FK
    uuid medicine_id FK
    string dose
    string frequency
    string duration
    int quantity
  }

  orders {
    uuid id PK
    uuid patient_id FK
    uuid prescription_id FK
    decimal total_amount
    OrderStatus status
    datetime created_at
  }

  order_items {
    uuid id PK
    uuid order_id FK
    uuid medicine_id FK
    int qty
    decimal price
  }

  lab_tests {
    uuid id PK
    string name
    string description
    decimal price
    int turnaround_hours
    datetime created_at
  }

  lab_bookings {
    uuid id PK
    uuid patient_id FK
    uuid lab_test_id FK
    uuid ordered_by_doctor_id FK
    date booking_date
    LabBookingStatus status
    string report_url
    datetime created_at
  }

  reviews {
    uuid id PK
    uuid doctor_id FK
    uuid patient_id FK
    uuid appointment_id UK,FK
    int rating
    string comment
    datetime created_at
  }

  users ||--o| doctors : "has profile"
  users ||--o| patients : "has profile"
  patients ||--o{ appointments : "books"
  doctors ||--o{ appointments : "conducts"
  appointments ||--o| prescriptions : "issues"
  doctors ||--o{ prescriptions : "prescribes"
  patients ||--o{ prescriptions : "receives"
  prescriptions ||--|{ prescription_items : "contains"
  medicines ||--o{ prescription_items : "referenced in"
  patients ||--o{ orders : "places"
  prescriptions ||--o{ orders : "fulfills"
  orders ||--|{ order_items : "contains"
  medicines ||--o{ order_items : "ordered in"
  patients ||--o{ lab_bookings : "schedules"
  lab_tests ||--o{ lab_bookings : "booked as"
  doctors ||--o{ lab_bookings : "orders"
  appointments ||--o| reviews : "receives"
  doctors ||--o{ reviews : "rated in"
  patients ||--o{ reviews : "writes"
```

## Database Constraints

- `appointments_doctor_date_slot_active_key`: Partial unique index on `(doctor_id, appointment_date, slot_time) WHERE status <> 'CANCELLED'` prevents double-booking active slots while allowing rebooking after cancellation.
- `medicines_stock_non_negative`: `CHECK (stock >= 0)` prevents negative inventory at the PostgreSQL layer.
- `reviews_rating_range`: `CHECK (rating BETWEEN 1 AND 5)` enforces valid 1–5 star ratings.
