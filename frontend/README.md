# SeatLock frontend

React 18 + Vite + Tailwind CSS 3. Runs on mock data, not connected to the backend yet.

## Run

    npm install
    npm run dev

Open http://localhost:5173

## Prototype logins

Any email with password `seatlock`. `admin@seatlock.com` gets the admin role.

## Connecting the backend later

Everything the UI needs from a server lives in `src/api.js` (seats, holds, bookings) and `src/auth.jsx` (login, register, logout).
Replace the bodies of these functions with `fetch` calls to your routes and keep the same return shapes:

- `getSeats(eventId)` -> `GET /api/events/:eventId/seats`
- `holdSeats(eventId, seatIds)` -> `POST /api/holds/:eventId`
- `releaseSeats(eventId, seatIds)` -> `DELETE /api/holds/:eventId`
- `subscribe(eventId, handler)` -> socket.io `event:join`, listening to `seats:held` and `seats:released`
- login/register/logout -> `/api/auth/*` with `credentials: 'include'`
