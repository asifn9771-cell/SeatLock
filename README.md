# SeatLock — Phase 2

This phase adds the working real-time seat-hold backend on top of Phase 1 authentication.

## Run

1. In `backend`, copy `.env.example` to `.env` and set real values.
2. Run `npm install` and `npm start`.
3. Use MongoDB as a replica set (MongoDB Atlas works), because holding multiple seats is an all-or-nothing database transaction.

## Main API

- `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`
- `GET /api/events?city=&language=&genre=&date=YYYY-MM-DD&search=`
- `GET /api/events/:eventId`, `GET /api/events/:eventId/seats`
- `POST /api/events` (admin): create an event plus `seatLayout`
- `POST /api/holds/:eventId` (signed-in user): `{ "seatIds": ["..."] }`
- `DELETE /api/holds/:eventId` (signed-in user): optional `{ "seatIds": ["..."] }`

Socket clients join with `event:join` and an event id. They receive `seats:held` and `seats:released`. On reconnect, call `GET /api/events/:eventId/seats`; that endpoint treats MongoDB as the source of truth.

## Example admin event body

```json
{
  "name":"Skyline Live", "date":"2027-01-10T19:00:00.000Z", "venue":"City Arena",
  "city":"mumbai", "language":"hindi", "genre":"music", "durationMinutes":150, "price":300,
  "seatLayout":[
    {"seatNumber":"A1","seatType":"standard","price":300},
    {"seatNumber":"A2","seatType":"premium","price":500}
  ]
}
```
