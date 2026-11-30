# NeuroAI Multi-Tenant AI Gateway - Website & User Roles Specification

> **Platform Overview:**  
> NeuroAI is a production-ready, high-throughput Multi-Tenant AI Gateway platform. It provides a unified, OpenAI-compatible proxy interface to access diverse AI models (LLMs, Vision, Audio, OCR, NLP) with real-time token metering, Upstash Redis-backed sliding-window rate limiting, and an offline payment/manual billing ledger.

---

## 1. Summary of User Roles

The platform enforces strict **Role-Based Access Control (RBAC)** across the backend (Express + JWT + Mongoose) and the frontend (React + Context API). There are **3 primary user roles**:

```mermaid
flowchart TD
    User([Platform Visitors & Users]) -->|Unauthenticated| Guest[1. Public Visitor / Developer]
    User -->|Sign In with Admin Credentials| SuperAdmin[2. Super Admin / Platform Owner]
    User -->|Sign In / Register with Company Credentials| Client[3. Client / Tenant Company]

    subgraph GuestAccess [Public Landing Page]
        Guest --> LP[Landing Page & Models Catalog]
        Guest --> Auth[Login / Registration Pop-up]
    end

    subgraph SuperAdminAccess [Super Admin Control Center]
        SuperAdmin --> A1[Admin Overview & KPI Dashboard]
        SuperAdmin --> A2[Tenants / Clients Manager]
        SuperAdmin --> A3[Manual Credits & Offline Billing]
        SuperAdmin --> A4[AI Models & Token Pricing Matrix]
        SuperAdmin --> A5[Platform Settings & Configuration]
        SuperAdmin --> A6[AI Gateway Playground]
    end

    subgraph ClientAccess [Client / Tenant Portal]
        Client --> C1[Client Token Dashboard]
        Client --> C2[Scoped API Keys Manager]
        Client --> C3[Usage Analytics & Historical Logs]
        Client --> C4[AI Gateway Playground]
        Client --> C5[Direct AI API Gateway Inference]
    end
```

| Role | Role Code in Database | Primary Responsibility | Default Credentials / Access |
| :--- | :--- | :--- | :--- |
| **Super Admin** | `superadmin` / `admin` | Complete platform owner, client management, token allocation, pricing & rate limits | `admin@neuroai.dev` / `Admin@123456` |
| **Client / Tenant** | `client` / `vendor` | AI API consumer, application developer, API key creator, model consumer | `client@neuroai.dev` / `Client@123456` (or `anand@technovalabs.ai` / `Password@123`) |
| **Public Visitor** | *Unauthenticated* | Browses landing page, discovers AI models & pricing packages, initiates sign-up | Public web access |

--- 

## 2. Super Admin Role (Platform Administrator)

The **Super Admin** is the master administrator of the entire infrastructure. This role is designed for the platform owner or company manager to operate, customize, and monetize the platform without touching backend code or databases directly.

### Key Capabilities & Responsibilities:
1. **Client / Tenant Management:**
   - Onboard new Client companies directly from the dashboard.
   - Assign Client name, email, company, initial plan tier, and token allowances.
   - **One-Click Killswitch:** Enable or disable client accounts instantly (blocks API key requests immediately).
   - View complete details of all registered clients, their active keys, and total spending.

2. **Token Allocation & Offline Billing Management:**
   - **No Payment Gateway Needed:** Record offline payments received through Bank Transfer, Cheque, Cash, NEFT/RTGS, or UPI.
   - Automatic currency-to-token converter: Entering an amount (e.g. ₹5,000) automatically credits tokens (e.g. 50,000 tokens) based on configured rates.
   - Instantly top-up client quotas so their APIs become immediately active and accessible.
   - Comprehensive Financial & Credit Ledger: Review historical transaction logs with payment modes, reference numbers, and timestamps.

3. **Global & Per-Model Rate Limiting:**
   - Set global default rate limits (e.g. 30 requests/minute) enforced across all clients.
   - Set **Per-Model Rate Limits** (e.g. 60 RPM for `gpt-4o-mini`, 15 RPM for `claude-3-5-sonnet`).
   - Set **Custom Per-Client Overrides** for VIP or enterprise clients who require higher throughput.

4. **AI Models Catalog & Pricing Customization:**
   - Set credit/token deduction costs for every single AI model (`gpt-4o`, `claude-3-5-sonnet`, `gemini-1.5-pro`, `deepseek-r1`, `meta-llama/llama-3-8b`, OCR, Audio).
   - Dynamically turn models **ON (Active)** or **OFF (Disabled)** globally.
   - Add new custom AI models to the catalog on the fly.

5. **Platform Configuration & Maintenance:**
   - Configure platform branding name and announcements banner shown to all clients.
   - Set platform currency symbol (`₹`, `$`, `€`) and credit conversion multipliers.
   - Toggle public self-registration on or off.
   - Toggle **Platform Maintenance Mode** (blocks public API traffic while keeping the admin portal operational).

### Accessible Pages for Super Admin:
| Page Name | Source File | URL Tab | Features Accessible |
| :--- | :--- | :--- | :--- |
| **Admin Overview** | `frontend/src/pages/SuperAdmin/AdminOverview.jsx` | `dashboard` | 4 KPI summary cards, Weekly requests bar chart, Time tracker clock, Project progress bars, Revenue donut chart, Active member roster. |
| **Tenants Manager** | `frontend/src/pages/SuperAdmin/TenantsManager.jsx` | `tenants` | Searchable client directory, "Add New Tenant" modal, Enable/Disable client toggle, Custom rate limit overrides, Plan selector. |
| **Manual Billing** | `frontend/src/pages/SuperAdmin/ManualBilling.jsx` | `billing` | Offline payment entry form, Amount-to-tokens calculator, Payment mode selector (Cash/UPI/Bank), Complete transaction ledger. |
| **AI Models & Pricing** | `frontend/src/pages/SuperAdmin/ModelsPricing.jsx` | `models` | Model matrix table, Token cost per inference editor, Rate limit (RPM) editor, Active/Disabled toggle switches, Add Custom Model modal. |
| **Platform Settings** | `frontend/src/pages/SuperAdmin/PlatformSettings.jsx` | `settings` | Currency symbol, Token exchange rate, Default RPM rate limit, Public registration toggle, Maintenance mode toggle, Announcement banner. |
| **AI Playground** | `frontend/src/pages/Tenant/ModelPlayground.jsx` | `playground` | Interactive inference console, System & User prompt testing, Live latency & rate limit header inspector, Code snippet generators (cURL, Python, Node.js). |

---

## 3. Client / Tenant Role (API Consumer & Developer)

The **Client** (also referred to as **Tenant** or **Vendor**) represents the customer company or individual developer who integrates NeuroAI APIs into their own applications (e.g. web apps, mobile apps, automations).

### Key Capabilities & Responsibilities:
1. **Self-Service Authentication:**
   - Register their company account from the landing page (when public registration is enabled).
   - Log in securely with strict email and password validation.

2. **Scoped API Key Generation & Management:**
   - Generate multiple API keys tailored for specific projects (e.g., "Production Backend", "Mobile App", "OCR Microservice").
   - **Service Scoping:** Restrict keys to specific capabilities:
     - `*` (Full Access to all models)
     - `llm` (Only text/chat completion models)
     - `vision` (Only image analysis & background removal)
     - `audio` (Only transcription & speech synthesis)
     - `ocr` (Only document scanning)
     - `nlp` (Only sentiment/ner analysis)
   - Choose Environment: `live` (`neuro_live_...`) or `test` (`neuro_test_...`).
   - Secure One-Time Key Display: Keys are shown once upon creation and stored hashed with SHA-256.
   - Key Lifecycle Management: Rotate keys (generates a new secret), Revoke keys immediately, or Delete key records.

3. **Quota & Balance Monitoring:**
   - View allocated monthly token quota (granted by Super Admin upon payment).
   - Track tokens consumed and remaining token balance in real time.
   - View company reference identifier to give to Super Admin for offline recharges.

4. **Usage Analytics & Invocations Audit Trail:**
   - View consumption trends across 7-day, 14-day, or 30-day timeframes.
   - Filter logs by service type (LLM, Vision, Audio).
   - Inspect individual API request logs: Timestamp, API key used, Model/Endpoint called, Latency in milliseconds, Tokens charged, and HTTP status code.

5. **API Testing & Developer Playground:**
   - Test OpenAI-compatible `/v1/chat/completions` requests in the browser without writing code.
   - Inspect real-time response times and Redis rate limit headers (`X-RateLimit-Limit`, `X-RateLimit-Remaining`).
   - Copy-paste ready-made code snippets for **cURL**, **Python**, and **Node.js**.

### Accessible Pages for Client / Tenant:
| Page Name | Source File | URL Tab | Features Accessible |
| :--- | :--- | :--- | :--- |
| **Client Dashboard** | `frontend/src/pages/Tenant/TenantDashboard.jsx` | `dashboard` | 4 KPI cards (Monthly Quota, Tokens Used, Tokens Remaining, Active Keys), Quota utilization progress bar, Top-up payment reference card, Recent gateway requests table. |
| **API Keys** | `frontend/src/pages/Tenant/ApiKeys.jsx` | `keys` | Scoped API key generator, Environment selector (`live`/`test`), Secure one-time secret key reveal modal with one-click copy, Rotate key, Revoke key, Delete key. |
| **Usage Analytics** | `frontend/src/pages/Tenant/UsageAnalytics.jsx` | `analytics` | Time-series bar charts (7D/14D/30D), Service filter (LLM/Vision/Audio), Average latency tracker, Success rate SLA indicator, Comprehensive invocations log table. |
| **AI Playground** | `frontend/src/pages/Tenant/ModelPlayground.jsx` | `playground` | Interactive console with model selector, System/User prompt inputs, Live response output, Token counter, Header inspector, Exportable code snippets (cURL, Python, Node.js). |

---

## 4. Public Visitor (Unauthenticated Guest)

Any visitor who opens the application before logging in is treated as an unauthenticated visitor.

### Key Capabilities & Features:
1. **Explore Landing Page (`frontend/src/pages/Landing/LandingPage.jsx`):**
   - View modern SaaS hero section with live dashboard preview graphics.
   - Learn about platform architecture: Multi-tenant isolation, Upstash Redis rate limiting, unified OpenAI compatibility.
   - Explore supported AI model catalog and capabilities.
   - View subscription package tiers (Free, Starter, Growth, Enterprise).
2. **Access Authentication Modal (`frontend/src/components/auth/AuthModal.jsx`):**
   - Switch between **Sign In** and **Register Tenant** tabs.
   - Strict client-side validation (RFC-compliant email check, 6+ character password).
   - **Quick 1-Click Test Sign-In:**
     - 👑 **Super Admin:** Auto-fills `admin@neuroai.dev`
     - 🏢 **Sample Tenant:** Auto-fills `tenant@company.com`

---

## 5. Comprehensive Feature & Accessibility Matrix

This matrix compares the exact permissions and accessible features between the user roles:

| Feature / Action                                      |        Super Admin        |  Client / Tenant  |   Public Visitor   |
| :---------------------------------------------------- | :-----------------------: | :---------------: | :----------------: |
| **View Public Landing Page**                          |          ✅ Yes           |      ✅ Yes       |       ✅ Yes       |
| **Self-Service Registration**                         |      ❌ (Pre-seeded)      |      ✅ Yes       |       ✅ Yes       |
| **Strict Login with Credentials**                     |          ✅ Yes           |      ✅ Yes       |  ❌ (Must login)   |
| **View Global Platform Overview & KPI Cards**         |          ✅ Yes           |       ❌ No       |       ❌ No        |
| **View All Registered Clients Directory**             |          ✅ Yes           |       ❌ No       |       ❌ No        |
| **Onboard / Add New Client Manually**                 |          ✅ Yes           |       ❌ No       |       ❌ No        |
| **Enable / Disable Client Status (Killswitch)**       |          ✅ Yes           |       ❌ No       |       ❌ No        |
| **Override Individual Client Rate Limits**            |          ✅ Yes           |       ❌ No       |       ❌ No        |
| **Configure Global Default Rate Limits**              |          ✅ Yes           |       ❌ No       |       ❌ No        |
| **Configure AI Model Token Costs & RPM**              |          ✅ Yes           |       ❌ No       |       ❌ No        |
| **Enable / Disable Specific AI Models Globally**      |          ✅ Yes           |       ❌ No       |       ❌ No        |
| **Add New Custom AI Models to Catalog**               |          ✅ Yes           |       ❌ No       |       ❌ No        |
| **Record Offline Payments (Cash/UPI/Bank)**           |          ✅ Yes           |       ❌ No       |       ❌ No        |
| **Allocate / Refill Tokens for Client Quota**         |          ✅ Yes           |       ❌ No       |       ❌ No        |
| **View Platform-wide Financial Ledger**               |          ✅ Yes           |       ❌ No       |       ❌ No        |
| **Change Currency Symbol & Conversion Rates**         |          ✅ Yes           |       ❌ No       |       ❌ No        |
| **Toggle System Maintenance Mode**                    |          ✅ Yes           |       ❌ No       |       ❌ No        |
| **Set System Announcement Banner**                    |          ✅ Yes           |       ❌ No       |       ❌ No        |
| **View Own Quota Usage & Remaining Tokens**           |       ❌ (Views all)      |   ✅ Yes (Own)    |       ❌ No        |
| **Create Scoped API Keys (`*`, `llm`, `vision`)**     |  ✅ (On client's behalf)  |   ✅ Yes (Own)    |       ❌ No        |
| **Rotate, Revoke, or Delete API Keys**                |          ✅ Yes           |   ✅ Yes (Own)    |       ❌ No        |
| **View Time-Series Usage & Burn Rate Charts**         |      ✅ Yes (Global)      |   ✅ Yes (Own)    |       ❌ No        |
| **View Detailed Request Invocations & Latency**       |       ✅ Yes (All)        |   ✅ Yes (Own)    |       ❌ No        |
| **Interactive Model Playground Console**              |          ✅ Yes           |      ✅ Yes       |       ❌ No        |
| **Send Requests to API Gateway (`/v1/chat/...`)**     |          ✅ Yes           |  ✅ Yes (Via Key) |       ❌ No        |

---

## 6. How Key Platform Workflows Function

### A. How a Client Gets Onboarded and Uses AI APIs:
```mermaid
sequenceDiagram
    autonumber
    actor Client as Client / Tenant
    actor Admin as Super Admin
    participant Frontend as Web Dashboard
    participant Backend as Express API
    participant DB as MongoDB Atlas
    participant Redis as Upstash Redis
    participant Gateway as AI Gateway (/v1/...)

    Client->>Frontend: Registers account or contacts Admin
    Admin->>Frontend: Records offline payment in Manual Billing
    Frontend->>Backend: POST /api/admin/tenants/:id/add-credits (Amount, Credits)
    Backend->>DB: Updates client quota & saves transaction ledger
    Client->>Frontend: Logs in & navigates to API Keys
    Client->>Frontend: Creates Scoped API Key (e.g. 'neuro_live_xyz')
    Frontend->>Backend: POST /api/keys
    Backend->>DB: Stores SHA-256 key hash & returns raw key once
    Client->>Frontend: Copies key to clipboard
    Client->>Gateway: Sends API Call with 'Authorization: Bearer neuro_live_xyz'
    Gateway->>Redis: Checks sliding-window rate limit (RPM)
    alt Rate Limit Exceeded
        Gateway-->>Client: Returns HTTP 429 Too Many Requests
    else Rate Limit OK
        Gateway->>DB: Checks credit balance & deducts token cost
        Gateway-->>Client: Returns OpenAI-compatible AI Completion
    end
```

### B. How Rate Limiting Works Across Roles:
1. **Global Default:** Super Admin defines the default limit (e.g. 30 requests/minute) in **Platform Settings**.
2. **Per-Model Limit:** Super Admin sets specific RPMs for demanding models in **AI Models & Pricing** (e.g. 15 RPM for GPT-4o, 60 RPM for LLaMA 3).
3. **Per-Client Override:** If a specific Client pays for an enterprise package, the Super Admin can set an override (e.g. 300 RPM) in **Tenants Manager**.
4. **Per-Key Override:** When generating an API key, the Client can set a dedicated sub-limit for that key.
5. **Enforcement:** The gateway checks Upstash Redis using a millisecond sliding-window counter. If the threshold is crossed, Redis instantly rejects the request with HTTP 429 and headers indicating the reset time.

### C. How Offline Billing & Token Metering Works:
1. **Payment Collection:** The Client pays the company offline (Bank Transfer / Cash / Cheque / UPI).
2. **Admin Entry:** Super Admin enters the amount received under **Manual Billing**.
3. **Automatic Token Credit:** The platform calculates the tokens using the exchange rate (e.g. ₹1 = 10 credits) and adds them to the Client's `monthlyQuota`.
4. **Instant Unlock:** If the account was previously blocked or depleted, the platform immediately switches the Client to `isActive = true`.
5. **Real-Time Deduction:** As the Client makes API calls through `/v1/chat/completions` or vision endpoints, credits are deducted dynamically based on token length and model cost.

---

## 7. Security & Role Isolation Implementation

- **JWT Role Injection:** Upon login, JWT tokens encode the user's role (`superadmin`, `admin`, or `vendor`).
- **Backend Middleware Protection:**
  - `authenticateVendor`: Verifies valid JWT token and confirms the account is active.
  - `requireSuperAdmin`: Restricts all `/api/admin/*` endpoints strictly to users with `role: 'superadmin'` or `'admin'`. Any unauthorized attempt receives `403 Forbidden`.
- **Database Masking:** Secret API keys are never stored in plain text; only their SHA-256 hash and a 10-character prefix (e.g. `neuro_live_a1b2...`) are retained.
- **Frontend Route Protection:** `App.jsx` and `Sidebar.jsx` read the authenticated user's role and conditionally mount only authorized pages and menu options.
