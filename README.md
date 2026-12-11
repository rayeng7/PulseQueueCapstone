# PulseQueue — Smart Queue & Appointment Management for Local Clinics

PulseQueue is a full-stack web application that helps local clinics manage patient queues and allows patients to check in virtually and track their queue position in real time.

## Live Demo & Links

- **Live Frontend:** https://pulsequeuecapstone.netlify.app
- **Backend API:** https://pulsequeuecapstone.onrender.com
- **API Health Check:** https://pulsequeuecapstone.onrender.com/api/health
- **GitHub Repository:** https://github.com/rayeng7/PulseQueueCapstone

## Technologies Used

- **Frontend:** React, Vite, React Router, Tailwind CSS
- **Backend:** Node.js, Express.js
- **Database:** MongoDB with Mongoose
- **Authentication:** bcryptjs, express-session, connect-mongo
- **Real-Time Communication:** Socket.io

## Key Features

- Clinic registration and administration.
- Role-based authentication for ADMIN and STAFF.
- Public directory displaying all available clinics.
- Virtual patient check-in.
- Real-time queue management and updates.
- Live patient status tracking.
- Estimated waiting time calculation.
- Audio and visual browser notifications.
- Clinic settings management, including opening and pausing check-ins.
- Staff management.

## Key Architecture Decisions

1. **Custom Express Authentication:** Implemented using `bcryptjs` password hashing and `express-session` (backed by `connect-mongo`) with Role-Based Access Control (`ADMIN` and `STAFF` roles), plus guest patient session tokens—no Clerk or Auth.js.

2. **Real-Time WebSockets (No SMS/Twilio):** All live queue notifications, status changes (`WAITING` → `CALLED` → `COMPLETED` / `NO_SHOW`), and audio/visual browser alerts are pushed instantly via **Socket.io**.

3. **Standard Express & React Router:** Uses a clean Express REST API (`/api/auth`, `/api/clinics`, `/api/queue`) and a React SPA using `react-router-dom`.

## Project Structure

```text
PulseQueueCapstone/
├── backend/
│   ├── models/
│   ├── routes/
│   ├── middleware/
│   ├── server.js
│   └── package.json
├── frontend/
│   ├── public/
│   ├── src/
│   ├── package.json
│   └── vite.config.js
├── .gitignore
└── README.md
```

## Setup & Run Locally

### 1. Clone the Repository

```bash
git clone https://github.com/rayeng7/PulseQueueCapstone.git
cd PulseQueueCapstone
```

### 2. Backend Setup

```bash
cd backend
cp .env.example .env
npm install
```

Configure the environment variables in `backend/.env`, then run:

```bash
npm run seed   # Optional: creates demo data
npm run dev
```

### 3. Frontend Setup

Open another terminal:

```bash
cd frontend
npm install
```

Create a `frontend/.env` file:

```env
VITE_API_URL=http://localhost:5000
```

Then start the development server:

```bash
npm run dev
```

## Environment Variables

### Backend (`backend/.env`)

```env
MONGO_URI=your_mongodb_connection_string
SESSION_SECRET=your_session_secret
CLIENT_URL=http://localhost:5173
NODE_ENV=development
```

### Frontend (`frontend/.env`)

```env
VITE_API_URL=http://localhost:5000
```

**Note:** Never commit `.env` files or expose database credentials, session secrets, or other sensitive information.

## Deployment

- **Frontend:** Deployed using Netlify.
- **Backend:** Deployed using Render.
- **Database:** Hosted on MongoDB Atlas.

Production environment variables must be configured in the respective hosting dashboards.

## License

This project was developed as a software engineering project.