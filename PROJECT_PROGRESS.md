# MediTrack - Project progress and verification log

Legend: VERIFIED = actually executed here and passed; WRITTEN = code exists but was not executed; NOT DONE.

## Environment limits
The build workspace could not reach Maven Central (HTTP 403 from the network proxy), so **no Maven build or Java test
could be run** (re-checked several times). Java was only syntax-parsed with `javac -proc:none`, which does not prove it compiles.

## Modules

| Module | Backend | Frontend | Database |
|---|---|---|---|
| Authentication / JWT / roles | WRITTEN | VERIFIED (tests) | - |
| Dashboard | WRITTEN | VERIFIED (build/typecheck) | - |
| Patients | WRITTEN | VERIFIED (page + form tests) | VERIFIED |
| Doctors | WRITTEN | VERIFIED (build/typecheck) | VERIFIED |
| Appointments | WRITTEN | VERIFIED (saga + permission tests) | VERIFIED (double-booking constraint) |
| Encounters | WRITTEN | VERIFIED (build/typecheck) | VERIFIED |
| Billing | WRITTEN | VERIFIED (saga/build) | VERIFIED |
| User management / profile | WRITTEN | VERIFIED (build/typecheck) | - |

## Executed and passed
* PostgreSQL 16: `schema.sql` and `seed.sql` each run twice with no errors; the second seed inserted 0 rows (idempotent).
  Row counts: 3 roles, 5 doctors, 12 patients, 16 appointments, 7 encounters, 6 invoices, 3 invoice items.
  Invoice totals matched their components; the double-booking index, a cancelled-slot reuse, the gender check and the unique patient e-mail all behaved as designed.
* Frontend `tsc` type-check: clean. `npm run build` (tsc -b + vite build): success.
* Frontend `vitest run`: **105 tests passed in 9 files** (validation schemas, API client, permissions and navigation, formatters, sagas, login page, route guards, patients page, patient form).

## Written but NOT executed
* All Java code (compile, startup, endpoints).
* Backend tests under `backend/src/test` (StrongPasswordValidator, JwtService, AppointmentService, InvoiceService, AuthService, DemoUserSeeder, PatientController security with MockMvc). They may need small fixes on first `mvn test`.
* Frontend and backend working together, login with the demo accounts, persistence across a backend restart, and the UI in a real browser (no screenshots were taken, so none are included).

## Known limitations
* Not tested: Encounter/Billing/Appointment/Doctor/User pages with component tests (only type-checked and built).
* No repository tests against PostgreSQL through JPA; SQL-level checks only.
* No refresh tokens; the session ends when the JWT expires (default 8 hours) or on a 401.
* Autocomplete lookups in forms call the services directly rather than through sagas.
* Demo accounts exist only when you configure their passwords; no credentials are stored in the repository.
* Not a HIPAA-compliant system.
