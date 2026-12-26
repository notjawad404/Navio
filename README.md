# Navio — AI Travel Planner

Navio is an AI travel planner that turns a destination and your preferences into a detailed, hour-by-hour itinerary. Choose a trip length of up to 14 days, a budget, a travel style and your interests, and Google Gemini builds a plan with named venues, timings and travel between stops.

While the plan generates in the background, Navio shows a guide to the destination with photos, key facts and practical details. Finished trips are saved to your account, where you can follow each day on a timeline and interactive map and tick off the stops you've visited.

Navio is built with React on the frontend and a NestJS API with MongoDB on the backend. The API handles accounts itself, with email and password or Google sign-in. It first ran on a serverless AWS backend, which is [kept in this repository](#from-aws-to-nestjs).

## Features

### AI itinerary generation

- Plan a trip from 1 to 14 days by choosing a destination, budget, travel style and interests, with optional free-text notes
- **Dates (optional):** pick a start date and the plan accounts for closing days, season, weather and holidays. Each day shows its date
- **Budgets:** Budget, Moderate, Luxury
- **Travel styles:** Cultural, Adventure, Relaxation, Romantic, Family
- **Interests:** Food & Dining, History, Nature, Shopping, Nightlife, Museums, Beaches, Architecture, Adventure, Wellness
- Each day is split into time-of-day blocks with named venues, start and end times, durations, coordinates and travel time to the next stop
- Each plan includes a trip summary, a theme and neighbourhood for every day, daily and general tips, and an estimated cost
- Generation runs in the background, so you can leave the page and the plan keeps building
- If a Gemini model fails or times out, the next model in the list is tried
- Each user can generate 10 plans a day by default, resetting at midnight UTC. Regenerating a single day counts as one plan. Attempts where no model answers don't count

### Destination spelling check

- Looks up the destination when you leave the field and offers a "Did you mean…?" suggestion, which you can accept or dismiss
- Likely misspellings are corrected on submit, and the generating screen shows what was corrected

### Destination guide while you wait

While a plan generates, Navio shows information about the destination from Wikipedia, Wikidata and Wikimedia Commons:

- Photo slideshow, location map and a video when one is available
- Quick facts such as population, area, elevation, founding year and time zone
- Practical details such as currency, language, driving side, calling code, power sockets and emergency numbers
- Historical events and short article summaries on topics like history, climate, food and getting around

### Itinerary view

- **Overview:** every day at a glance with its theme, stop count and active hours, plus travel tips, estimated cost and your preferences
- **Day timeline:** stops in order with times, durations, descriptions and travel between them
- **Time-of-day filters:** narrow a day down to specific blocks, such as morning or evening
- **Interactive maps:** see the whole trip, preview a day's route by hovering over it, or open a day for numbered pins colour-coded by time of day
- **Visited checkmarks:** tick off stops and track progress for each day, saved to your account
- **Editing:** reorder, change, add or remove stops and move them between days. Nothing is saved until you choose Save changes
- **Place search:** find a stop you add or rename on the map, so it gets a pin
- **Regenerate a day:** have AI write a new version of one day, with an optional note on what you'd like instead. The rest of the trip stays as it is

### Trip management

- All generated trips are saved to your account
- Each trip shows its status: Itinerary ready, Generating, Generation failed or Draft. Generating trips update by themselves
- Filter by all trips, ready itineraries or drafts, and sort by most recent or name
- Rename a trip, and add, change or remove its dates
- Save the full itinerary as a PDF through the browser's print window
- Download a calendar file (`.ics`) with every stop at its local time, for trips with dates
- Delete a trip with a confirmation step and a 5-second undo

### Sharing

- Create a private link that shows the itinerary to anyone who has it, without an account. Your name, email, trip dates and notes are left out
- Turn the link off at any time; sharing again creates a new one
- Signed-in visitors can save a copy to their own trips

### Accounts and profile

- Email sign-up with a verification code, sign-in and sign-out
- Continue with Google, linked to an existing account with the same email
- Forgot-password flow using an emailed reset code
- Update your name and change or set your password
- Changing or resetting the password signs out all other devices
- Upload a profile photo (up to 2 MB)
- Download your data as a JSON file
- Delete your account with everything in it, confirmed with your password (or your email, if you only use Google)

## Tools and technologies

### Frontend

| Tool | Used for |
|---|---|
| [React 19](https://react.dev) | UI |
| [React Router 7](https://reactrouter.com) | Client-side routing |
| [Vite 8](https://vite.dev) | Dev server and builds |
| [Tailwind CSS 4](https://tailwindcss.com) | Styling |
| [Leaflet](https://leafletjs.com) and [React Leaflet](https://react-leaflet.js.org) | Interactive maps |
| [ESLint](https://eslint.org) | Linting |

### Backend

| Tool | Used for |
|---|---|
| [NestJS 12](https://nestjs.com) | API and background plan generation |
| [MongoDB](https://www.mongodb.com) and [Mongoose](https://mongoosejs.com) | Users, trips and profile photos |
| [Passport](https://www.passportjs.org) | Google OAuth and JWT session cookie |
| [Nodemailer](https://nodemailer.com) | Verification and password reset emails |
| [Vitest](https://vitest.dev) and Supertest | End-to-end API tests |

### External services

| Service | Used for |
|---|---|
| [Google Gemini API](https://ai.google.dev) | Itinerary generation |
| Wikipedia, Wikidata and Wikimedia Commons | Destination guide and spelling check |
| [OpenStreetMap](https://www.openstreetmap.org) | Map tiles |
| [Photon](https://photon.komoot.io) | Place search, based on OpenStreetMap. The public server is fair use only; set `PHOTON_URL` to use another |
| [Unsplash](https://unsplash.com) | Destination photos on the landing and home pages |
| [Google Fonts](https://fonts.google.com) | Bricolage Grotesque and Instrument Sans |

## Project structure

```
Navio/
├── frontend/
│   └── src/
│       ├── components/     # Auth screens, layout, itinerary and map UI
│       ├── context/        # Authentication state
│       ├── lib/            # API client and service modules
│       └── pages/          # Landing, home, plan, trips, trip detail, shared trip, profile
├── Backend-NestJs/
│   ├── src/
│   │   ├── auth/           # Email + password, Google, session cookie
│   │   ├── users/          # Profile and avatar
│   │   ├── account/        # Data export and account deletion
│   │   ├── trips/          # Trips, sharing and AI plan generation
│   │   └── place-search/   # Finding map pins
│   └── test/               # End-to-end tests
└── backend/                # Original AWS serverless backend, kept for reference
```

## From AWS to NestJS

Navio's first backend was serverless on AWS. When the AWS free trial ended, I rebuilt it as a single NestJS app with MongoDB, which can run on any Node.js host and has no per-service AWS costs.

| Area | Original (AWS) | Now |
|---|---|---|
| API | API Gateway and one Lambda function per feature | NestJS |
| Accounts | Cognito | Email and password or Google, with a JWT session cookie |
| Data | DynamoDB | MongoDB |
| Profile photos | S3 with presigned uploads | MongoDB |

The original code is still in [`backend/`](backend) as a record of that version. It is no longer maintained, and the app doesn't use it.

## API

Signed-in requests carry a JWT in the httpOnly `navio_session` cookie.

| Method | Path | Session | Description |
|---|---|---|---|
| GET | `/api/health` | – | Health check |
| POST | `/api/auth/register` | – | Create an account (multipart, optional `file` photo) |
| POST | `/api/auth/verify-email` | – | Confirm the emailed code and set the password |
| POST | `/api/auth/resend-verification` | – | Send a new code |
| POST | `/api/auth/login` | – | Sign in |
| POST | `/api/auth/forgot-password` | – | Email a reset code |
| POST | `/api/auth/reset-password` | – | Set a new password with the code |
| POST | `/api/auth/change-password` | Yes | Change or set the password |
| GET | `/api/auth/google` | – | Start Google sign-in |
| GET | `/api/auth/google/callback` | – | Google redirects here |
| GET | `/api/auth/me` | Yes | Current profile |
| POST | `/api/auth/logout` | – | Sign out |
| PATCH | `/api/users/me` | Yes | Update name |
| POST | `/api/users/me/avatar` | Yes | Upload a profile photo |
| GET | `/api/users/{id}/avatar` | – | Get a profile photo |
| GET | `/api/account/export` | Yes | Download the account's data |
| DELETE | `/api/account` | Yes | Delete the account, with its `password`, or `email` if it has none |
| GET, POST | `/api/trips` | Yes | List or create trips |
| GET, PUT, DELETE | `/api/trips/{tripId}` | Yes | Get, update or delete a trip |
| POST | `/api/trips/{tripId}/ai-plan` | Yes | Start plan generation (returns `202`, or `429` past the daily limit) |
| PUT | `/api/trips/{tripId}/itinerary` | Yes | Save edited days and their visited stops |
| PUT | `/api/trips/{tripId}/visited` | Yes | Mark stops as visited or not |
| POST | `/api/trips/{tripId}/ai-plan/days/{day}` | Yes | Regenerate one day, with optional `instructions` (returns `202`, `409` while another part is generating) |
| POST | `/api/trips/{tripId}/share` | Yes | Share a trip and get its `shareToken` |
| DELETE | `/api/trips/{tripId}/share` | Yes | Stop sharing a trip |
| GET | `/api/place-search?q=` | Yes | Find places by name, optionally near `lat` and `lng` |
| GET | `/api/shared/{token}` | – | View a shared trip |
| POST | `/api/shared/{token}/copy` | Yes | Save a copy of a shared trip |

The frontend starts generation with `POST /api/trips/{tripId}/ai-plan`, then polls `GET /api/trips/{tripId}` every 3 seconds until `aiPlanStatus` is `ready` or `failed`.

## Getting started

### Prerequisites

- Node.js 22 or newer and npm
- MongoDB, either a local server or a [MongoDB Atlas](https://www.mongodb.com/atlas) cluster
- A Google Gemini API key
- Optional locally: a Google OAuth client and an SMTP account

To run MongoDB with Docker:

```bash
docker run -d --name navio-mongo -p 27017:27017 -v navio-mongo:/data/db mongo:7
```

### Run the API

```bash
cd Backend-NestJs
npm install
cp .env.example .env
npm run start:dev
```

Fill in `.env` before starting:

| Variable | Required | Value |
|---|---|---|
| `MONGODB_URI` | Yes | MongoDB connection string |
| `JWT_SECRET` | Yes | Random string of at least 32 characters |
| `FRONTEND_URL` | Yes | Frontend origin, used for redirects and CORS |
| `GEMINI_API_KEY` | For AI plans | Gemini API key |
| `AI_PLANS_PER_DAY` | No | AI plans each user can generate per day, 10 by default |
| `PHOTON_URL` | No | Photon server for place search, the public one by default |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_CALLBACK_URL` | For Google sign-in | OAuth client credentials |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | In production | Without `SMTP_HOST`, codes are printed in the API console |
| `COOKIE_SECURE` | In production | `true` when served over HTTPS |
| `TRUST_PROXY` | In production | Number of proxies in front of the API |

The Google OAuth client's redirect URI is `http://localhost:5173/api/auth/google/callback`, on the frontend's port, because the callback goes through the dev proxy.

### Run the frontend

```bash
cd frontend
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). Vite forwards `/api` to the API on port 3000, so no `.env` is needed.

### Run the API tests

The tests need a MongoDB server and create their own temporary databases on it. Set `TEST_MONGODB_SERVER` if it isn't at `mongodb://localhost:27017`.

```bash
cd Backend-NestJs
npm run test:e2e
```

GitHub Actions runs these tests, both linters and both builds on every pull request.

### Deploy

Host the API on a server that keeps running, such as Render, Railway or Fly.io. Plans are generated inside the API process, so a serverless platform would interrupt them.

The frontend must reach the API on its own origin for the session cookie to work. On Vercel, add this `vercel.json` to the project's root directory:

```json
{
  "rewrites": [
    { "source": "/api/:path*", "destination": "https://YOUR-API-HOST/api/:path*" },
    { "source": "/(.*)", "destination": "/index.html" }
  ]
}
```

### Frontend scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the dev server |
| `npm run build` | Build for production |
| `npm run preview` | Preview the production build |
| `npm run lint` | Run ESLint |
