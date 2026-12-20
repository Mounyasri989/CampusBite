# CampusBite — Campus Food Ecosystem

**Eat Together. Spend Smarter. Waste Less.**

CampusBite combines CampusCircle group orders, LastBite surplus-food deals, restaurant partner dashboards and an admin portal.

## Stack
- React + Vite frontend
- Node.js + Express API
- Supabase PostgreSQL database
- Supabase Auth for student, partner and admin login
- Supabase Storage bucket (`campusbite-media`) provisioned for media
- Socket.IO for live UI refresh events

## 1. Create and configure Supabase

1. Create a project at [Supabase](https://supabase.com/).
2. Open **SQL Editor** in your Supabase dashboard.
3. Run the complete `supabase/schema.sql` file from this repository.
4. Open **Project Settings → API** and copy the Project URL, anon/public key and service_role/secret key.
5. In **Authentication → Providers → Email**, decide whether email confirmation is required. If enabled, new users must verify their email before they can sign in. If disabled for a local demo, registration returns a session immediately.

The SQL creates `users`, `deals`, and `group_orders`, enables Row Level Security, creates useful indexes, provisions the `campusbite-media` storage bucket and adds the atomic `reserve_deal` database function. The app's Express server accesses database tables using the service-role key; this key must remain server-side and must never be placed in a `VITE_` variable or committed to Git.

## 2. Backend

```bash
cd server
cp .env.example .env
```

Fill `server/.env`:

```env
PORT=5000
SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY=YOUR_SUPABASE_SERVICE_ROLE_KEY
CLIENT_URL=http://localhost:5173
```

Then install and start:

```bash
npm install
npm run seed
npm run dev
```

Demo accounts are created by the seed script (password `Campus123!`):
- Student: `student@campusbite.demo`
- Partner: `partner@campusbite.demo`
- Pending partner: `pending@campusbite.demo`
- Admin: `admin@campusbite.demo`

`npm run seed:fresh` clears demo deals and group orders, then recreates demo data. It retains user accounts.

## 3. Frontend

```bash
cd client
cp .env.example .env
npm install
npm run dev
```

Open `http://localhost:5173`. The frontend continues to call the existing Express API, so the current portal routes and UI are retained.

## 4. Verify the database connection

Start the backend and open:

`http://localhost:5000/api/health`

A successful response includes:

```json
{
  "status": "ok",
  "service": "CampusBite API",
  "database": "connected",
  "provider": "Supabase PostgreSQL"
}
```

Register a test user, then inspect the `users` table in Supabase Table Editor. Create a deal or group order and verify it appears in `deals` or `group_orders`.

## Important implementation notes

- Supabase Auth issues the access token. Express validates it with Supabase Auth and loads the matching application profile from `users`.
- Passwords are no longer stored or hashed by CampusBite; Supabase Auth manages credentials.
- Partner deal and group-order access is scoped by the authenticated partner UUID, not a restaurant-name match.
- LastBite reservations use a PostgreSQL row lock inside `reserve_deal`, preventing two concurrent requests from overselling the same inventory.
- Reservation and group participant/item arrays are currently stored as JSONB columns in PostgreSQL to preserve the existing API and UI data contract during migration. They can be normalized into separate tables in a later schema revision if advanced reporting is required.
- The `campusbite-media` Storage bucket is provisioned. The current partner form still accepts image URLs; a file-upload UI is not part of this migration.
- Payment remains simulated; no real payment gateway is connected.
