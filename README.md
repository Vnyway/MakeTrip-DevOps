# MakeTrip

**An information system for recommending tours based on user preferences.**

MakeTrip is a full-stack web application that simplifies travel planning. Users can browse a catalog of hotels, restaurants, flights and activities, get personalized recommendations, book services, and combine selected offers into their own custom tours.

## Features

**Guest**
- Register and log in

**Registered user**
- Browse the service catalog (hotels, restaurants, flights, activities)
- Search and filter by keywords, country/city, price range, tags and service type
- View service details with photo gallery and reviews
- Save services to favorites
- Book services (dates, time, number of people, type-specific options)
- Leave and delete reviews (1–5 rating + comment)
- Get personalized recommendations
- Build, edit and delete custom tours, and book all of their services at once
- View profile and bookings

**Administrator**
- Create, edit and delete services
- Manage media (photo upload via Cloudinary)
- Assign tags to services
- Moderate reviews and manage bookings
- View an admin dashboard with aggregated system metrics

## Recommendation Engine

Recommendations are produced by a **hybrid model** that combines three components:

| Component | Weight | Description |
|-----------|--------|-------------|
| Collaborative filtering (CF) | α = 0.50 | Score based on how similar users (cosine similarity, top-50 neighbors) interacted with a service |
| Content-based filtering (CB) | β = 0.35 | Match between a service's tags and the user's implicit tag-preference profile |
| Popularity | γ = 0.15 | Combination of average rating and weighted engagement (views, clicks, favorites, bookings) |

Details:
- **Implicit profile.** No manual preference setup is required: the profile is built from user behavior (views, clicks, favorites, bookings, reviews).
- **Interaction weights.** Booking is the strongest signal, a view the weakest, and removing a favorite contributes negatively.
- **Penalty.** Services the user has already interacted with heavily receive a capped penalty, so new offers surface.
- **Cold start.** The CB and popularity components keep recommendations meaningful for new users and new services.
- **Candidates.** Each request scores a random sample of active services (120 by default).
- **Similarity updates.** User similarity is recalculated asynchronously after favorites, reviews, bookings and other interactions, so API responses are not blocked.

## Tech Stack

**Frontend**
- React 19, built with Vite
- React Router, TanStack React Query, Axios
- Tailwind CSS, Framer Motion, Lucide React, react-hot-toast

**Backend**
- Node.js + Express (REST API, JSON)
- Zod (input validation)
- JSON Web Tokens (authentication) and bcrypt (password hashing)
- `pg` connection pool with parameterized SQL queries

**Data & Infrastructure**
- PostgreSQL (relational data, `tsvector` full-text search, JSONB fields)
- Cloudinary (media files, uploaded directly with a short-lived server signature)

## Architecture

MakeTrip uses a three-tier client–server architecture:

```
React SPA  ──HTTP/JSON──▶  Express API  ──pg.Pool──▶  PostgreSQL
    │                          │
    └── signed upload details ───▶  Cloudinary (media)
```

**Backend layers:** routing → middleware (JWT + role check) → Zod validation → services → database.

**Main services:**
- `AuthService` – registration and login
- `CatalogService` – catalog listing, filtering, details, create/edit
- `ToursService` – user tours and tour items
- `RecommendationsService` – hybrid recommendation algorithm
- `SimilarityService` – user-to-user similarity

**Frontend layers:** UI components → React Query hooks → Axios client (attaches the auth token).

**Media upload flow:** an admin requests a short-lived signed upload from the API → the browser uploads the image directly to Cloudinary → the API verifies the Cloudinary asset and stores its URL in PostgreSQL. The server never handles the image binary. Existing S3 image URLs remain supported when the legacy S3 environment variables are configured.

## Database

PostgreSQL schema with 19 tables, grouped into: authentication, geography, service catalog, tours, user activity, personalization, and tags.

Enum types:
- `user_status`: `active`, `blocked`, `deleted`
- `service_status`: `draft`, `active`, `inactive`
- `booking_status`: `pending`, `confirmed`, `cancelled`, `completed`
- `interaction_type`: `view`, `click`, `favorite_add`, `favorite_remove`, `booking`, `review`

Key design choices:
- UUID primary keys
- Base `services` table plus per-type tables (hotels, flights, restaurants, activities)
- Type-specific booking data stored in JSONB (`booking_meta`)
- Append-only `user_interactions` log
- Precomputed `user_similarity` (top-50 neighbors) and `recommendations` tables
- Money stored as `numeric` with two decimal places

## Non-functional Requirements

- Typical requests (search, filtering, sorting, adding to favorites) respond in **≤ 2 seconds**
- Role-based access control (guest / user / admin)
- Protection against SQL injection via parameterized queries
- Data integrity via foreign keys, constraints, enums and transactions
- User data is used only within the system and is not shared with third parties
- Works on desktop and mobile browsers

## Getting Started

### Prerequisites

- Node.js (LTS)
- PostgreSQL
- A Cloudinary account (the free plan can be used to start)

### Installation

```bash
git clone https://github.com/Vnyway/MakeTrip.git
cd MakeTrip

# backend (repository root)
npm install

# frontend
npm install --prefix frontend
```

### Configuration

Create a `.env` file for the backend with values like:

```env
DATABASE_URL=postgresql://user:password@localhost:5432/maketrip
JWT_SECRET=your_secret
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

Find the Cloud name, API Key, and API Secret in the Cloudinary Console under **Settings → API Keys**. Keep the API Secret only in the backend `.env` (and in your backend host's secret environment variables); never add it to frontend environment variables or commit it to Git. If you already have images in a private S3 bucket, keep the `AWS_REGION`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, and `S3_BUCKET` variables set until those existing image URLs are migrated.

### Run

```bash
# backend
npm run dev

# frontend
npm run dev --prefix frontend
```

## Roadmap

- Payment module integration
- Mobile client
- Further improvement of the recommendation model as more user data accumulates
