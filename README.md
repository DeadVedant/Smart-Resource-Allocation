# VolunteerLink - Smart Resource Allocation

An AI-powered volunteer coordination prototype built with React, Firebase, Firestore, and Gemini.

## Features

- Role-based auth for volunteers, NGOs, and admins
- Real-time task feeds with Firestore `onSnapshot`
- Volunteer task browsing, applying, and completion tracking
- NGO task creation, editing, assignment, and applicant review
- AI volunteer matching with server-side Gemini calls
- Demo data loader with idempotent seeded records
- Responsive card-based UI with charts and notifications

## Tech Stack

- Frontend: React, Vite, React Router, Tailwind CSS, Lucide React, Recharts
- Backend services: Firebase Auth, Firestore
- AI: Gemini via `@google/genai`
- Deployment: Vercel-ready static app plus serverless API route

## Environment Variables

Use either the single JSON Firebase config or the split Firebase variables.

```env
VITE_FIREBASE_CONFIG={"apiKey":"...","authDomain":"...","projectId":"...","storageBucket":"...","messagingSenderId":"...","appId":"..."}

# Optional split variables
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...

# Server-side Gemini key
GEMINI_API_KEY=...
```

## Local Setup

1. Install dependencies:

```bash
npm install
```

2. Create a `.env` file from `.env.example`.

3. Enable Firebase Email/Password auth.

4. Create a Firestore database.

5. Deploy the Firestore rules from [firestore.rules](/d:/smart-resource-allocation/firestore.rules:1).

6. Start the app:

```bash
npm run dev
```

7. Build for production:

```bash
npm run build
```

## Firestore Rules

The repo now includes checked-in rules and `firebase.json` so rules are versioned with the app:

- [firestore.rules](/d:/smart-resource-allocation/firestore.rules:1)
- [firebase.json](/d:/smart-resource-allocation/firebase.json:1)

## AI Matching

Gemini matching runs server-side:

- Vercel production route: [api/ai-match.js](/d:/smart-resource-allocation/api/ai-match.js:1)
- Shared matching logic: [server/aiMatch.js](/d:/smart-resource-allocation/server/aiMatch.js:1)
- Frontend caller: [src/services/gemini.js](/d:/smart-resource-allocation/src/services/gemini.js:1)

This keeps the Gemini API key out of the client bundle.

## Demo Workflow

1. Sign up as an NGO.
2. Click `Load Demo Data`.
3. Create or inspect tasks.
4. Open AI Match on a task and generate top volunteer matches.
5. Assign a volunteer.
6. Sign up as a volunteer and browse or complete tasks.

## Notes

- Demo volunteer records are seeded Firestore profiles for matching and UI demos.
- Admin access still depends on a Firestore user document with `role: "admin"`.
