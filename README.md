# Finstinct SaaS

A full-stack financial literacy SaaS platform built with React, Node.js, Prisma, and Supabase.

## Project Structure

- `frontend/`: React + Vite application (UI)
- `backend/`: Node.js + Express application (API)

## Getting Started

### Prerequisites
- Node.js (v18+)
- PostgreSQL Database
- Supabase Project
- Stripe Account

### Backend Setup
1. Navigate to `backend/`
2. Copy `.env.example` to `.env` and fill in credentials.
3. Install dependencies:
   ```bash
   npm install
   ```
4. Run migrations:
   ```bash
   npx prisma migrate dev
   ```
5. Start server:
   ```bash
   npm start
   ```

### Frontend Setup
1. Navigate to `frontend/`
2. Copy `.env.example` to `.env` and fill in Supabase keys.
3. Install dependencies:
   ```bash
   npm install
   ```
4. Start dev server:
   ```bash
   npm run dev
   ```

## Deployment

- **Frontend**: Deploy to Vercel (Root directory: `frontend`).
- **Backend**: Deploy to Railway/Render (Root directory: `backend`).
