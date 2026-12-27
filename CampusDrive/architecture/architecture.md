# CampusDrive Architecture

```mermaid
flowchart TB
  subgraph Client["Client Layer (Browser)"]
    UI["React + Vite + Tailwind + Framer Motion"]
  end

  subgraph PaaS["Compute Layer (Render)"]
    API["Express.js REST API\n(Stateless Container)"]
    MW["Auth JWT Middleware\n+ Magic-Byte Validator\n+ Quota Enforcer"]
    API --> MW
  end

  subgraph Supabase["Data & Storage Layer (Supabase Free Tier)"]
    AUTH["Supabase Auth (JWT)"]
    PG["PostgreSQL + RLS\n(profiles, tenants, memberships,\ninvite_codes, files, file_versions,\nshare_links, activities)"]
    BUCKET["Private Storage Bucket: campusdrive\ntenant_id/file_id/version_id/filename"]
  end

  UI -->|"HTTPS REST + Bearer JWT"| API
  MW --> AUTH
  MW --> PG
  MW --> BUCKET
```
