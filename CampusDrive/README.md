# CampusDrive — Multi-Tenant Cloud File Vault

## 1. Project Overview
- **Project Name:** CampusDrive
- **Author:** YOUR_NAME
- **Roll Number:** YOUR_ROLL_NUMBER
- **Problem Chosen:** Problem 3 — CampusDrive (ABES Cloud Hackathon 2026)
- **Summary:** Multi-tenant cloud file vault for ABES clubs with quotas, versioning, and expiring links.

---

## 2. System Parameters
All system parameters are defined in a single central configuration file:

`backend/config/constants.js`

| Parameter | Value |
| --- | --- |
| Tenant Storage Quota | `15 MB` (`15 * 1024 * 1024` bytes) |
| Share Link Expiration | `10 minutes` |
| Max Retained File Versions | `3 versions` per logical file |
| Allowed File Types | `PDF, PNG, JPG, JPEG, DOCX` (extension + MIME + magic bytes) |
| Private Storage Bucket | `campusdrive` |

---

## 3. Technical Architecture

```mermaid
flowchart LR
  User["Browser (Student / Owner / Public Share)"] --> FE["React + Vite Frontend (Vercel)"]
  FE -->|"HTTPS REST API + Supabase JWT"| BE["Node.js + Express API (Render)"]
  BE -->|"Auth Verify + SQL + RLS"| DB["Supabase PostgreSQL (8 tables)"]
  BE -->|"Private Bucket Streaming / Signed URLs"| ST["Supabase Storage (campusdrive)"]
```

- **Frontend (Vercel — PaaS / Static Edge):** React.js, Vite, Tailwind CSS, Framer Motion, Recharts, Axios.
- **Backend (Render — Stateless PaaS):** Node.js, Express.js, Helmet, Rate Limiting, Multer (memory storage), Supabase SDK.
- **Database (Supabase PostgreSQL — DBaaS):** 8 normalized tables with strict Row Level Security (RLS).
- **Object Storage (Supabase Storage — Private Object Store):** Single private bucket `campusdrive` organized as `tenant_id/file_id/version_id/original_filename`.

---

## 4. Proof of Zero Cost
All services used run strictly on free tiers:
- **Vercel** — Hobby (Free) Tier for frontend hosting.
- **Render** — Free Web Service tier for the stateless Express API.
- **Supabase** — Free Tier (PostgreSQL database + Auth + private Storage bucket).

> **Declaration:** No credit card was entered and no paid plan was started for any service. *(Confirm before final submission.)*

---

## 5. Scaling to 800 Users
- **Concurrent Usage:** With ~800 ABES students across clubs, peak bursts occur during event poster/notes uploads.
- **First Bottlenecks:** In-memory upload buffers on a single free Render instance, and PostgreSQL connection limits.
- **Horizontal Scaling:** Because the Express backend is completely stateless (no local disk persistence, JWT auth), multiple container instances can be placed behind a load balancer.
- **Database Connection Pooling:** Enable Supabase PgBouncer transaction pooling to handle high concurrent query volume without exhausting connections.
- **Storage & Bandwidth:** Direct short-lived signed URLs offload download bandwidth from the Express server to Supabase CDN storage.

---

## 6. Setup and API

### Local Installation
```bash
cd CampusDrive
npm --prefix backend install
npm --prefix frontend install
```

### Environment Variables
Copy `.env.example` into `backend/.env` and `frontend/.env`, then fill in your Supabase credentials:
- `ROLL_NO`, `COMMIT_HASH`, `PORT`, `FRONTEND_URL`
- `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (backend only!)
- `VITE_API_URL`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (frontend)

### Supabase Setup
1. Create a new Supabase project.
2. Open the SQL Editor and execute `database/schema.sql`.
3. Verify the private bucket `campusdrive` exists under **Storage**.

### Running Locally
```bash
# Terminal 1 (Backend)
npm --prefix backend run dev

# Terminal 2 (Frontend)
npm --prefix frontend run dev
```

### Running Tests
```bash
cd backend
node --test tests/*.test.js
```

### REST API Endpoints
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| POST | `/auth/signup` | Public | Register a new user |
| POST | `/auth/login` | Public | Sign in and obtain JWT |
| POST | `/tenants` | JWT | Create a new club/department (becomes Owner) |
| GET | `/tenants/me` | JWT + Tenant | Get current tenant, role, quota, invite code |
| POST | `/tenants/invite` | Owner | Generate a new invitation code |
| POST | `/tenants/join` | JWT | Join a tenant via invitation code |
| GET | `/members` | JWT + Tenant | List members of the tenant |
| POST | `/files/upload` | JWT + Tenant | Upload file (magic-byte check, 15 MB quota, 3-version cap) |
| GET | `/files` | JWT + Tenant | List/search/filter/sort tenant files |
| GET | `/files/:id` | JWT + Tenant | Get file metadata |
| GET | `/files/:id/download` | JWT + Tenant | Get short-lived signed URL or stream file |
| DELETE | `/files/:id` | JWT + Tenant | Delete file & all versions, freeing quota |
| GET | `/files/:id/versions` | JWT + Tenant | List retained versions |
| POST | `/files/:id/restore/:versionId` | JWT + Tenant | Restore an older version as new current version |
| POST | `/files/:id/share` | JWT + Tenant | Generate 10-minute expiring share link |
| GET | `/share/manage` | JWT + Tenant | List active & expired share links |
| GET | `/share/:token` | Public | Resolve/download share link (HTTP 410 if expired) |
| GET | `/activities` | JWT + Tenant | Immutable activity audit log |
| GET | `/storage/usage` | JWT + Tenant | Quota summary & breakdown by file type |
| GET | `/health` | Public | Returns `{ roll_no, problem: 3, commit }` |

---

## 7. Important Links
- **Frontend (Vercel):** `https://your-campusdrive.vercel.app`
- **Backend Health (Render):** `https://your-campusdrive-api.onrender.com/health`
- **GitHub Repository:** `https://github.com/your-username/CampusDrive`
- **Demo Video:** `https://youtu.be/your-demo-video`

---

## 8. Declaration
I declare that CampusDrive was built individually for the ABES Cloud Hackathon 2026 (Problem 3).

**AI Tools Used:**
- Used for scaffolding code structure, drafting SQL RLS policies, designing UI components, and generating documentation. All architecture decisions, parameters, security checks, and deployment steps were reviewed and verified.
