# TrueStay — Real-Time True Cost of Living Home Finder for Bengaluru Renters using AI

**TrueStay** is a full-stack Next.js (App Router, TypeScript) college mini-project that helps Bengaluru renters look beyond base rent and choose homes based on **True Monthly Cost** — combining rent, recurring maintenance, parking, and daily commute transport.

---

## 1. Key Features

- **Deterministic True Monthly Cost Engine** (`src/lib/cost/engine.ts`): Computes monthly transport cost (`oneWayFare × 2 × commutingDaysPerMonth`), recurring maintenance, parking, monthly commute hours, and separates refundable security deposits as upfront costs. Supports **Metro, BMTC Bus, Bike, Car, Cab/Auto, and Walking**.
- **Google Maps & Clearly Labelled Demo Fallback** (`src/lib/maps/google-maps.ts`): Uses Google Maps Routes Compute Route Matrix & Geocoding APIs when keys are configured, with request batching, deduplication, and `CommuteCache` TTL caching. Falls back gracefully to clearly labelled simulated Bengaluru route estimates in `DEMO_MODE=true`.
- **Explainable 0–100 Best Value Score** (`src/lib/ranking/score.ts`): Weighted heuristic (`True Cost 40%`, `Commute 30%`, `Amenities 15%`, `Preferences 15%`) with hard budget and commute constraints enforced before ranking.
- **Bounded Multi-Agent TrueStay AI** (`src/lib/ai/`): Uses **xAI Grok API** with a typed 7-tool registry (`resolveAnchor`, `searchProperties`, `getCommuteMatrix`, `calculateTrueCost`, `compareProperties`, `rankProperties`, `getSavedPreferences`), logical agents (Search, Commute, Cost, Ranking, Recommendation), orchestrator step timeline, prompt-injection safeguards, confirmation before saving searches, and full deterministic fallback when Grok is unavailable.
- **Three Role-Based Portals**:
  - **Renter**: Search by workplace/college anchor, interactive split-view map, property details + scenario calculator, side-by-side comparison (2–4 homes + Recharts), Best Value Areas analysis, saved homes, saved searches, preferences, and TrueStay AI assistant.
  - **Property Owner**: Create/edit/preview/archive listings, upload/select photos, submit for admin review, view rejection reasons & resubmit, real view/save analytics. Strict ownership enforcement prevents editing another owner's listings or self-approving submissions.
  - **Admin**: Live dashboard counts, listing approval/rejection queue with reason dialog, user account activation/deactivation, curated Bengaluru benchmark runner & human ratings, and secret-redacted API usage/error logs.
- **Public Registration Security**: Admin accounts **cannot** be created through `/register`. They are seeded via `scripts/seed.ts` using environment variables.

---

## 2. Tech Stack

- **Framework**: Next.js 16 (App Router) + React 19 + TypeScript
- **Styling & UI**: Tailwind CSS v4, Radix UI primitives (shadcn/ui pattern), Lucide icons, Sonner toasts
- **Charts**: Recharts (`ComparisonCostChart`, `AreaValueBarChart`, `RentVsCommuteScatterChart`)
- **Database**: MongoDB Atlas + Mongoose (`2dsphere` GeoJSON Point index with `[lng, lat]`)
- **Auth & Security**: `jose` HS256 JWT in secure HTTP-only `SameSite=Lax` cookies, `bcryptjs` password hashing, CSRF same-origin check on mutations, in-memory rate limiting on login & AI routes
- **Validation**: Zod v4 for API requests and structured AI output schemas
- **AI**: xAI Grok API (`XAI_API_KEY`) with deterministic fallback
- **Maps**: Google Maps Platform Routes API / Geocoding API with labelled Demo Mode fallback
- **Testing**: Vitest (`tests/`)

---

## 3. Project Structure

```text
src/
  app/
    (public)/              Landing, Search, Property Details, Compare, Best Value Areas
    (auth)/                Login, Register (renter/owner only)
    renter/                Overview, TrueStay AI, Saved Homes, Saved Searches, Preferences
    owner/                 My Listings & Analytics, New Listing, Edit Listing
    admin/                 Overview, Moderation Queue, Users, Benchmarks, API Logs
    api/                   REST Route Handlers (auth, properties, commute, cost, compare, owner, admin, ai, user, benchmark)
  components/              Reusable UI, maps, Recharts, forms, search client, dashboard shell
  lib/
    auth/                  JWT, bcrypt password, session cookies, CSRF, rate limit
    db/                    Cached Mongoose connection & property service (with demo fallback)
    cost/                  Deterministic True Monthly Cost engine
    ranking/               Explainable 0–100 Best Value Score
    maps/                  Google Maps Routes API + Haversine Bengaluru demo estimator
    ai/                    Grok client, tool registry, 5 agents, bounded orchestrator
    benchmark/             Curated 12-property Bengaluru dataset & evaluator
    data/                  54 fictional demo listings across 8 Bengaluru localities
  models/                  Typed Mongoose models (9 collections)
  schemas/                 Zod validation schemas
scripts/seed.ts            Repeatable idempotent MongoDB seed script
tests/                     Vitest unit & integration test suites
public/images/properties/  Local architectural property illustrations
```

---

## 4. Local Setup & Installation

### Step 1: Install dependencies
```bash
npm install
```
*(On Windows PowerShell if script execution policy blocks `npm`, use `npm.cmd`.)*

### Step 2: Configure environment variables
Copy `.env.example` to `.env.local` and fill in your values:

| Variable | Required? | Description |
| :--- | :--- | :--- |
| `MONGODB_URI` | Required for persistence, auth, owner & admin | MongoDB Atlas connection string |
| `JWT_SECRET` | Required in production | Random secret (≥ 32 chars) for signing HTTP-only JWT cookies |
| `DEMO_MODE` | Optional (`true` default) | Enables clearly labelled simulated commute estimates |
| `XAI_API_KEY` | Optional in Demo Mode | xAI Grok API key (falls back deterministically if missing) |
| `XAI_MODEL` | Optional (`grok-3-mini`) | Grok model ID |
| `GOOGLE_MAPS_SERVER_KEY` | Optional in Demo Mode | Server-only Google Maps Routes/Geocoding key |
| `NEXT_PUBLIC_GOOGLE_MAPS_BROWSER_KEY` | Optional in Demo Mode | Browser-restricted Maps JS key |
| `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` | For `npm run seed` | Seeded admin login credentials |
| `SEED_OWNER_EMAIL` / `SEED_OWNER_PASSWORD` | For `npm run seed` | Seeded demo owner credentials |
| `SEED_RENTER_EMAIL` / `SEED_RENTER_PASSWORD` | For `npm run seed` | Seeded demo renter credentials |

> **Demo Mode Behavior:** Even without `XAI_API_KEY` or `GOOGLE_MAPS_SERVER_KEY`, TrueStay works end to end using deterministic AI fallback and clearly labelled Bengaluru demo commute estimates. Public search/compare/areas/benchmark also include a read-only demo fallback catalog if `MONGODB_URI` is not yet configured.

### Step 3: Seed MongoDB Atlas
Once `MONGODB_URI` is set in `.env.local`:
```bash
npm run seed
```
This is idempotent and seeds:
- 3 accounts (Admin, Owner, Renter) using env-configured credentials
- **54 clearly labelled fictional Bengaluru properties** across Whitefield, HSR Layout, BTM Layout, Bellandur, Marathahalli, Electronic City, Koramangala, and Indiranagar (approved, pending, rejected, and archived)
- Initial curated benchmark evaluation run

### Step 4: Run Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000).

---

## 5. Verification Commands

```bash
npm run lint        # ESLint
npm run typecheck   # TypeScript strict check
npm test            # Vitest unit & integration tests
npm run build       # Production Next.js build
```

---

## 6. Deployment on Vercel + MongoDB Atlas

1. Push repository to GitHub (never commit `.env.local`).
2. Create a free-tier MongoDB Atlas cluster, allow Vercel egress IPs (`0.0.0.0/0` for student demos with strong DB password), and copy `MONGODB_URI`.
3. Import project into **Vercel** and add all environment variables from `.env.example`.
4. Run `npm run seed` once locally pointing to your Atlas `MONGODB_URI`.
5. Deploy! Next.js Route Handlers and Server Components deploy natively as serverless functions.

---

## 7. Five-Minute Viva Demonstration Sequence

1. **Landing Page (30s):** Point out the headline, ITPL Whitefield anchor search, and the side-by-side **₹12,000 + ₹5,000 vs ₹15,000 + ₹2,000** visual demonstrating why rent alone misleads renters.
2. **Anchor Search & Split Map (60s):** Search near **ITPL Whitefield** by **Metro** under **₹25,000**. Show True Monthly Cost as the hero number, toggle **Filters**, change working days from `22` to `12`, switch mode to **Cab** to show transport spike, and click pins on the interactive Bengaluru map.
3. **Property Details & Scenario Calculator (45s):** Open a listing, show itemized costs with **refundable deposit separated**, recalculate using the scenario calculator, and click **Explain value of this home** for a grounded AI insight.
4. **Comparison & Best Value Areas (45s):** Compare 3 homes on `/compare` showing the Recharts stacked cost bar chart, winner badges, and trade-off summary. Briefly show `/areas` scatter chart.
5. **TrueStay AI Agent Timeline (45s):** Open `/renter/ai` and run *"What happens if I travel by metro instead of a bike near RMZ Ecospace?"* Point out the 5-step tool timeline, mode-switch savings box, and clickable verified property cards.
6. **Owner → Admin Approval Flow (45s):** Sign in as Owner, submit a listing (note it enters `Pending Review` — owner cannot self-approve). Switch to Admin, approve/reject with a reason, and trigger **Run Benchmark Now** on `/admin/benchmarks` to display live formula exactness and rent-vs-true-cost ranking flips.

---

## 8. Limitations & Future Scope

- Seeded properties are fictional academic data; TrueStay does not scrape rental platforms.
- Without paid Google Maps credentials, routes and fares use clearly labelled simulated urban detour/speed estimates rather than live traffic quotes.
- In-memory rate limiting resets on serverless cold starts; a production deployment can back rate limits with a persistent store.
- **Future Scope**: Expanding beyond Bengaluru (Hyderabad, Pune, Chennai), live metro GTFS fare feeds, verified owner KYC, and proactive alert digests.
#   t r u - s t a y  
 