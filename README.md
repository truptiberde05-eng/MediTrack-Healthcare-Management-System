# MediTrack - Healthcare Management System

A full-stack clinic management application: patients, doctors, appointments, clinical encounters and billing,
with role-based access for **Admin**, **Doctor** and **Receptionist**.

> Learning / portfolio project. All data is fictional. It is **not** certified for real patient data and makes no
> HIPAA (or other) compliance claim.

**Honest status:** see [PROJECT_PROGRESS.md](PROJECT_PROGRESS.md) for exactly what was run and what was not.
In short: the database scripts and the frontend (type-check, build, 105 tests) were verified; the Spring Boot backend
was written but **could not be compiled or run in the build environment** (no access to Maven Central), so run
`mvn test` yourself first (see Testing).

## Technology

| Layer | Stack |
|---|---|
| Frontend | React 19, TypeScript, Vite, Material UI, Redux Toolkit, Redux-Saga, React Router, Axios, React Hook Form + Yup, Recharts |
| Backend | Java 17, Spring Boot 3.5, Spring Security (JWT, BCrypt), Spring Data JPA / Hibernate, Bean Validation, Maven |
| Database | PostgreSQL (database `meditrack`, 8 tables) |
| Tests | Vitest + React Testing Library; JUnit 5 + Mockito + MockMvc |

## Architecture

```
React component -> Redux action -> Saga -> Axios service --HTTP + JWT--> Spring controller
   -> service (business rules) -> repository (JPA) -> PostgreSQL
```

* Controllers validate input (`@Valid`) and check roles (`@PreAuthorize`); services hold the business rules;
  repositories talk to the database; DTO records separate the API from the entities.
* The JWT is sent as `Authorization: Bearer ...`. The user is reloaded from the database on every request, so disabling
  an account takes effect immediately.
* The frontend hides what a role cannot use, but the backend is what actually enforces it.

## Folder structure

```
MediTrack-Healthcare-Management-System/
  backend/    Spring Boot app (src/main/java/com/meditrack/{config,controller,service,repository,entity,dto,mapper,security,exception,validation})
              config/application.properties.example   <- copy to application.properties (git-ignored)
  frontend/   React app (src/{components,pages,features,services,store,routes,validation,utils,test})
  database/   schema.sql, seed.sql (also embedded in backend resources)
  docs/       API.md
  README.md  PROJECT_SETUP.md  PROJECT_PROGRESS.md  .env.example  .gitignore
```

## Prerequisites

JDK **17+**, Maven 3.9+, Node.js 20+ (npm), PostgreSQL 14+ (16 tested for the SQL), Git.
Step-by-step Windows instructions: [PROJECT_SETUP.md](PROJECT_SETUP.md).

## Quick start

1. Create the database: `CREATE DATABASE meditrack;` (pgAdmin or `psql -U postgres`).
2. Configure secrets (never committed): copy `backend/config/application.properties.example` to
   `backend/config/application.properties` and fill in your DB password, a JWT secret (32+ characters) and demo-account
   passwords. Environment variables work too (see `.env.example`).
3. Backend: `cd backend` then `mvn spring-boot:run`. Tables and sample data are created on startup (the scripts are safe to re-run).
4. Frontend: `cd frontend`, `npm install`, `npm run dev` -> http://localhost:5173.
5. Log in with the demo e-mails below and the passwords **you** configured.

| Role | E-mail |
|---|---|
| Admin | admin@meditrack.com |
| Doctor | doctor@meditrack.com (Dr. Priya Nair) |
| Receptionist | reception@meditrack.com |

If you do not set a demo password, that account is not created (you will have no way to log in, so set at least the admin one).

## Environment variables

| Variable | Purpose | Default |
|---|---|---|
| DB_URL | JDBC URL | jdbc:postgresql://localhost:5432/meditrack |
| DB_USERNAME | DB user | postgres |
| DB_PASSWORD | DB password | **none - required** |
| JWT_SECRET | Token signing secret, 32+ chars | **none - required, app refuses to start without it** |
| JWT_EXPIRATION_MINUTES | Token lifetime | 480 |
| CORS_ALLOWED_ORIGINS | Allowed browser origins | http://localhost:5173,http://127.0.0.1:5173 |
| DEMO_ADMIN_PASSWORD / DEMO_DOCTOR_PASSWORD / DEMO_RECEPTIONIST_PASSWORD | Create demo accounts | none (account skipped) |
| VITE_API_URL (frontend/.env) | API base URL | http://localhost:8080/api |

## Roles and permissions

| Capability | Admin | Doctor | Receptionist |
|---|:-:|:-:|:-:|
| View patients | all | assigned only | all |
| Register / edit patients | yes | no | yes |
| Delete patients | yes | no | no |
| Manage doctors | yes | no | view |
| Schedule / edit appointments | yes | no | yes |
| Change appointment status | all | confirm, complete, no-show (own) | confirm, cancel |
| Encounters (clinical notes) | yes | yes (own patients) | no |
| View invoices | yes | own appointments | no |
| Create invoices / record payment | yes | no | no |
| Manage user accounts | yes | no | no |

## API

See [docs/API.md](docs/API.md) for every endpoint, its roles and the error format.

## Testing

```bash
# Frontend (executed: 105 passing)
cd frontend && npm test && npm run build

# Backend (written, NOT yet executed by the author - run this first on your machine)
cd backend && mvn test
```

Backend tests: service rules (appointment conflicts and status transitions, invoice totals and payments, login and
password change), JWT service, password-strength validator, demo seeder, and a MockMvc test of the real security rules
(401 / 403 / validation errors). Repository/PostgreSQL behaviour was verified directly with SQL against PostgreSQL 16
(see PROJECT_PROGRESS.md).

## Troubleshooting

| Problem | Fix |
|---|---|
| `JWT secret is missing or too short` on startup | Set `app.jwt.secret` / `JWT_SECRET` to 32+ characters |
| `password authentication failed for user "postgres"` | Wrong DB password in your config |
| `database "meditrack" does not exist` | Create it (Quick start, step 1) |
| Port 8080 or 5173 in use | Stop the other program or change `server.port` / the Vite port |
| Login returns 401 | Check the demo password you configured; accounts are only created when a password is set and the e-mail is new (an existing account keeps its old password) |
| Browser shows a CORS error | Add your frontend origin to `CORS_ALLOWED_ORIGINS` |
| "Cannot reach the server" in the UI | Backend not running, or wrong `VITE_API_URL` |
| `release version 17 not supported` | Use JDK 17 or newer (`java -version`) |
| Maven cannot download dependencies | Check your internet / proxy settings |
