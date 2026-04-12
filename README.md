# 🇲🇦 Moroccan News Insight Engine

> An AI-powered news aggregation platform that scrapes, clusters, summarizes, and visualizes Moroccan news from multiple outlets — revealing how different media cover the same events.

<p align="center">
  <img src="https://img.shields.io/badge/FastAPI-009688?logo=fastapi&logoColor=white" />
  <img src="https://img.shields.io/badge/React-20232A?logo=react&logoColor=61DAFB" />
  <img src="https://img.shields.io/badge/MySQL-4479A1?logo=mysql&logoColor=white" />
  <img src="https://img.shields.io/badge/BERTopic-NLP-orange" />
  <img src="https://img.shields.io/badge/TailwindCSS-06B6D4?logo=tailwindcss&logoColor=white" />
</p>

---

## ✨ What It Does

This is **not** a traditional news website. It is a **Discovery Engine** that:

1. **Scrapes** hundreds of articles daily from major Moroccan news outlets (Hespress, Le360, Challenge, Aujourd'hui le Maroc).
2. **Clusters** them using machine learning (BERTopic + Agglomerative Clustering) to identify which articles are reporting on the **same event**.
3. **Summarizes** each cluster with AI-generated journalistic briefings (Groq, Cerebras, OpenRouter).
4. **Visualizes** everything in a premium, dark-themed React frontend inspired by [Ground News](https://ground.news).

The result: you see **events, not articles** — and you can instantly see which outlets covered each story, side-by-side.

---

## 🏗️ Architecture

```
┌────────────────────────────────────────────────┐
│              React Frontend (Vite)             │
│    Cluster Feed → Topic Filters → Detail View  │
└──────────────────┬─────────────────────────────┘
                   │  /api/v1/clusters
                   ▼
┌────────────────────────────────────────────────┐
│            FastAPI Backend (Python)             │
│   Routers → Services → Repositories            │
│   Static file serving (SPA catch-all)           │
└──────────────────┬─────────────────────────────┘
                   │  SQL queries
                   ▼
┌────────────────────────────────────────────────┐
│               MySQL Database                   │
│  discovered_articles │ cluster_summaries        │
│  (is_active flag for soft-delete lifecycle)     │
└────────────────────────────────────────────────┘
```

---

## 📂 Project Structure

```
Moroccan-News-Application/
├── backend_api/               # FastAPI backend
│   ├── main.py                # App entry point + SPA serving
│   ├── config.py              # Settings (env vars)
│   ├── dependencies.py        # DI: MySQL connection, settings
│   ├── routers/               # API route handlers
│   │   └── clusters.py        # GET /clusters, GET /clusters/{id}
│   ├── services/              # Business logic layer
│   │   └── cluster_service.py
│   ├── repositories/          # Data access (SQL queries)
│   │   └── cluster_repo.py
│   ├── schemas/               # Pydantic response models
│   ├── static/                # Production React build (auto-generated)
│   └── tests/
├── frontend/                  # React frontend (Vite + Tailwind + Radix UI)
│   └── app/
│       ├── src/
│       │   ├── components/    # ClusterFeed, ClusterCard, EventDetailView
│       │   ├── services/      # api.js — centralized fetch client
│       │   └── data/          # Topic color mapping
│       ├── vite.config.js     # Dev proxy → localhost:8000
│       └── package.json
├── .env.example               # Environment template
├── requirements.txt           # Python dependencies
└── README.md
```

---

## 🚀 Getting Started

### Prerequisites

- **Python** 3.12+
- **Node.js** 20.17+
- **MySQL** 8.0+

### 1. Clone & Install

```bash
git clone https://github.com/badrchoukri/-Moroccan-News-Insight-Backend.git
cd -Moroccan-News-Insight-Backend
```

**Backend:**
```bash
pip install -r requirements.txt
```

**Frontend:**
```bash
cd frontend/app
npm install
cd ../..
```

### 2. Configure Environment

```bash
cp .env.example .env
# Edit .env with your real MySQL credentials:
# DB_HOST=localhost
# DB_PORT=3306
# DB_NAME=moroccan_news
# DB_USER=root
# DB_PASSWORD=your_password
# CORS_ORIGINS=http://localhost:3000,http://localhost:5173
```

### 3. Run (Development)

**Terminal 1 — Backend:**
```bash
uvicorn backend_api.main:app --reload
```

**Terminal 2 — Frontend (with hot reload):**
```bash
cd frontend/app
npm run dev
```

Open **http://localhost:5173** — the Vite dev server proxies API calls to FastAPI automatically.

### 4. Run (Production — Single Server)

```bash
# Build the frontend
cd frontend/app
npm run build

# Copy build output to FastAPI's static directory
cp -r dist/* ../../backend_api/static/

# Start the server
cd ../..
uvicorn backend_api.main:app --host 0.0.0.0 --port 8000
```

Open **http://localhost:8000** — FastAPI serves both the API and the React SPA.

---

## 📡 API Reference

Base URL: `http://localhost:8000/api/v1`

### List Clusters (Main Feed)

```
GET /clusters?page=1&page_size=20&min_articles=1&min_sources=2&days_limit=15
```

| Parameter      | Default | Description                                          |
|----------------|---------|------------------------------------------------------|
| `page`         | 1       | Page number                                          |
| `page_size`    | 20      | Items per page (max 200)                             |
| `min_articles` | 1       | Minimum articles in a cluster                        |
| `min_sources`  | 2       | Minimum distinct media sources covering the event    |
| `days_limit`   | 15      | Only return clusters from the last N days            |

**Response:**
```json
{
  "meta": { "page": 1, "page_size": 20, "total": 7, "pages": 1 },
  "clusters": [
    {
      "cluster_id": 5240,
      "topic_label": "Politique",
      "article_count": 3,
      "sources": ["Challenge", "Hespress", "Le360"],
      "ai_summary": "Le gouvernement marocain a adopté...",
      "model_used": "groq",
      "article_count_at_summary": 3
    }
  ]
}
```

### Get Cluster Detail

```
GET /clusters/{cluster_id}
```

Returns the full cluster including all raw articles with titles, URLs, sources, published dates, and body previews.

### Interactive Docs

Visit **http://localhost:8000/docs** for the auto-generated Swagger UI.

---

## 🧠 ML Pipeline (Discovery Engine)

The clustering pipeline (run separately) performs:

1. **Scraping** — Collects articles via RSS feeds and paginated web scraping.
2. **Embedding** — Converts article text to dense vectors using sentence transformers.
3. **Clustering** — BERTopic groups semantically similar articles into events.
4. **Topic Labeling** — Each cluster gets an auto-generated topic label (Politique, Économie, Sport, Société, Technologie, Monde, Divers).
5. **AI Summarization** — Multi-provider (Groq, Cerebras, OpenRouter) generates journalistic summaries.
6. **Soft-Delete Lifecycle** — Old articles are marked `is_active = FALSE` to keep the feed fresh.

---

## 🗄️ Database Schema

### `discovered_articles`
| Column           | Type         | Description                     |
|------------------|--------------|---------------------------------|
| `id`             | INT (PK)     | Auto-increment ID               |
| `cluster_id`     | INT          | Cluster assignment from BERTopic|
| `title`          | VARCHAR      | Article headline                |
| `body_text`      | TEXT         | Full article body               |
| `source`         | VARCHAR      | Media outlet name               |
| `url`            | VARCHAR      | Original article URL            |
| `published_date` | DATE         | Publication date                |
| `topic_label`    | VARCHAR      | Auto-assigned topic category    |
| `is_active`      | BOOLEAN      | Soft-delete flag (TRUE = live)  |

### `cluster_summaries`
| Column                    | Type     | Description                  |
|---------------------------|----------|------------------------------|
| `cluster_id`              | INT (PK) | Matches discovered_articles |
| `summary`                 | TEXT     | AI-generated briefing        |
| `model_used`              | VARCHAR  | Which AI model generated it  |
| `article_count_at_summary`| INT      | Article count when summarized|
| `sources`                 | JSON     | Source list at summary time  |

---

## 🛡️ Key Design Decisions

- **Cluster-first architecture**: The UI centers around events (clusters), not individual articles. This enables Ground News-style multi-source comparison.
- **Soft-delete lifecycle**: Articles are never physically deleted. The `is_active` flag controls visibility, making the system auditable and reversible.
- **Dynamic filtering**: The API supports `min_sources` and `days_limit` query parameters, allowing the frontend to show only recent, cross-source verified events.
- **SPA catch-all**: FastAPI serves the React build and handles client-side routing via a `/{full_path:path}` catch-all endpoint.

---

## 📜 License

This project is part of an academic/research initiative.

---

## 👥 Authors

- **Badr Choukri** — Backend, ML Pipeline, System Architecture
- **Yasser** — Frontend Integration, UI/UX
