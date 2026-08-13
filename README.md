# Mediflow

Hospital management platform for doctors and patients, backed by MongoDB Atlas.

## Setup

1. Copy `.env.template` to `.env.local`.
2. Add your MongoDB Atlas connection string and a random JWT secret.
3. Allow your deployment server's IP address in MongoDB Atlas Network Access.
4. Run `npm install`.
5. Run `npm run dev`.

## Included

- Doctor and patient account creation
- Protected administrator account bootstrap
- Administrator approval for doctor accounts
- Login throttling and hardened session cookies
- User-managed password changes
- Secure role-based sessions
- Doctor and patient dashboards
- Appointment requesting, listing, and status updates
- Medical record and prescription-ready collections
- Doctor directory
- MongoDB indexes and health endpoint
- Responsive patient and clinical interfaces

## Required environment variables

- `MONGODB_URI`
- `MONGODB_DB`
- `JWT_SECRET`
- `ADMIN_EMAIL`

## Create the administrator

Set `ADMIN_EMAIL` in `.env.local` to the email address that should own the administrator account. Restart the application, then register normally with that exact email address. The server assigns the administrator role; it is never selectable in the public form.

Never commit `.env.local` or production secrets.
