# MediTrack - Windows setup guide (beginner friendly)

## 1. Install the tools

| Tool | Why | Check |
|---|---|---|
| JDK 17 or newer (e.g. Temurin) | runs the backend | `java -version` |
| Apache Maven | builds the backend (IntelliJ also bundles it) | `mvn -v` |
| Node.js LTS | runs the frontend | `node -v` and `npm -v` |
| PostgreSQL + pgAdmin | database | open pgAdmin |
| Git | version control | `git --version` |
| VS Code (frontend) / IntelliJ IDEA Community (backend) | editors | |

Remember the password you set for the `postgres` user during the PostgreSQL install.

## 2. Create the database

pgAdmin -> Servers -> PostgreSQL -> right-click Databases -> Create -> Database -> name `meditrack`.
(Or in a terminal: `psql -U postgres -c "CREATE DATABASE meditrack;"`.)
You do not need to create tables; the backend creates them and loads sample data when it starts.

## 3. Extract and configure

1. Extract the ZIP, e.g. to `C:\Projects\MediTrack-Healthcare-Management-System`.
2. In `backend\config`, copy `application.properties.example` to `application.properties`.
3. Edit it: your PostgreSQL password, a JWT secret, and passwords for the demo accounts.
   Make up a secret: PowerShell: `-join ((48..57)+(65..90)+(97..122) | Get-Random -Count 48 | % {[char]$_})`.
   This file is ignored by Git. Never put these values in code, README or screenshots.

## 4. Run the backend

```powershell
cd backend
mvn test              # first time: check everything passes
mvn spring-boot:run   # starts on http://localhost:8080
```

Wait for `Started MediTrackApplication`. In IntelliJ you can also open the `backend` folder and run the main class.

## 5. Run the frontend

```powershell
cd frontend
npm install
npm run dev           # http://localhost:5173
```

## 6. Log in

Use `admin@meditrack.com`, `doctor@meditrack.com` or `reception@meditrack.com` with the passwords from step 3.
Stop the apps with Ctrl+C. Your data stays in PostgreSQL, so it is still there after a restart.

## 7. Push to GitHub

```powershell
cd C:\Projects\MediTrack-Healthcare-Management-System
git init
git add .
git status            # check that backend/config/application.properties and node_modules are NOT listed
git commit -m "Initial commit: MediTrack healthcare management system"
git branch -M main
git remote add origin https://github.com/<your-username>/MediTrack-Healthcare-Management-System.git
git push -u origin main
```

## How the pieces talk (for interviews)

1. You click "Register patient" -> the form (React Hook Form + Yup) validates in the browser.
2. A Redux action is dispatched; a Saga picks it up and calls the Axios service.
3. Axios adds `Authorization: Bearer <JWT>`; Spring Security's filter validates the token and loads the user.
4. `@PreAuthorize` checks the role, `@Valid` checks the body, the service applies business rules, JPA saves to PostgreSQL.
5. The response flows back; the Saga puts it in the Redux store and the UI re-renders (or shows the error message).

JWT = a signed token proving who you are, so the server stores no session. BCrypt = one-way password hashing.

## Debugging tips

* Browser DevTools -> Network tab shows each API call, its status and JSON error.
* Backend errors print in the terminal that runs `mvn spring-boot:run`.
* `npm test` / `mvn test` after each change.
