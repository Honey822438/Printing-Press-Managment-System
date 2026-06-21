# Salary Management System

A full-stack employee management and salary system built with modern technologies.

## Tech Stack

### Backend
- Node.js
- Express.js
- MongoDB
- Mongoose
- JWT Authentication

### Frontend
- React 18
- Vite
- TypeScript
- Tailwind CSS
- Shadcn UI
- Framer Motion
- React Router
- Axios

## Features

- Employee Management
- Attendance Tracking
- Salary Calculation
- Advance Management
- Cashbook
- Client Management
- Order Management
- Reports

## Getting Started

### Prerequisites

- Node.js (v18 or later)
- MongoDB (running locally or MongoDB Atlas)

### Backend Setup

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create a `.env` file in the backend directory (already created, but you can update it):
   ```
   PORT=5000
   MONGODB_URI=mongodb://localhost:27017/salary-system
   JWT_SECRET=your_jwt_secret_key
   ```

4. Start the backend server:
   ```bash
   npm run dev
   ```

### Frontend Setup

1. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the frontend development server:
   ```bash
   npm run dev
   ```

## Usage

- Open your browser and go to `http://localhost:3000`
- Login with default credentials:
  - Username: `admin`
  - Password: `admin123`

## Project Structure

```
Salary-System/
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── models/
│   ├── routes/
│   ├── middleware/
│   ├── server.js
│   └── package.json
└── frontend/
    ├── src/
    │   ├── components/
    │   ├── pages/
    │   ├── context/
    │   └── lib/
    └── package.json
```
