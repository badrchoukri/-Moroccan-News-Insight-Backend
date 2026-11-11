# Moroccan News Application — Backend Documentation

## Table of Contents

1. [Architecture Overview](#architecture-overview)
2. [Authentication System](#authentication-system)
3. [API Endpoints](#api-endpoints)
4. [Database Schema](#database-schema)
5. [Recommendation System](#recommendation-system)
6. [Interaction Tracking](#interaction-tracking)

---

## Architecture Overview

The backend is a **FastAPI** application connected to a **MySQL** database. It serves a React/Vite frontend and provides:

- JWT-based authentication
- News cluster browsing and search
- AI-generated summaries (via external pipeline)
- A personalized recommendation engine
- User interaction tracking

```
backend_api/
├── main.py              # FastAPI app entry point, CORS, lifespan
├── config.py            # Settings (env vars, DB config, data source)
├── dependencies.py      # Dependency injection (DB connection, JWT auth)
├── routers/
│   ├── auth.py          # Register, Login
│   ├── clusters.py      # Browse & search news clusters
│   ├── articles.py      # List articles within a cluster
│   ├── recommendations.py # Personalized "Pour vous" feed
│   ├── interactions.py  # Track clicks, reads, likes
│   ├── stats.py         # Dashboard stats & sidebar data
│   └── health.py        # Health check
├── services/
│   ├── auth_service.py      # Password hashing, JWT creation
│   ├── cluster_service.py   # Cluster listing logic
│   ├── article_service.py   # Article listing logic
│   ├── recommender.py       # ⭐ Recommendation engine (728 lines)
│   └── stats_service.py     # Sidebar & dashboard statistics
├── repositories/
│   ├── user_repo.py         # User CRUD
│   ├── cluster_repo.py      # Cluster queries & image fetching
│   ├── article_repo.py      # Article queries
│   ├── interaction_repo.py  # Interaction read/write
│   └── json_store.py        # JSON fallback data source
└── schemas/
    ├── auth.py              # RegisterRequest, LoginRequest, TokenResponse
    ├── cluster.py           # ClusterSummary, ClusterDetail
    ├── interaction.py       # ClickRequest, ReadRequest, EventType
    └── stats.py             # StatsResponse, SidebarStatsResponse
```

---

## Authentication System

### How It Works

The app uses **JWT (JSON Web Token)** authentication with **bcrypt** password hashing.

#### Flow

```
┌─────────┐    POST /auth/register     ┌──────────┐
│  Client  │ ────────────────────────── │  Backend  │
│ (React)  │    { email, password }     │ (FastAPI) │
│          │ ◄──────────────────────── │          │
│          │    { access_token }        │          │
└─────────┘                            └──────────┘

┌─────────┐    POST /auth/login        ┌──────────┐
│  Client  │ ────────────────────────── │  Backend  │
│          │    { email, password }     │          │
│          │ ◄──────────────────────── │          │
│          │    { access_token }        │          │
└─────────┘                            └──────────┘
```

#### Token Usage

After login/register, the frontend stores the JWT in `localStorage` and sends it with every authenticated request:

```
Authorization: Bearer <jwt_token>
```

The backend validates the token in `dependencies.py` via the `get_current_user` dependency, which:
1. Decodes the JWT using the `JWT_SECRET` from `.env`
2. Extracts `user_id` and `email` from the payload
3. Returns the user info or raises HTTP 401

#### Password Security

- Passwords are hashed with **bcrypt** (via `passlib`)
- The hash is stored in the `users` table as `password_hash`
- Plaintext passwords are never stored

---

## API Endpoints

### Authentication
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `POST` | `/api/v1/auth/register` | ❌ | Create account, returns JWT |
| `POST` | `/api/v1/auth/login` | ❌ | Login, returns JWT |

### News Clusters
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET` | `/api/v1/clusters` | ❌ | Browse recent clusters (paginated) |
| `GET` | `/api/v1/clusters/{id}` | ❌ | Get cluster detail with articles |
| `GET` | `/api/v1/clusters/recommended` | ✅ | Personalized recommendations |

### Articles
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET` | `/api/v1/articles` | ❌ | List articles (filterable by cluster/source) |

### Interactions
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `POST` | `/api/v1/interactions/click` | ✅ | Track click/like/dislike |
| `POST` | `/api/v1/interactions/read` | ✅ | Track reading time (dwell) |
| `POST` | `/api/v1/interactions/visibility` | ✅ | Track scroll depth |
| `POST` | `/api/v1/interactions/recommendations/log` | ✅ | Log which recommendations were shown |

### Stats
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET` | `/api/v1/stats` | ❌ | Dashboard counters (articles, clusters, sources) |
| `GET` | `/api/v1/stats/sidebar` | ❌ | Sidebar data (publishers, briefing, trending, language) |

### Health
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET` | `/api/v1/health` | ❌ | API and DB health check |

---

## Database Schema

### Core Tables

```sql
-- Users
users (id, email, password_hash, created_at)

-- Articles discovered by the scraping pipeline
discovered_articles (
    id, cluster_id, title, body_text, source, source_weight,
    url, url_hash, published_date, scraped_at, run_at,
    created_at, topic_label, is_active, image_url
)

-- AI-generated summaries per cluster
cluster_summaries (cluster_id, summary, model_used, article_count_at_summary)

-- Embedding centroids for each cluster (used by the recommender)
cluster_centroids (cluster_id, centroid)  -- centroid is JSON array of floats

-- User interaction events
user_interactions (
    id, user_id, cluster_id, event_type, dwell_time, created_at
)

-- Recommendation logs (what was shown to whom)
recommendation_logs (
    id, user_id, cluster_id, rank_position, final_score,
    config_version, model_version, created_at
)
```

---

## Recommendation System

This is the most complex part of the backend. The recommendation engine lives in [`recommender.py`](backend_api/services/recommender.py) (728 lines) and implements a **multi-signal hybrid scoring system** with cold-start handling.

### Overview

```
┌──────────────────────────────────────────────────────────┐
│                  User opens "Pour vous"                  │
└────────────────────────┬─────────────────────────────────┘
                         │
                         ▼
              ┌─────────────────────┐
              │  Build User Profile │
              │  (from interactions)│
              └──────────┬──────────┘
                         │
              ┌──────────▼──────────┐
              │   Cold Start?       │
              │   (< 3 interactions │
              │   or < 10min span)  │
              └──────┬────────┬─────┘
                     │ YES    │ NO
                     ▼        ▼
           ┌────────────┐  ┌─────────────────┐
           │  Trending   │  │  5-Signal Score  │
           │  Fallback   │  │  (Full Engine)   │
           └──────┬─────┘  └────────┬─────────┘
                  │                  │
                  └────────┬─────────┘
                           ▼
              ┌─────────────────────┐
              │  Apply Penalties    │
              │  (Seen, Ignored)    │
              └──────────┬──────────┘
                         ▼
              ┌─────────────────────┐
              │  Softmax Exploration│
              │  + Diversity Filter │
              └──────────┬──────────┘
                         ▼
              ┌─────────────────────┐
              │  Return Top 20      │
              └─────────────────────┘
```

### Step 1 — User Profile Construction

When a user requests recommendations, the system builds their **profile** from their last 3 days of interactions:

```python
# Each interaction type has a weight:
EVENT_WEIGHTS = {
    "click":        1.0,   # Browsed the cluster
    "read_summary": 2.0,   # Read the AI summary
    "visit_source": 3.0,   # Clicked through to the source article
    "like":         4.0,   # Explicitly liked
}
```

Each interaction's weight is then **time-decayed** using an exponential half-life of 24 hours:

```
decayed_weight = base_weight × 2^(-age_hours / 24)
```

This means an interaction from 24h ago counts half as much as one from right now.

The profile contains two key outputs:

1. **Topic Affinity** — A weighted count per topic category (Sport, Economie, Politique, etc.)
2. **User Embedding Vector** — A 384-dimensional L2-normalized vector built from cluster centroid embeddings, weighted by interaction strength. Only interactions where the user spent > 15 seconds reading contribute.

#### Cold Start Detection

A user is in **cold start** if:
- They have fewer than 3 interactions, OR
- Their interaction time spread is less than 10 minutes (burst detection)

### Step 2 — Candidate Generation

The system fetches all active clusters from the last **72 hours** and excludes any the user has **disliked** (hard exclusion).

### Step 3 — Scoring

#### Cold Start Mode
For new users, only two signals are used:

```
ColdScore = 0.60 × Freshness + 0.40 × Popularity
```

#### Full Scoring Mode (5 Signals)
For users with enough history, the engine computes:

```
Score = 0.40 × Similarity
      + 0.25 × CategoryBias
      + 0.20 × Freshness
      + 0.10 × Popularity
      + 0.05 × Novelty
```

| Signal | What it measures | How it's computed |
|--------|-----------------|-------------------|
| **Similarity** (40%) | How close this cluster is to the user's interests | Cosine similarity between user embedding vector and cluster centroid, rescaled from [-1,1] to [0,1] |
| **Category Bias** (25%) | Does the user prefer this topic? | Proportion of the user's weighted history that matches this topic, with Laplace smoothing |
| **Freshness** (20%) | How recent is the cluster? | Exponential decay with 12-hour half-life: `e^(-λ × age_hours)` |
| **Popularity** (10%) | How many users engaged with it? | Log-scaled interaction count normalized against the 95th percentile |
| **Novelty** (5%) | Is this a niche topic worth discovering? | Inverse square root of article count: `1 / √(article_count)` — rare clusters score higher |

### Step 4 — Penalties

After computing raw scores, **multiplicative penalties** are applied:

- **Seen Penalty** — If the user already saw this cluster, its score is reduced by 10-50% depending on how recently
- **Ignored Penalty** — If this cluster was recommended before and the user didn't engage, it gets demoted using a rank-aware formula

```
final_score = raw_score × seen_penalty × ignored_penalty
```

### Step 5 — Softmax Exploration + Diversity

Instead of simply returning the top 20 by score, the engine introduces **controlled randomness** via Boltzmann softmax sampling:

1. Take the top 30 candidates (exploration pool)
2. Convert scores to probabilities using softmax with **temperature = 0.2**
3. Sample candidates using these probabilities (high-scoring clusters are much more likely, but not guaranteed)
4. Enforce a **diversity constraint**: maximum 5 clusters per topic to prevent the feed from being dominated by one category
5. If diversity filtering removes too many, backfill deterministically

This ensures the feed stays **fresh and surprising** across requests while still being heavily guided by user preferences.

### Step 6 — Enrichment

Before returning results, each cluster is enriched with:
- AI summary from `cluster_summaries`
- Article image URL from `discovered_articles.image_url`
- Parsed source list
- Rank position (1-indexed)

---

## Interaction Tracking

The frontend tracks 4 types of user engagement:

| Event | When it fires | What it records |
|-------|---------------|-----------------|
| `click` | User clicks a cluster card | `cluster_id`, `event_type` |
| `read_summary` | User reads the AI summary in the drawer | `cluster_id`, `event_type` |
| `visit_source` | User clicks through to the original article | `cluster_id`, `event_type` |
| `like` / `dislike` | User explicitly reacts | `cluster_id`, `event_type` |
| `read` | User spends time on a cluster | `cluster_id`, `dwell_time` (seconds, capped at 120) |
| `visibility` | User scrolls through the feed | `max_scroll_index` |

All interactions are stored in `user_interactions` and fed back into the recommendation engine on the next request.

---

## Running the Backend

```bash
# Install dependencies
pip install -r requirements.txt

# Set environment variables (copy .env.example to .env)
cp .env.example .env

# Start the server
uvicorn backend_api.main:app --reload --port 8000
```

The API will be available at `http://localhost:8000/api/v1/`.

---

*Last updated: April 2026*
