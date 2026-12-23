# MediTrack REST API

Base URL (local): `http://localhost:8080/api`. All requests and responses are JSON.
Every endpoint except `POST /auth/login` needs the header `Authorization: Bearer <token>`.

Roles: **A** = Admin, **D** = Doctor, **R** = Receptionist. The role rules are enforced on the server with `@PreAuthorize`;
hiding a button in the browser is only a convenience.

## Errors

Every error has the same shape:

```json
{ "timestamp": "...", "status": 400, "error": "Bad Request", "message": "Validation failed", "path": "/api/patients",
  "fieldErrors": { "email": "Enter a valid email address" } }
```

| Status | Meaning |
|---|---|
| 400 | Validation failed or a business rule was broken |
| 401 | Not logged in / wrong credentials / expired token |
| 403 | Logged in, but this role may not do this |
| 404 | Record not found |
| 409 | Conflict (duplicate e-mail, double-booked doctor, record still in use) |

## Lists

List endpoints take `page` (starts at 0), `size` (max 100), `sort=field,asc|desc` and the filters below, and return
`{ content, page, size, totalElements, totalPages }`.

## Endpoints

| Method | Path | Roles | Notes |
|---|---|---|---|
| POST | /auth/login | public | `{ email, password }` -> `{ token, tokenType, expiresInSeconds, user }` |
| POST | /auth/logout | any | Stateless: the client discards the token |
| GET | /auth/me | any | Current user |
| PUT | /auth/password | any | `{ currentPassword, newPassword }` (new one must be strong) |
| GET | /patients | A D R | `q`, `status`, `gender`. A doctor only sees patients with an appointment or encounter with them |
| GET | /patients/{id} | A D R | |
| GET | /patients/{id}/history | A D R | Appointments, encounters and invoices (limited for doctors / receptionists) |
| POST | /patients | A R | |
| PUT | /patients/{id} | A R | |
| DELETE | /patients/{id} | A | 409 if the patient has appointments, encounters or invoices |
| GET | /doctors, /doctors/{id} | A D R | `q`, `status`, `specialization` |
| POST, PUT, DELETE | /doctors[/{id}] | A | |
| GET | /appointments | A D R | `q`, `doctorId`, `patientId`, `status`, `date`, `from`, `to`. A doctor only sees their own |
| GET | /appointments/{id} | A D R | |
| POST | /appointments | A R | 30-minute slots; 409 when the doctor is already booked |
| PUT | /appointments/{id} | A R | Only SCHEDULED / CONFIRMED can be edited |
| PATCH | /appointments/{id}/status | A D R | `{ status }`. R: CONFIRMED / CANCELLED. D: CONFIRMED / COMPLETED / NO_SHOW. A: all |
| DELETE | /appointments/{id} | A | 409 if an invoice exists |
| GET | /encounters, /encounters/{id} | A D | |
| POST, PUT | /encounters[/{id}] | A D | Diagnosis, notes, prescription, follow-up date |
| GET | /invoices, /invoices/{id} | A D | A doctor only sees invoices of their own appointments |
| POST | /invoices | A | Total is calculated on the server |
| PATCH | /invoices/{id}/payment-status | A | `{ paymentStatus, paymentMethod, amountPaid }` |
| GET | /dashboard/stats | A D R | Content depends on the role |
| GET, POST, PUT | /users[/{id}] | A | Manage login accounts |

No real payment is processed; invoices only record what was paid.
