# EventPass — Event Ticket Booking System

A full-stack **Event Ticket Booking System** built with **Test-Driven Development (TDD)** using **Node.js + TypeScript + Express + SQLite** for the RESTful backend API and **React + TypeScript + Tailwind CSS + Vite** for the single-page frontend application.

---

## Key Features

### Backend REST API (`/api`)
- **JWT Authentication & Role-Based Access Control (RBAC)**
  - Public registration (`POST /api/auth/register`) always assigns the standard `user` role (preventing privilege escalation).
  - Password hashing with `bcryptjs` and stateless JWT bearer tokens (`POST /api/auth/login`, `GET /api/auth/me`).
  - Protected `/api/events` and `/api/bookings` endpoints, with Admin-only guards on event creation, updates, deletion, and seat allocation.
- **Persistent File-Backed SQLite Database (`node:sqlite`)**
  - Uses a real disk-backed SQLite database (`backend/data/events.db`) with WAL mode and foreign key constraints enabled (rejects `:memory:` paths).
- **Atomic Transactions & Business Rules**
  - **Unique Event Code**: Case-insensitive uniqueness check on `eventCode` across create and update (`409 Conflict` on duplicates).
  - **Ticket Validation**: Only whole numbers `>= 1` not exceeding `seatsAvailable` are accepted; failed requests never mutate seat inventory.
  - **Past Event Protection**: Events whose `dateTime` has already passed cannot be booked (`400 Bad Request`).
  - **Historical Booking Records**: Stores user, event, ticket count, frozen `totalPrice` (price at booking time × tickets), `bookedAt`, and `status` (`confirmed` | `cancelled`).
  - **Atomic Seat Inventory & Cancellation**: Booking and cancellation run inside `BEGIN IMMEDIATE` SQLite transactions. Only the booking owner can cancel before the event starts, restoring seats and blocking duplicate cancellations (`409 Conflict`).

### Frontend SPA (`React + Tailwind CSS`)
- **Authentication Screen**: Clean Sign In / Create Account flow with development-only 1-click demo credential fillers for Attendee and Admin accounts.
- **Upcoming Events Dashboard**: Responsive card grid with category accents, seat availability warnings, and disabled **Sold Out** / **Event Started** booking buttons.
- **Multi-Criteria Live Search & Filtering**: Filter by keyword (name/venue/code), category (`concert`, `conference`, `sports`, `theatre`), venue, date range, and price range.
- **Interactive Booking Modal**: Quantity stepper with live total calculation and instant seat count updates.
- **My Bookings Page**: Displays active spend/summary cards, booking status badges, and self-service **Cancel Booking** actions for eligible upcoming confirmed reservations.
- **Admin Controls**: Create, edit, and delete events, add seats (`+10`, `+25`, `+50`, `+100`, or custom), and toggle past events visibility.

---

## Project Structure

```text
├── backend/
│   ├── src/
│   │   ├── config/          # Environment loading
│   │   ├── controllers/     # HTTP request/response handlers
│   │   ├── db/              # SQLite schema initialization & idempotent seeder
│   │   ├── middleware/      # JWT auth, Admin RBAC, centralized error handler
│   │   ├── repositories/    # SQLite data access & transaction wrapper
│   │   ├── routes/          # Express route definitions
│   │   ├── services/        # Business rules & validation
│   │   ├── types/           # Domain TypeScript types
│   │   ├── utils/           # Error classes & validation helpers
│   │   ├── app.ts           # Express app factory
│   │   └── server.ts        # Server entrypoint
│   └── tests/               # Vitest + Supertest integration tests
├── frontend/
│   └── src/
│       ├── api/             # Typed REST client
│       ├── components/      # Navbar, EventCard, SearchBar, Modals, Toast
│       ├── context/         # AuthContext (JWT persistence)
│       ├── pages/           # AuthPage, MyBookingsPage
│       └── __tests__/       # Vitest + React Testing Library tests
├── docs/
│   ├── screenshots/         # Real application screenshots
│   └── test-report.md       # Detailed test & coverage report
└── prompts/                 # Unmodified AI conversation logs
```

---

## Local Setup & Running Instructions

### Prerequisites
- **Node.js v22.13+** (uses Node's built-in `node:sqlite` `DatabaseSync` module; verified on Node `v22.16.0`)
- **npm 10+**

### Quick Start on Windows
Double-click [`start.bat`](start.bat) (or run `start.bat` from the repository root) to automatically install any missing dependencies, launch both the backend and frontend dev servers in separate terminal windows, and open `http://localhost:5173` in your browser.

### 1. Install Dependencies
From the repository root:
```bash
npm run install:all
```
*(Or install individually with `npm install --prefix backend` and `npm install --prefix frontend`.)*

### 2. Configure Environment (Optional)
Development defaults work out of the box. To customize, copy `backend/.env.example` to `backend/.env`:
```env
PORT=4000
NODE_ENV=development
JWT_SECRET=replace-with-a-random-secret-at-least-32-characters
DATABASE_PATH=./data/events.db
CORS_ORIGIN=http://localhost:5173
INITIAL_ADMIN_EMAIL=
INITIAL_ADMIN_PASSWORD=
```

### 3. Seed & Start the Backend API
The backend automatically initializes the SQLite database file and idempotently seeds local demo accounts and sample events on startup (you can also run `npm run seed` manually):
```bash
npm run dev:backend
```
The API listens on `http://localhost:4000` and writes SQLite data to `backend/data/events.db`.

### 4. Start the Frontend SPA
In a second terminal from the repository root:
```bash
npm run dev:frontend
```
Open `http://localhost:5173` in your browser (Vite proxies `/api/*` requests to `http://localhost:4000`).

## Railway Production Deployment

Deploy the existing backend and frontend as separate Railway services from this repository.

### Backend service

- Set the service root directory to `backend`.
- Use `npm run build` as the build command and `npm start` as the start command.
- Use Node.js 22.13 or later (enforced by the backend package engine requirement).
- Attach a persistent Railway Volume mounted at `/app/data`; SQLite, including its WAL files, must remain on persistent storage. Keep the backend to one replica when using this file-backed database.
- Set these service variables in Railway (do not commit production values):

| Variable | Production value |
| --- | --- |
| `NODE_ENV` | `production` |
| `JWT_SECRET` | A randomly generated secret with at least 32 characters |
| `DATABASE_PATH` | `/app/data/events.db` |
| `CORS_ORIGIN` | The exact public origin of the frontend, e.g. `https://your-frontend.up.railway.app` |
| `INITIAL_ADMIN_EMAIL` | Email for the first production admin |
| `INITIAL_ADMIN_PASSWORD` | A unique, strong password for the first production admin |
| `PORT` | Provided by Railway |

On a new database, both `INITIAL_ADMIN_EMAIL` and `INITIAL_ADMIN_PASSWORD` are required to create the first admin. Once an admin exists, restarts do not change its password or create another admin; the initial-admin variables may then be removed. Production startup still seeds sample events, but never seeds the documented local demo accounts. Use a fresh production volume rather than reusing a development database, since existing accounts are preserved. The JWT secret is validated before the database is opened and is never logged.

### Frontend service

- Set the service root directory to `frontend`.
- Use `npm run build` as the build command.
- Use `npx serve -s dist -l tcp://0.0.0.0:$PORT` as the start command to serve the built SPA.
- Set `VITE_API_URL` to the backend's public URL ending in `/api` (for example, `https://your-backend.up.railway.app/api`) as a build-time variable.
- Set the backend's `CORS_ORIGIN` to the frontend's exact public origin.

Use the Railway-generated HTTPS domains or custom domains for both services. Do not copy the development JWT fallback or local demo credentials into production settings.

### Development Demo Credentials (local only; never seeded in production)
| Role | Email | Password |
| --- | --- | --- |
| **Admin** | `admin@eventpass.dev` | `Admin@1234` |
| **Attendee** | `alex@eventpass.dev` | `User@1234` |

---

## API Endpoints Reference

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Register a new attendee (`user` role) |
| `POST` | `/api/auth/login` | Public | Authenticate and receive JWT |
| `GET` | `/api/auth/me` | Protected | Get logged-in user profile |
| `GET` | `/api/events` | Protected | List upcoming events (`?includePast=true` optional) |
| `GET` | `/api/events/search` | Protected | Search by `q`, `name`, `venue`, `category`, `startDate`, `endDate`, `minPrice`, `maxPrice` |
| `GET` | `/api/events/:id` | Protected | Get single event details |
| `POST` | `/api/events` | Admin | Create an event |
| `PUT` | `/api/events/:id` | Admin | Update event details |
| `DELETE` | `/api/events/:id` | Admin | Delete an event |
| `POST` | `/api/events/:id/book` | Protected | Book tickets (`{ "tickets": 2 }`) |
| `POST` | `/api/events/:id/add-seats` | Admin | Add seats (`{ "seats": 50 }`) |
| `GET` | `/api/bookings/me` | Protected | View logged-in user's bookings |
| `POST` | `/api/bookings/:id/cancel` | Protected (Owner) | Cancel a confirmed booking before event start |

---

## Running Tests & Builds

```bash
# Run all backend & frontend tests
npm test

# Run backend tests with V8 coverage report
npm run test:coverage --prefix backend

# Build both TypeScript backend and Vite production frontend
npm run build
```

See [docs/test-report.md](docs/test-report.md) for the full test breakdown and coverage metrics (**39/39 backend tests + 12/12 frontend tests = 51 passing tests**, with **91.56% statement/line coverage**, **83.52% branch coverage**, and **98.93% function coverage** on the backend).

---

## Screenshots

### 1. Authentication & Quick Demo Access
![Auth Page](docs/screenshots/01-auth-page.png)

### 2. Upcoming Events Dashboard & Multi-Criteria Search
![Events Dashboard](docs/screenshots/02-events-dashboard.png)

### 3. Ticket Booking Modal (Live Total Calculation)
![Book Tickets Modal](docs/screenshots/03-book-tickets-modal.png)

### 4. My Bookings & Self-Service Cancellation
![My Bookings Page](docs/screenshots/04-my-bookings.png)

### 5. Admin Dashboard (Manage Events & Add Seats)
![Admin Dashboard](docs/screenshots/05-admin-dashboard.png)

### 6. Admin Create Event Modal
![Create Event Modal](docs/screenshots/06-admin-create-event-modal.png)

---

## My AI Usage

### AI Tools Used
- **ChatGPT**: The original assessment conversation is linked in [`prompts/chatgpt-share-links.txt`](prompts/chatgpt-share-links.txt) for reference. No conversation history is reproduced or summarized in this repository.
- **Antigravity (Gemini)**: Used as an interactive pair-programming and engineering assistant across the full development lifecycle.

### How I Used AI
1. **Architecture & TDD Planning**: Designed the layered backend architecture (`repositories` -> `services` -> `controllers` -> `routes`) and SQLite transactional model, establishing strict Red-Green-Refactor milestones before writing implementation code.
2. **Test-First Specification (Red Phase)**: Authored comprehensive Vitest + Supertest integration test suites (`auth.test.ts`, `events.test.ts`, `bookings.test.ts`) and React Testing Library component tests (`EventCard.test.tsx`, `AuthPage.test.tsx`, `BookTicketsModal.test.tsx`, `MyBookingsPage.test.tsx`) first, verifying every suite failed before implementing application code.
3. **Backend & Frontend Implementation (Green Phase)**: Generated repository queries, SQLite `BEGIN IMMEDIATE` transaction logic, JWT/RBAC middleware, Express routes, and the responsive React + Tailwind CSS SPA.
4. **End-to-End Verification & Bug Discovery**: Ran automated headless Chrome CDP verification against the live Vite + Express stack. Reviewing the captured screenshots uncovered a state-persistence bug where signing out from the `My Bookings` tab and logging back in as Admin kept the `My Bookings` tab active instead of resetting to `Discover Events`; this was fixed immediately in `App.tsx` and re-verified.

### Reflection on AI Impact
Using AI in a strict Red-Green-Refactor workflow kept every generated module tightly anchored to explicit, executable test assertions rather than speculative code. The biggest productivity gain came from rapid test-case enumeration (such as privilege escalation attempts, historical price freezing, post-start cancellation blocks, and atomic seat updates) and fast UI iteration, while human review of visual screenshots and git diffs remained essential for catching subtle UX state edge cases.
