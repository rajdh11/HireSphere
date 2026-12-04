# HireSphere — Full-Stack Applicant Tracking System (ATS)

HireSphere is a full-stack MERN recruitment and Applicant Tracking System connecting **Candidates**, **Recruiters**, and **Admins** across the complete hiring lifecycle—from job discovery and skill matching to interview scheduling, evaluation scorecards, real-time notifications, and offer letter PDF generation.

## Live Deployments

- **Frontend (Vercel)**: [https://client-nine-bice-18.vercel.app/](https://client-nine-bice-18.vercel.app/)
- **Backend API (Render)**: [https://hiresphere-8oac.onrender.com](https://hiresphere-8oac.onrender.com)

## Tech Stack

- **Frontend**: React, Vite, React Router, Axios, Bootstrap 5, Lucide Icons, Socket.IO Client
- **Backend**: Node.js, Express 5, MongoDB & Mongoose, JWT, bcryptjs, Multer, Cloudinary, Socket.IO, PDFKit, pdf-parse

## Key Features

- **Role-Based Access Control**: Candidate, Recruiter, and Admin dashboards with JWT authentication, password reset, and account deactivation.
- **Candidate Workflow**: Profile builder with completion %, profile picture upload, PDF resume upload & parsing (preview before saving), job search/filters/pagination, transparent Skill Match %, saved jobs, application tracking, `.ics` interview calendar export, and downloadable Offer Letter PDFs.
- **Recruiter ATS**: Company verification gate, job CRUD, applicant filtering, status pipeline (`Applied` → `Under Review` → `Shortlisted` → `Interview Scheduled` → `Selected` / `Rejected`), internal notes, multi-round interview scheduling & scorecards, and hiring funnel analytics.
- **Admin Moderation**: Company verification queue, user suspension/activation, job moderation, reported jobs/users review, and platform-wide MongoDB aggregation analytics.
- **Real-Time Notifications**: Socket.IO live alerts for application status changes and interview updates.

## Environment Variables (`server/.env`)

```env
PORT=5000
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret
CLIENT_URL=https://client-nine-bice-18.vercel.app
```

## Local Setup

### 1. Backend
```bash
cd server
npm install
npm start
```

### 2. Frontend
```bash
cd client
npm install
npm run dev
```
