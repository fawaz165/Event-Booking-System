# Test Report — EventPass (Event Ticket Booking System)

## Summary

| Suite | Framework | Test Files | Passed | Failed | Notes |
| --- | --- | ---: | ---: | ---: | --- |
| Backend API & Services | Vitest + Supertest + `node:sqlite` | 4 | 39 | 0 | Real file-backed temporary SQLite DB per suite |
| Frontend React SPA | Vitest + React Testing Library + jsdom | 7 | 12 | 0 | Component, modal, and API client behavior tests |
| Live Browser E2E | Headless Chrome via CDP | 1 flow | Verified | 0 | Auth, search/filter, booking, cancellation, admin UI |
| **Total** | | **11** | **51** | **0** | All builds (`tsc` & `vite build`) pass |

## Backend Test Results (`npm run test:coverage --prefix backend`)

- `tests/auth.test.ts` — **10 passed**
  - User registration with normalized email, JWT return, and password hash omission
  - Privilege escalation prevention (`role: "admin"` ignored on public signup)
  - Duplicate email conflict (`409 Conflict`)
  - Validation errors for malformed email, short password, missing name (`400 Bad Request`)
  - User login success (`200 OK`), wrong password (`401`), non-existent user (`401`), missing fields (`400`)
  - Authenticated profile retrieval (`GET /api/auth/me`) and token rejection (`401`)
- `tests/events.test.ts` — **11 passed**
  - Protected route enforcement (`401`) on `GET /api/events` and `GET /api/events/search`
  - Admin RBAC enforcement (`403`) on create, update, and delete
  - Event creation with all required fields and normalized event code
  - Case-insensitive unique `eventCode` enforcement (`409 Conflict`)
  - Validation of negative `ticketPrice`, non-integer `seatsAvailable`, and invalid `dateTime`
  - Chronological upcoming-only listing by default and `?includePast=true` support
  - Multi-criteria search by `name`, `venue`, `category`, date range, and price range
  - Event updates preserving own `eventCode`, rejecting colliding `eventCode`, and delete/404 handling
- `tests/bookings.test.ts` — **13 passed**
  - Ticket booking decrements `seatsAvailable` and freezes historical `totalPrice` at booking time
  - Rejection of non-integer, zero, or negative ticket counts without mutating `seatsAvailable`
  - Rejection when requested tickets exceed `seatsAvailable` without mutating `seatsAvailable`
  - Concurrent `Promise.all` booking race test confirming atomic transactions prevent overselling
  - Past-event booking rejection (`400`) and non-existent event handling (`404`)
  - Admin seat addition (`POST /api/events/:id/add-seats`), non-admin `403`, invalid count `400`
  - User-scoped `GET /api/bookings/me` with joined event metadata
  - Booking cancellation restores seats atomically and prevents cancelling twice (`409`)
  - Ownership enforcement (`403` when another user or non-owner admin attempts cancellation)
  - Rejection of cancellation after an event has already started (`400`)
- `tests/edgeCases.test.ts` — **5 passed**
  - Rejection of `:memory:` or empty SQLite paths
  - Health endpoint (`GET /api/health`)
  - Malformed JSON body handling (`400 INVALID_JSON`)
  - Non-numeric route IDs, `minPrice > maxPrice`, and `startDate > endDate` search validation
  - Idempotent database seeding verification

### Backend V8 Code Coverage

```text
All files          | 91.56% Stmts | 83.52% Branch | 98.93% Funcs | 91.56% Lines
src/app.ts         | 100%         | 100%          | 100%         | 100%
src/routes/*       | 100%         | 100%          | 100%         | 100%
src/repositories/* | 95.37%       | 81.35%        | 100%         | 95.37%
src/services/*     | 91.58%       | 84.53%        | 100%         | 91.58%
src/utils/*        | 96.77%       | 93.75%        | 100%         | 96.77%
```

## Frontend Test Results (`npm test --prefix frontend`)

- `src/__tests__/AuthPage.test.tsx` — **2 passed** (Sign-in submission & registration mode switch)
- `src/__tests__/EventCard.test.tsx` — **4 passed** (Details rendering, Sold Out disabled state, Past/Started disabled state, Admin-only controls)
- `src/__tests__/BookTicketsModal.test.tsx` — **2 passed** (Quantity stepper live total calculation, clearable input while typing, and empty-submission validation)
- `src/__tests__/AddSeatsModal.test.tsx` — **1 passed** (Clearable seats input while editing, empty-submission validation, and seat addition submission)
- `src/__tests__/EventSearchBar.test.tsx` — **1 passed** (Category pill filter, keyword search, and reset callback)
- `src/__tests__/MyBookingsPage.test.tsx` — **1 passed** (Cancel button rendered exclusively on confirmed upcoming bookings)
- `src/__tests__/client.test.ts` — **1 passed** (Timezone-safe local-day bounds for `YYYY-MM-DD` `startDate`/`endDate` search query serialization)
