# FindIt: Campus Lost & Found

Next.js 16 (App Router), React 19, TypeScript, Firebase Auth, Firestore, Tailwind CSS, Cloudinary (optional photos).

## 1. Set up (Windows PowerShell)

```powershell
# Install Node.js 20+ first, then from the project folder:
corepack enable
pnpm install            # or: npm install --legacy-peer-deps
Copy-Item .env.example .env.local
notepad .env.local      # paste your Firebase values (see section 2)
pnpm dev                # http://localhost:3000
```

Other commands: `pnpm typecheck` (TypeScript), `pnpm build` (production build), `pnpm start`.
Stop the dev server (Ctrl+C) and restart it after every change to `.env.local`.

## 2. Environment variables (`.env.local`)

| Variable | Required | Notes |
|---|---|---|
| `NEXT_PUBLIC_FIREBASE_API_KEY`, `..._AUTH_DOMAIN`, `..._PROJECT_ID`, `..._STORAGE_BUCKET`, `..._MESSAGING_SENDER_ID`, `..._APP_ID` | Yes | Firebase Console, Project settings, Your apps, Web app. Public identifiers, not secrets. |
| `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME`, `NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET` | Optional | Unsigned upload preset. Never put a Cloudinary API secret in the client. |
| `NEXT_PUBLIC_COLLEGE_EMAIL_DOMAIN` | Optional | e.g. `mycollege.edu` to restrict sign-up. |

No service-account key is used or needed by this app.

## 3. Firebase setup

1. Authentication, Sign-in method: enable **Email/Password**.
2. Firestore Database: create the database, then paste `firebase/firestore.rules` into Rules and **Publish**
   (or `firebase deploy --only firestore:rules` with the Firebase CLI).
3. **First administrator (trusted, manual step):** the app deliberately cannot make anyone an admin.
   Register normally, then in Firebase Console, Firestore, `users`, open that user's document and change `role` from `student` to `admin`.
   After that, admins can manage reports and claims. Students cannot change `role`, `email`, `userId` or `createdAt` (enforced by the rules).

## 4. Route inventory

| Route | Access |
|---|---|
| `/` , `/browse`, `/items/[reportId]` | Public (item pages show only approved reports; claiming requires login) |
| `/login`, `/register`, `/forgot-password` | Public |
| `/dashboard`, `/profile`, `/report-lost`, `/report-found`, `/my-reports`, `/my-claims`, `/matches`, `/matches/[matchId]`, `/notifications` | Logged in (`RequireAuth`) |
| `/admin` | Admin only (`RequireAdmin` in the UI **and** Firestore rules) |

## 5. Known limitations

- Owners cannot edit or cancel their own reports: the Firestore rules intentionally allow only admin updates. Adding this requires a rules change.
- Matching is rule-based (`lib/matching.ts`: category, colour, brand, location, date, etc.), not AI.
- `next.config.mjs` has `typescript.ignoreBuildErrors: true` (from the original project). Run `pnpm typecheck` yourself and consider removing it.
- Admin-triggered approvals run in the browser (writes are still guarded by the rules). A Cloud Function would be needed for fully server-side workflows.
