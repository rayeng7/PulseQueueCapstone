# PulseQueue — Smart Queue & Appointment Management for Local Clinics

Full-stack web application built with **MongoDB, Express, React (Vite + React Router), Node.js, and Socket.io**.

## Key Architecture Decisions
1. **Custom Express Authentication**: Implemented using `bcryptjs` password hashing and `express-session` (backed by `connect-mongo`) with Role-Based Access Control (`ADMIN` and `STAFF` roles), plus guest patient session tokens—no Clerk or Auth.js.
2. **Real-Time WebSockets (No SMS/Twilio)**: All live queue notifications, status changes (`WAITING` -> `CALLED` -> `COMPLETED` / `NO_SHOW`), and audio/visual browser alerts are pushed instantly via **Socket.io**.
3. **Standard Express & React Router**: Replaces Next.js with a clean Express REST API (`/api/auth`, `/api/clinics`, `/api/queue`) and a React SPA using `react-router-dom`.

## Setup & Run

### 1. Backend
```bash
cd backend
cp .env.example .env
npm install
npm run seed   # Optional: creates a demo clinic, admin, staff, and sample patients
npm run dev
```

### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```
