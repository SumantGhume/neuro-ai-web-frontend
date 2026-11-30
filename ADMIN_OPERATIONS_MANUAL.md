Super Admin email = `admin@neuroai.dev`
Super Admin Password = `Admin@123456`
Client User email = `client@neuroai.dev`
Client User Password = `Client@123456`


# 📘 NeuroAI Platform — Super Admin & Manager Operations Manual

> **Document Purpose:** Complete, step-by-step operational handbook for the Platform Manager / Super Admin. This guide allows any manager to operate, onboard clients, collect payments, allocate tokens, issue API keys, and monitor rate limits independently without requiring developer assistance.

---

## 📑 Table of Contents

1. [Executive Overview & Platform Concept](#1-executive-overview--platform-concept)
2. [Quick Access & Admin Credentials](#2-quick-access--admin-credentials)
3. [Master Visual Flowcharts](#3-master-visual-flowcharts)
   - [A. Overall Platform Architecture & User Hierarchy](#a-overall-platform-architecture--user-hierarchy)
   - [B. Client Onboarding & Payment-to-Tokens Lifecycle](#b-client-onboarding--payment-to-tokens-lifecycle)
   - [C. API Call, Rate Limiting & Token Deduction Workflow](#c-api-call-rate-limiting--token-deduction-workflow)
4. [Step-by-Step Manager Standard Operating Procedures (SOPs)](#4-step-by-step-manager-standard-operating-procedures-sops)
   - [SOP 1: Accessing the Super Admin Dashboard](#sop-1-accessing-the-super-admin-dashboard)
   - [SOP 2: Registering & Onboarding a New Company / Tenant](#sop-2-registering--onboarding-a-new-company--tenant)
   - [SOP 3: Recording Offline Payments & Allocating Tokens (The Amount Form)](#sop-3-recording-offline-payments--allocating-tokens-the-amount-form)
   - [SOP 4: Creating, Viewing, and Managing API Keys](#sop-4-creating-viewing-and-managing-api-keys)
   - [SOP 5: Managing Rate Limits (Global & Per-Company Overrides)](#sop-5-managing-rate-limits-global--per-company-overrides)
   - [SOP 6: Configuring AI Model Token Costs & Availability](#sop-6-configuring-ai-model-token-costs--availability)
   - [SOP 7: Testing Live AI Inference in the Playground](#sop-7-testing-live-ai-inference-in-the-playground)
   - [SOP 8: Emergency Controls & Maintenance Mode](#sop-8-emergency-controls--maintenance-mode)
5. [Manager's Daily & Weekly Checklist](#5-managers-daily--weekly-checklist)
6. [Troubleshooting & Customer Support Guide](#6-troubleshooting--customer-support-guide)
7. [System Startup & Server Commands Reference](#7-system-startup--server-commands-reference)

---

## 1. Executive Overview & Platform Concept

The **NeuroAI Gateway** is a multi-tenant AI distribution marketplace. It allows our organization to host high-performance open-source AI models (Text/LLM, Face Verification, Background Removal, Audio Transcription, OCR Document Scanning) and resell secure access to external client companies, coaching centers, software firms, or internal departments.

### Key Business Metrics Managed by You:
- **Tenants / Clients:** The companies or institutes using our AI APIs.
- **Tokens / Credits:** The digital currency consumed when calling AI models (e.g., 1 LLM token = 1 credit; 1 OCR page = 20 credits).
- **Exchange Ratio:** Default configured at **₹1 = 10 Credits** (or $1 = 1,000 Credits). A client paying ₹5,000 receives 50,000 credits.
- **Rate Limiting:** Protects our servers from abuse by limiting how many requests a client can send per minute (e.g., 30–120 requests/minute via Redis).

---

## 2. Quick Access & Admin Credentials

| Item | Details |
| :--- | :--- |
| **Admin Portal URL** | `http://localhost:5173` (or your production domain) |
| **Backend API Gateway** | `http://localhost:5000` |
| **Super Admin Email** | `admin@neuroai.dev` |
| **Super Admin Password** | `Admin@123456` |
| **Admin Privilege Level** | `superadmin` (Full read/write/billing/pricing authority) |

> [!IMPORTANT]
> Keep the Super Admin password confidential. The Super Admin account can generate unlimited tokens, alter model prices, and suspend any client account.

---

## 3. Master Visual Flowcharts

### A. Overall Platform Architecture & User Hierarchy

```mermaid
flowchart TD
    subgraph SuperAdmin["Super Admin (Manager)"]
        A1["Login to Admin Portal"]
        A2["Onboard Tenants"]
        A3["Record Payments & Add Tokens"]
        A4["Tune Model Pricing & Rate Limits"]
    end

    subgraph Platform["NeuroAI Core Gateway (Node.js + Express)"]
        P1["MongoDB Atlas (Permanent Records)"]
        P2["Upstash Redis (60s Sliding-Window Rate Limiter)"]
        P3["Security Engine (SHA-256 Hashing)"]
    end

    subgraph Tenants["Tenant Companies & Developers"]
        T1["Company A (e.g. Leo Computers)"]
        T2["Company B (Software Client)"]
        T3["Company C (Education Institute)"]
    end

    subgraph Models["AI Models Catalog"]
        M1["Qwen 2.5 7B LLM (Chat)"]
        M2["DeepFace (Face Verification)"]
        M3["Faster-Whisper (Audio STT)"]
        M4["PaddleOCR (Document Scanner)"]
    end

    A1 --> A2 & A3 & A4
    A2 & A3 & A4 --> Platform
    Platform --> Tenants
    Tenants -->|API Calls with Key| Platform
    Platform -->|Validated Requests| Models
```

---

### B. Client Onboarding & Payment-to-Tokens Lifecycle

```mermaid
flowchart LR
    Step1["1. Client Approaches Manager"] --> Step2["2. Offline Payment Received (Cash/UPI/NEFT)"]
    Step2 --> Step3["3. Manager Opens 'Manual Credits' Form"]
    Step3 --> Step4["4. Enter Amount (e.g. ₹5,000)"]
    Step4 --> Step5["5. System Calculates Tokens (50,000)"]
    Step5 --> Step6["6. Instant Activation & Transaction Logged"]
    Step6 --> Step7["7. Client Receives Secret API Key"]
    Step7 --> Step8["8. Client Makes AI Calls Immediately"]
```

---

### C. API Call, Rate Limiting & Token Deduction Workflow

```mermaid
sequenceDiagram
    autonumber
    actor Client as Client App / Server
    participant Gateway as NeuroAI Gateway (:5000)
    participant Redis as Upstash Redis (Sliding Window)
    participant Mongo as MongoDB Atlas
    participant AI as AI Model Engine

    Client->>Gateway: POST /v1/chat/completions (Bearer neuro_live_...)
    Gateway->>Mongo: Validate SHA-256 Key Hash & Active Status
    alt Key Invalid or Revoked
        Gateway-->>Client: 401 Unauthorized
    else Key Valid
        Gateway->>Redis: Check Sliding Window (Last 60s requests)
        alt Requests Exceed Limit (e.g. >60 req/min)
            Redis-->>Gateway: Rate Limit Exceeded
            Gateway-->>Client: 429 Too Many Requests (Retry-After: 15s)
        else Under Rate Limit
            Gateway->>Mongo: Verify Credit Balance > Required Tokens
            alt Balance Depleted
                Gateway-->>Client: 402 Payment Required (Zero Credits Left)
            else Sufficient Balance
                Gateway->>AI: Execute Inference
                AI-->>Gateway: Inference Response + Token Count
                Gateway->>Mongo: Deduct Credits & Save UsageLog
                Gateway-->>Client: Return JSON + Remaining Credits Metadata
            end
        end
    end
```

---

## 4. Step-by-Step Manager Standard Operating Procedures (SOPs)

### SOP 1: Accessing the Super Admin Dashboard

1. Open your web browser and navigate to **`http://localhost:5173`**.
2. You will see the **NeuroAI Landing Page**.
3. In the top right navigation bar, click the **"Sign In"** button (or click the **"Super Admin Demo"** button on the hero section).
4. A floating pop-up window will appear:
   - Click the **`👑 Super Admin`** 1-click button (this automatically fills `admin@neuroai.dev` and `Admin@123456`).
   - Click **"Sign In to Dashboard"**.
5. You are now inside the **Super Admin Operations Center**. The sidebar menu displays:
   - **Dashboard:** Platform KPIs, revenue stats, and request analytics.
   - **Tenants:** Company directory, onboarding, and status toggles.
   - **Manual Credits:** Payment recording and token allocation form.
   - **AI Models:** Model pricing, token costs, and service toggles.
   - **Settings:** Currency symbol, exchange rates, and announcements.
   - **Test Playground:** Live test console for AI calls.

---

### SOP 2: Registering & Onboarding a New Company / Tenant

Follow this procedure whenever a new school, company, or developer signs up as a client:

1. In the sidebar menu, click **"Tenants"**.
2. Click the black pill button: **`+ Add Tenant`** (top right).
3. Fill out the onboarding modal:
   - **Company Name:** Legal or business name (e.g., `Leo Computers Pune`).
   - **Contact Name:** Manager or technical lead name (e.g., `Suman Ghume`).
   - **Official Email:** Client's primary email (e.g., `contact@leocomputers.org`).
   - **Initial Token Quota:** Default is `10,000` (free trial). You can enter any custom number.
   - **Custom Rate Limit:** Leave blank to use the plan default (30 req/min) or enter a custom number (e.g., `120` for premium clients).
4. Click **"Create Tenant"**.
5. **CRITICAL STEP:** An **"API Key Created"** dialog will pop up showing the raw production key (e.g., `neuro_live_x7K9pQ8aB3...`):
   - Click the **Copy** button.
   - Send this key securely to the client.
   - Click **"Done"**.
   > *Note: For security, the raw key is never shown again. Only its prefix (`neuro_live_x7K9...`) is visible in the table.*

---

### SOP 3: Recording Offline Payments & Allocating Tokens (The Amount Form)

When a client pays you via **Cash, UPI / GPay, Bank NEFT / RTGS, or Cheque**, follow this procedure to credit their account immediately without using an automated payment gateway:

```
┌────────────────────────────────────────────────────────┐
│             ALLOCATE TOKENS BY AMOUNT FORM            │
├────────────────────────────────────────────────────────┤
│ Select Tenant:          [ Leo Computers Pune ▼ ]       │
│ Amount Received (₹):    [ 5000                 ]       │
│ Tokens to Credit:       [ 50000                ]       │
│ Payment Method:         [ Cash / UPI / NEFT  ▼ ]       │
│ Note / Invoice:         [ INV-2026-0042        ]       │
│                                                        │
│ [  CONFIRM & CREDIT ₹5,000 (50,000 TOKENS)  ]          │
└────────────────────────────────────────────────────────┘
```

1. In the sidebar menu, click **"Manual Credits"** (or click **"+ Add Amount"** directly next to any tenant in the Tenants tab).
2. Select the client company from the **"Select Tenant"** dropdown.
3. Enter the **Amount Received** (e.g., `5000` for ₹5,000).
4. The form **automatically calculates** the token grant based on your platform exchange rate (e.g., ₹5,000 × 10 = `50,000` tokens).
   - *Tip:* You can manually override this number if you wish to grant bonus promotional tokens!
5. Select the **Payment Method** (*Cash in Hand*, *UPI / QR Code*, *Bank Transfer*, *Cheque*, *Promotional Grant*).
6. Enter an **Admin Transaction Note** or receipt number (e.g., `Paid via PhonePe - UTR 402918239`).
7. Click **"Confirm & Credit Tokens"**.
8. **Results:**
   - The client's balance is **instantly increased**.
   - Their account is automatically set to **Active** (if previously suspended).
   - An immutable transaction record is added to the **Payment & Token Allocation Ledger** on the right side of the screen.

---

### SOP 4: Creating, Viewing, and Managing API Keys

Every client application needs an API key to communicate with our AI models.

#### How to Create an Additional Key for a Client:
1. Open the **Tenants** tab.
2. If you need to generate a dedicated key for their mobile app or secondary server, click on their row to view their key slots.
3. Click **"Create API Key"**, choose the environment (**Live** for production, **Test** for sandbox), and click **"Generate"**.
4. Copy the raw key and provide it to the client.

#### How to Revoke an API Key (If Leaked or Compromised):
1. In the API Keys table, locate the compromised key.
2. Click the red **"Revoke"** button.
3. The key's status immediately switches to `REVOKED`. Any software attempting to use this key will instantly receive a `403 Forbidden` response.

---

### SOP 5: Managing Rate Limits (Global & Per-Company Overrides)

Rate limits ensure no single client can crash our AI models by flooding them with requests.

#### Understanding Rate Limit Tiers:
- **Default Global Ceiling:** 30 requests per minute (configured in Settings).
- **Free Developer Tier:** 10 requests per minute.
- **Starter Tier:** 60 requests per minute.
- **Growth Tier:** 200 requests per minute.

#### How to Grant a VIP Client Higher Throughput:
1. Go to **"Tenants"**.
2. Click on the company you wish to modify.
3. In the **"Custom Rate Limit (req/min)"** field, enter their approved limit (e.g., `120`).
4. Click **"Update"**.
5. The **Upstash Redis sliding-window engine** updates its policy within milliseconds. The client can now execute up to 120 calls per 60-second window.

---

### SOP 6: Configuring AI Model Token Costs & Availability

You can set how many credits each AI model costs, and disable models for scheduled maintenance:

1. In the sidebar menu, click **"AI Models"**.
2. You will see the full catalog:

| Model ID | Display Name | Category | Default Cost | Manager Controls |
| :--- | :--- | :--- | :--- | :--- |
| `qwen2.5:7b` | Qwen 2.5 7B (LLM) | Text / LLM | **1 Credit / Token** | Change cost • Toggle Active/Disabled |
| `llama3:8b` | Llama 3 8B (LLM) | Text / LLM | **1 Credit / Token** | Change cost • Toggle Active/Disabled |
| `deepface-facenet` | DeepFace Facenet512 | Vision | **5 Credits / Call** | Change cost • Toggle Active/Disabled |
| `rembg-isnet` | Background Remover | Vision | **50 Credits / Image** | Change cost • Toggle Active/Disabled |
| `faster-whisper-int8` | Faster-Whisper STT | Audio | **10 Credits / Sec** | Change cost • Toggle Active/Disabled |
| `paddleocr-vl` | PaddleOCR Document Parser | OCR | **20 Credits / Page** | Change cost • Toggle Active/Disabled |
| `bge-small-en` | BGE Semantic Embeddings | NLP | **2 Credits / Vector** | Change cost • Toggle Active/Disabled |

3. To change a cost (e.g., raise OCR from 20 to 25 credits):
   - Type `25` into the **Credit Cost** box.
4. To disable a model during server updates:
   - Click the green **`ACTIVE`** button. It turns red (`DISABLED`).
5. Click the black button: **"Save Model Configurations"** at the top right.

---

### SOP 7: Testing Live AI Inference in the Playground

You can verify that the gateway, rate limiter, and credit deduction work correctly without writing any code:

1. In the sidebar menu, click **"Test Playground"**.
2. Select an AI Model (e.g., `Qwen 2.5 7B`).
3. Type or leave the default prompt in the **Prompt Input** box.
4. Click **"Send Live Request"**.
5. In the right panel, you will see the live response:
   - **HTTP 200 OK:** Confirms the request succeeded.
   - **Latency (ms):** Displays execution time (e.g., `14 ms`).
   - **RateLimit-Remaining:** Displays how many calls you have left in the current minute (e.g., `9`).
   - **Tokens & Credits Used:** Shows the exact credits deducted from the account.

---

### SOP 8: Emergency Controls & Maintenance Mode

#### To Temporarily Pause All External Client Traffic:
1. Go to **"Settings"**.
2. Check the box: **"Maintenance Mode (Pause External API)"**.
3. Click **"Save Platform Customizations"**.
4. External client calls will receive a polite `503 Service Unavailable` message while you upgrade infrastructure.

#### To Suspend a Delinquent or Abusive Client:
1. Go to **"Tenants"**.
2. Locate the client and click the red **"Suspend"** button.
3. Their status changes to `SUSPENDED`. All API keys belonging to that company are immediately blocked.
4. When they pay their invoice, click **"Activate"** to restore service instantly.

---

## 5. Manager's Daily & Weekly Checklist

### Daily Routine (5 Minutes):
- [ ] **Review Overview KPIs:** Check Total API Requests and error rates on the Dashboard.
- [ ] **Process Pending Payments:** Check bank / UPI accounts for incoming client payments and record them using the **Manual Credits** form.
- [ ] **Monitor Client Quotas:** In the **Tenants** tab, scan for clients whose quota balance is near `0`. Reach out to them to offer top-up packages before their service pauses.

### Weekly Routine (15 Minutes):
- [ ] **Audit Transactions Ledger:** Compare the **Manual Payment Ledger** against accounting bank statements.
- [ ] **Review Model Pricing:** Adjust token rates if infrastructure electricity or GPU costs change.
- [ ] **Review Active Keys:** Revoke any temporary or expired evaluation keys.

---

## 6. Troubleshooting & Customer Support Guide

When a client calls reporting an issue, use this quick reference table to diagnose and resolve it in seconds:

| Client Error Message | Root Cause | Solution for the Manager |
| :--- | :--- | :--- |
| **`HTTP 401 Unauthorized`**<br>`"Invalid API Key"` | Client is using a mistyped, incomplete, or non-existent API key. | Ask the client to verify their key starts with `neuro_live_`. If lost, issue a new key from the **Tenants** tab. |
| **`HTTP 402 Payment Required`**<br>`"Monthly credit quota exceeded"` | The client has used up all their tokens. | Open **Manual Credits**, enter their new payment amount, and click **Credit Tokens** to reactivate their access immediately. |
| **`HTTP 403 Forbidden`**<br>`"API Key revoked / Account suspended"` | The client account is marked `SUSPENDED` or their key was revoked. | Check the **Tenants** table. If suspended for non-payment, receive payment and click **Activate**. |
| **`HTTP 429 Too Many Requests`**<br>`"Rate limit exceeded"` | Client is sending more requests per minute than their plan permits. | Explain that their current plan allows e.g. 30 req/min. If they need higher throughput, set a **Custom Rate Limit Override** (e.g. `120`) in their tenant profile. |
| **`HTTP 503 Service Unavailable`** | Platform is in Maintenance Mode. | Go to **Settings** and uncheck **Maintenance Mode**. |

---

## 7. System Startup & Server Commands Reference

If the server or computer restarts, follow these simple terminal commands to bring the platform back online:

### Step 1: Start Backend Gateway (Terminal 1)
```powershell
cd D:\Projects\AI_Models\backend
npm run dev
```
*Expected output:*
```text
======================================================
  🧠 NeuroAI Gateway Server Running
  🚀 Listening on: http://localhost:5000
======================================================
[MongoDB] Connected successfully to: .../neuroai_gateway
[Redis] Connected successfully to Redis server.
```

### Step 2: Start Frontend Dashboard (Terminal 2)
```powershell
cd D:\Projects\AI_Models\frontend
npm run dev
```
*Expected output:*
```text
  VITE v8.3.5  ready in 240 ms
  ➜  Local:   http://localhost:5173/
```

### Server Health Check:
Open your browser to:
👉 `http://localhost:5000/health`
It will return:
```json
{
  "status": "healthy",
  "service": "NeuroAI MERN Gateway",
  "database": {
    "mongodb": "connected",
    "redis": "connected"
  }
}
```

---

*Manual prepared for NeuroAI Platform Operations. For architectural changes or Python AI model additions, refer to [AI_PLATFORM_ARCHITECTURE.md](file:///d:/Projects/AI_Models/neuro-ai-web-frontend/AI_PLATFORM_ARCHITECTURE.md).*
