# Village Dairy Farm (गाँव की डेयरी)

Milk, animal, care and money records for a small dairy farm (cows, buffaloes,
calves). Built for ~5 users on phones, in Hindi and English.

**Runs free.** React + Vite + Firebase (Firestore + Hosting), all on the free
Spark plan. No server, no Cloud Functions, no credit card.

---

## Quick start

```bash
npm install
npm run dev
```

Open the URL it prints. **With no Firebase config the app runs in demo mode**:
you are signed in automatically and every record is stored in this browser's
localStorage. You can click through the whole app and try it out right away.

## Screens

| Screen | What it does |
|---|---|
| **Home** | Today's milk (morning/evening), animals needing care, month income/expense/profit |
| **Milk** | Record milk — whole tank in one number, or per animal |
| **Animals** | Profiles + status badges (healthy / ill / needs care / pregnant / dry / sold / died), care timeline, milk history, cost per animal |
| **Money** | Expenses and income, marked **shared (whole farm)** or **for one animal** |
| **Reports** | Monthly litres, income, expenses by category, profit, and profit per animal |
| **Settings** | Language toggle, sign out |

## Where the data lives

Two interchangeable backends behind one interface in `src/db/`:

- `demo.js` — localStorage, used when there is no Firebase config.
- `firestore.js` — Firebase Firestore with **offline persistence**, used once
  the `.env.local` file has real values.

Screens never know which one is active.

### Offline behaviour

Firestore's persistent cache is enabled, so an entry made with no signal is
queued on the phone and syncs itself when signal returns. A banner appears while
the phone is offline. This matters because most of the farm is not a desk.

### Firestore read costs

The free tier is 50,000 reads/day. Every screen queries a **bounded** range
(today, or one month) or a single animal id — never a whole collection on every
render, except `animals`, which a farm necessarily keeps small.

## Data model

```
animals/{id}     tagNo, name, type(cow|buffalo|calf|bull), breed, dob,
                 status(healthy|ill|needs_care|pregnant|dry|sold|died),
                 statusNote, statusUpdatedAt
milk/{id}        date 'YYYY-MM-DD', session(morning|evening), animalId|null,
                 litres, fat, rate, amount, sold, soldTo
expenses/{id}    date, amount, category, scope(shared|animal), animalId|null, note
income/{id}      date, amount, source, animalId|null, note
careEvents/{id}  animalId, date, type, details, cost, nextDueDate
```

Two deliberate decisions:

1. **A sold or died animal is never deleted.** It keeps its history so past
   profit figures do not silently change. It just leaves the active list.
2. **`scope` on expenses** gives both total farm spend *and* cost per animal
   (own costs plus an equal share of shared ones) — the number that tells you
   which animal actually earns.

Dates are stored as `YYYY-MM-DD` strings: they sort correctly, they are what
Firestore range queries want, and they do not shift with timezone (so tonight's
milking never lands on tomorrow's date).

## Going live (one time, ~15 minutes)

### 1. Create the Firebase project

1. <https://console.firebase.google.com> → **Add project**. Name it e.g.
   `village-dairy-farm`. Google Analytics is not needed.
2. In the project: **Build → Firestore Database → Create database**.
   Choose a location near you (e.g. `asia-south1`), and start in
   **production mode**.
3. **Build → Authentication → Get started → Email/Password → Enable**.
4. **Project settings (gear icon) → Your apps → Web (`</>`)**. Register the app,
   and copy the `firebaseConfig` values.

### 2. Put the config in the app

```bash
cp .env.example .env.local
```

Fill in `.env.local`:

```
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project
VITE_FIREBASE_STORAGE_BUCKET=your-project.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
```

Restart `npm run dev`. The app now signs in for real and shares data.

### 3. Create the user accounts

**Authentication → Users → Add user** (email + password), one per person — you,
your father, workers. There is no public sign-up: this list is the only way in.

### 4. Publish the security rules

**Firestore Database → Rules** → paste the contents of `firestore.rules` →
**Publish**. (Or use the CLI: `firebase deploy --only firestore:rules`.)

The rules are simple by design: any signed-in member can read and write farm
data; nobody signed out can do anything. This is a closed app for 5 trusted
people, not a multi-tenant product.

### 5. Deploy the app

```bash
npm install -g firebase-tools
firebase login
firebase use --add      # pick your project
npm run build
firebase deploy --only hosting
```

It prints a URL like `https://your-project.web.app`. Share it with everyone.

### 6. Install on each phone

Open the URL in Chrome on Android → menu **⋮** → **Add to Home screen**. It gets
an icon, splash screen and full-screen display, and works offline.

## Commands

```bash
npm run dev      # local dev server
npm run build    # production build into dist/
npm run preview  # serve the production build locally
npm run lint     # oxlint
firebase deploy --only hosting
```

## Notes / limits

- **Photos** of animals are not in v1. Firebase Storage's free tier rules have
  changed for new projects; add images later if the free quota allows.
- **Phone-OTP login** would need the paid plan. Email/password is free and is
  what the app uses.
- `npm audit` reports issues in **build-time only** dependencies (Firebase's
  Node SDK, and `glob`/`minimatch` inside the PWA plugin). They do not ship to
  the browser. `npm audit fix --force` would downgrade Firebase to v9, which is
  why it is deliberately not run.
- Want a real APK later? [Bubblewrap](https://github.com/GoogleChromeLabs/bubblewrap)
  wraps this same hosted URL as a Play Store app — no rewrite.

## Adding a language

All UI strings live in `src/i18n.js`. Add a key to **both** `hi` and `en`; there
is no English-only fallback, so a missing string shows up as its key rather than
silently appearing in the wrong language.
