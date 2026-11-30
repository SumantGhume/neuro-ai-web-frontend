# Antigravity MCP Server Setup Guide — SAP S/4HANA (`DS4`) Backend

Comprehensive setup and operational reference documenting how **Google Antigravity** connects to the on-premise **SAP S/4HANA (`DS4`)** backend via the **`@coaspe/sap-abap-mcp`** Model Context Protocol (MCP) server across Clients **`101`**, **`110`**, and **`120`**.

> **Note on Credentials:** Passwords are never stored in plain text in any JSON configuration file. On Windows, `@coaspe/sap-abap-mcp` encrypts all SAP credentials using **Windows DPAPI** scoped to the local Windows user account (`suman`).

---

## 1. Architecture Overview

Antigravity runs `@coaspe/sap-abap-mcp` locally over **MCP `stdio`** using Node.js (`npx`), and the MCP server communicates with the SAP S/4HANA (`DS4`) Application Server over **HTTPS REST/XML** via SAP **ABAP Development Tools (ADT)** endpoints (`/sap/bc/adt` on ICM port `44300`).

```mermaid
flowchart LR
    subgraph Local["Developer Workstation (Windows)"]
        AGY["Google Antigravity IDE / Agent"]
        CFG["C:\\Users\\suman\\.gemini\\config\\mcp_config.json<br/>Server: SAP-Krisala (--preset single)"]
        PROF["%APPDATA%\\sap-abap-mcp\\profiles.json<br/>(KRISALA_101, KRISALA, KRISALA_120)"]
        DPAPI["%APPDATA%\\sap-abap-mcp\\secrets\\*.dpapi<br/>(Windows DPAPI Encrypted Passwords)"]
        MCP["@coaspe/sap-abap-mcp<br/>(Node.js v24.16.0 / abap-adt-api)"]
        HOSTS["Windows hosts file<br/>192.168.41.33 -> vhkdxds4ap01.sap.krisala.com"]

        AGY <-->|"MCP stdio (single `sap` tool)"| MCP
        CFG -.->|"Launches"| MCP
        MCP -->|"Reads profiles"| PROF
        MCP -->|"Decrypts secret"| DPAPI
        MCP -->|"DNS lookup"| HOSTS
    end

    subgraph VPN["Corporate Network / FortiClient VPN"]
        TUN["Encrypted Tunnel (192.168.41.x)"]
    end

    subgraph SAP["SAP S/4HANA On-Premise (System ID: DS4)"]
        ICM["SAP ICM HTTPS :44300<br/>/sap/bc/adt"]
        C101["Client 101 (Development)<br/>User: SB_SUMANTG"]
        C110["Client 110 (Quality / UAT)<br/>User: SB_SUMANTG"]
        C120["Client 120 (Sandbox / Support)<br/>User: HBT_SUPPORT"]

        ICM --> C101
        ICM --> C110
        ICM --> C120
    end

    MCP -->|"HTTPS + Basic Auth"| TUN
    TUN -->|"vhkdxds4ap01.sap.krisala.com:44300"| ICM
```

---

## 2. SAP S/4HANA Client & User Matrix

All three environments connect to the same **DS4** application server (`https://vhkdxds4ap01.sap.krisala.com:44300`, internal IP `192.168.41.33`), separated by **SAP Client (`MANDT`)**, **SAP User**, and **MCP Profile ID**:

| MCP Profile ID | SAP System / Host | Client | SAP Username | Environment Type | Write Access (`readOnly`) | SQL Data Queries (`allowDataQueries`) | Auth Type | DPAPI Secret File |
| :--- | :--- | :---: | :--- | :--- | :---: | :---: | :--- | :--- |
| **`KRISALA_101`** | `DS4` (`vhkdxds4ap01.sap.krisala.com:44300`) | **`101`** | **`SB_SUMANTG`** | `development` | `false` *(writes enabled)* | `true` | `basic` | `%APPDATA%\sap-abap-mcp\secrets\KRISALA_101.dpapi` |
| **`KRISALA`** | `DS4` (`vhkdxds4ap01.sap.krisala.com:44300`) | **`110`** | **`SB_SUMANTG`** | `quality` | *(not set / non-prod default)* | `true` | `basic` | `%APPDATA%\sap-abap-mcp\secrets\KRISALA.dpapi` |
| **`KRISALA_120`** | `DS4` (`vhkdxds4ap01.sap.krisala.com:44300`) | **`120`** | **`HBT_SUPPORT`** | `development` | *(not set / non-prod default)* | `true` | `basic` | `%APPDATA%\sap-abap-mcp\secrets\KRISALA_120.dpapi` |

### Key Client Roles
- **Client `101` (`SB_SUMANTG` — Profile `KRISALA_101`)**: Master ABAP development & customizing workbench client. Used for creating/editing DDIC tables, ABAP programs, classes, and managing Workbench/Customizing Transport Requests (`DS4K9*`).
- **Client `110` (`SB_SUMANTG` — Profile `KRISALA`)**: Quality & Integration testing client (`SOAMANAGER` endpoints, CPI iFlow integration checks, and ABAP/table inspection). This is the profile currently pinned in Antigravity's `mcp_config.json`.
- **Client `120` (`HBT_SUPPORT` — Profile `KRISALA_120`)**: Functional/business sandbox and support client. Used for functional end-to-end verification (e.g., Sales Orders, PO/RA Bill workflows, `ZSD_CIP`, and database/table inspection).

---

## 3. Prerequisites (Workstation, Network & SAP Backend)

### 3.1 Local Workstation Software
- **Node.js**: `v24.16.0` (package requires `>=20`; Node.js 22/24 LTS recommended) and **npm** (`11.13.0`).
- **MCP Server Package**: `@coaspe/sap-abap-mcp` (resolved via `npx -y @coaspe/sap-abap-mcp@latest`; cached locally in `%LOCALAPPDATA%\npm-cache\_npx\` with versions `2.2.0` and `2.3.0`).
- **SAP GUI (Optional, for landscape reference)**: Configured at `192.168.41.33:3200` (`DS4` - Development server) in `%APPDATA%\SAP\Common\SAPUILandscape.xml`.

### 3.2 Network, VPN & `hosts` File Mapping
1. **VPN Connectivity**: Connect to the corporate VPN (**FortiClient**) so the internal `192.168.41.x` SAP network is reachable.
2. **Windows `hosts` Mapping** (`C:\Windows\System32\drivers\etc\hosts`):
   Ensure the SAP S/4HANA hostname resolves to the internal IP address:
   ```text
   192.168.41.33	vhkdxds4ap01.sap.krisala.com	vhkdxds4ap01
   ```
   *(Additional Krisala landscape hosts such as `vhkdxds4as01.sap.krisala.com` at `192.168.41.43` and `vhkdxhd4db01.sap.krisala.com` at `192.168.41.34` are also mapped in the same `hosts` file.)*

### 3.3 TLS / HTTPS Certificate Trust
- The Antigravity runtime sets `NODE_USE_SYSTEM_CA=1` in the process environment (supported on Node 22.19+ / 24.6+), allowing Node.js to trust certificates in the Windows certificate store without needing a per-profile `caFile`.
- Always connect using the hostname `https://vhkdxds4ap01.sap.krisala.com:44300` rather than raw IP so TLS hostname verification succeeds. *(If standalone Node test scripts ever target `https://192.168.41.33:44300` directly by IP, they bypass hostname validation explicitly via `process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0'`—do **not** set that globally for the MCP server.)*

### 3.4 SAP S/4HANA Backend Prerequisites
- **ADT Services Enabled (`SICF`)**: ABAP Development Tools ICF services under `/sap/bc/adt` (including `/sap/bc/adt/discovery`) must be active on ICM port `44300`.
- **SAP User Authorizations**:
  - `SB_SUMANTG` (Clients `101` and `110`): Developer / ADT access (`S_ADT_RES`, `S_DEVELOP`, `S_TRANSPRT`, and table/RFC query permissions as applicable).
  - `HBT_SUPPORT` (Client `120`): Support / ADT read & query authorizations (`S_ADT_RES`, `S_TABU_NAM` / `S_TABU_DIS` / RFC query access).

---

## 4. Step-by-Step Setup: SAP Connection Profiles & DPAPI Secrets

Connection profiles for `@coaspe/sap-abap-mcp` are stored independently of any MCP host at:
- **Profile Config**: `C:\Users\suman\AppData\Roaming\sap-abap-mcp\profiles.json` (`%APPDATA%\sap-abap-mcp\profiles.json`)
- **Encrypted Secrets**: `C:\Users\suman\AppData\Roaming\sap-abap-mcp\secrets\<PROFILE_ID>.dpapi`

### Step 1: Create the Three Profiles via CLI (`npx.cmd`)

Run the following commands in PowerShell (`npx.cmd` on Windows). The `--login` flag validates SAP ADT authentication before writing the profile and prompts securely for the password (without echoing it), encrypting it via Windows DPAPI.

#### A. Client `101` — User `SB_SUMANTG` (`KRISALA_101`, Development + Writes Enabled)
```powershell
npx.cmd -y @coaspe/sap-abap-mcp@latest profile add KRISALA_101 `
  --url https://vhkdxds4ap01.sap.krisala.com:44300 `
  --client 101 `
  --language EN `
  --environment development `
  --username SB_SUMANTG `
  --allow-writes `
  --allow-data-queries `
  --login
```
> Setting `--allow-writes` explicitly writes `"readOnly": false`, which upgrades `profiles.json` to format `"version": 2`.

#### B. Client `110` — User `SB_SUMANTG` (`KRISALA`, Quality / UAT)
```powershell
npx.cmd -y @coaspe/sap-abap-mcp@latest profile add KRISALA `
  --url https://vhkdxds4ap01.sap.krisala.com:44300 `
  --client 110 `
  --language EN `
  --environment quality `
  --username SB_SUMANTG `
  --allow-data-queries `
  --login
```

#### C. Client `120` — User `HBT_SUPPORT` (`KRISALA_120`, Sandbox / Support)
```powershell
npx.cmd -y @coaspe/sap-abap-mcp@latest profile add KRISALA_120 `
  --url https://vhkdxds4ap01.sap.krisala.com:44300 `
  --client 120 `
  --language EN `
  --environment development `
  --username HBT_SUPPORT `
  --allow-data-queries `
  --login
```

> **Alternative Interactive Setup:** You can also create/edit profiles interactively via `npx.cmd -y @coaspe/sap-abap-mcp@latest setup` or the browser wizard `npx.cmd -y @coaspe/sap-abap-mcp@latest onboard` (note that the browser wizard defaults new profiles to `readOnly: true` unless changed in Access Scope).

### Step 2: Resulting `profiles.json` Configuration

After all three profiles are configured, `C:\Users\suman\AppData\Roaming\sap-abap-mcp\profiles.json` has the following exact structure:

```json
{
  "version": 2,
  "profiles": [
    {
      "id": "KRISALA_120",
      "url": "https://vhkdxds4ap01.sap.krisala.com:44300",
      "client": "120",
      "language": "EN",
      "environment": "development",
      "allowDataQueries": true,
      "allowedPackages": [],
      "authType": "basic",
      "username": "HBT_SUPPORT"
    },
    {
      "id": "KRISALA",
      "url": "https://vhkdxds4ap01.sap.krisala.com:44300",
      "client": "110",
      "language": "EN",
      "environment": "quality",
      "allowDataQueries": true,
      "allowedPackages": [],
      "authType": "basic",
      "username": "SB_SUMANTG"
    },
    {
      "id": "KRISALA_101",
      "url": "https://vhkdxds4ap01.sap.krisala.com:44300",
      "client": "101",
      "language": "EN",
      "environment": "development",
      "allowDataQueries": true,
      "readOnly": false,
      "allowedPackages": [],
      "authType": "basic",
      "username": "SB_SUMANTG"
    }
  ]
}
```

### Step 3: How Credential Encryption & SQL Guardrails Work
- **DPAPI Storage (`dist/src/secret-store.js`)**: `WindowsDpapiSecretStore` encrypts each password via PowerShell `ConvertFrom-SecureString` into:
  - `secrets\KRISALA_101.dpapi`
  - `secrets\KRISALA.dpapi`
  - `secrets\KRISALA_120.dpapi`
- **Data Query Guardrails (`allowDataQueries: true`)**: Because `blockedDataSources` is not overridden in `profiles.json`, `@coaspe/sap-abap-mcp` enforces its default read-only SQL validator and blocks queries referencing `USR*`, `PA0*`, and `HRP1000` tables/identifiers.

---

## 5. Step-by-Step Setup: Antigravity MCP Server Registration

### 5.1 Current Active Antigravity Configuration (`mcp_config.json`)

Antigravity reads its MCP server definitions from `C:\Users\suman\.gemini\config\mcp_config.json`:

```json
{
  "mcpServers": {
    "SAP-Krisala": {
      "args": [
        "-y",
        "@coaspe/sap-abap-mcp@latest",
        "serve",
        "--profile",
        "KRISALA",
        "--preset",
        "single"
      ],
      "command": "npx"
    }
  }
}
```

#### What Each Option Does
- **`"SAP-Krisala"`**: The MCP server name inside Antigravity. Antigravity caches the server's tool descriptor under `C:\Users\suman\.gemini\antigravity\mcp\SAP-Krisala\sap.json` and `instructions.md`, and stores tool approval grants (`"mcp(SAP-Krisala/sap)"`) in `C:\Users\suman\.gemini\config\config.json`.
- **`"--preset", "single"`**: Activates single-tool gateway mode. Instead of exposing dozens/hundreds of tool schemas upfront, the server exposes one `sap` tool (~209 tokens vs 883+ tokens in minimal mode) supporting `search`, `describe`, and capability invocation.
- **`"--profile", "KRISALA"`**: Restricts `ConnectionManager` (`allowedProfileId = "KRISALA"`) to **only** the `KRISALA` profile (Client `110`, User `SB_SUMANTG`). Calling `sap.system.list` returns only `KRISALA`, and passing `KRISALA_101` or `KRISALA_120` in that pinned server returns `PROFILE_NOT_ALLOWED`.

---

### 5.2 Connecting Clients `101`, `110`, and `120` in Antigravity

Because `profiles.json` already defines all three profiles (`KRISALA_101`, `KRISALA`, `KRISALA_120`), you have **three supported options** depending on whether you want a single unified server or isolated per-client servers:

#### Option A: Unscoped Multi-Client MCP Server (All 3 Clients in One Server)
Remove `"--profile", "KRISALA"` from `C:\Users\suman\.gemini\config\mcp_config.json`:

```json
{
  "mcpServers": {
    "SAP-Krisala": {
      "command": "npx",
      "args": [
        "-y",
        "@coaspe/sap-abap-mcp@latest",
        "serve",
        "--preset",
        "single"
      ]
    }
  }
}
```
- Restart Antigravity / reload MCP servers.
- `sap.system.list` now returns all three systems (`KRISALA_101`, `KRISALA`, `KRISALA_120`), and the agent targets the desired client/user via `systemId` (`"KRISALA_101"`, `"KRISALA"`, or `"KRISALA_120"`).

#### Option B: Separate Client-Pinned MCP Servers (Strict Client Isolation)
Keep `--profile` pinned per server entry in `C:\Users\suman\.gemini\config\mcp_config.json` so each client/user is exposed as its own distinct MCP server:

```json
{
  "mcpServers": {
    "SAP-Krisala-101": {
      "command": "npx",
      "args": [
        "-y",
        "@coaspe/sap-abap-mcp@latest",
        "serve",
        "--profile",
        "KRISALA_101",
        "--preset",
        "single"
      ]
    },
    "SAP-Krisala-110": {
      "command": "npx",
      "args": [
        "-y",
        "@coaspe/sap-abap-mcp@latest",
        "serve",
        "--profile",
        "KRISALA",
        "--preset",
        "single"
      ]
    },
    "SAP-Krisala-120": {
      "command": "npx",
      "args": [
        "-y",
        "@coaspe/sap-abap-mcp@latest",
        "serve",
        "--profile",
        "KRISALA_120",
        "--preset",
        "single"
      ]
    }
  }
}
```
> **Recommended for Safety:** Pinning `--profile` per server (or keeping `KRISALA` pinned by default) prevents accidental writes or queries against the wrong SAP client.

#### Option C: Direct Node.js `abap-adt-api` Scripts Using the Same DPAPI Store
When `SAP-Krisala` is pinned to `--profile KRISALA` (Client `110`), local automation scripts (such as those under `C:\Users\suman\SAP_CPI_Integration\scratch\*.mjs`) can still authenticate to Client `101` (`SB_SUMANTG`) and Client `120` (`HBT_SUPPORT`) using the same Windows DPAPI credential store without hardcoding passwords:

```javascript
import { createDefaultSecretStore } from '@coaspe/sap-abap-mcp/dist/src/secret-store.js';
import { ADTClient } from 'abap-adt-api';

const store = createDefaultSecretStore();

// Client 101 (SB_SUMANTG)
const pwd101 = await store.get('KRISALA_101'); // or 'KRISALA' if sharing SB_SUMANTG password
const client101 = new ADTClient('https://vhkdxds4ap01.sap.krisala.com:44300', 'SB_SUMANTG', pwd101, '101', 'EN');
await client101.login();

// Client 110 (SB_SUMANTG)
const pwd110 = await store.get('KRISALA');
const client110 = new ADTClient('https://vhkdxds4ap01.sap.krisala.com:44300', 'SB_SUMANTG', pwd110, '110', 'EN');
await client110.login();

// Client 120 (HBT_SUPPORT)
const pwd120 = await store.get('KRISALA_120');
const client120 = new ADTClient('https://vhkdxds4ap01.sap.krisala.com:44300', 'HBT_SUPPORT', pwd120, '120', 'EN');
await client120.login();
```

---

## 6. Using the `sap` MCP Tool (`--preset single` Workflow)

Because `SAP-Krisala` runs with `--preset single`, Antigravity interacts with SAP through a 3-step `search -> describe -> invoke` flow on the single `sap` tool:

1. **Search capabilities**:
   ```json
   {
     "name": "search",
     "arguments": { "query": "system" }
   }
   ```
2. **Describe a capability** (returns `risk`, `schemaHash`, and `inputSchema`):
   ```json
   {
     "name": "describe",
     "arguments": { "name": "sap.system.list" }
   }
   ```
3. **Invoke the capability** (must pass the returned `risk` and `schemaHash`):
   ```json
   {
     "name": "sap.system.list",
     "risk": "read",
     "schemaHash": "6015ee1d8436bbecaac3b1d0f3665a0b5434ae14fe281877fe240cfbe3cf1a16",
     "arguments": {}
   }
   ```
   *(Re-run `describe` if the server returns `CAPABILITY_SCHEMA_CHANGED`.)*

---

## 7. Verification & Health Check Commands

Run these commands in Windows PowerShell (with corporate VPN connected) to verify all three profiles and refresh credentials when SAP passwords change:

```powershell
# 1. List all saved SAP profiles (reads profiles.json)
npx.cmd -y @coaspe/sap-abap-mcp@latest profile list

# 2. Check local DPAPI credential availability for each profile
npx.cmd -y @coaspe/sap-abap-mcp@latest auth status KRISALA_101
npx.cmd -y @coaspe/sap-abap-mcp@latest auth status KRISALA
npx.cmd -y @coaspe/sap-abap-mcp@latest auth status KRISALA_120

# 3. Perform live SAP ADT login & system diagnostics check per client
npx.cmd -y @coaspe/sap-abap-mcp@latest doctor KRISALA_101
npx.cmd -y @coaspe/sap-abap-mcp@latest doctor KRISALA
npx.cmd -y @coaspe/sap-abap-mcp@latest doctor KRISALA_120
```

### Rotating / Updating a Password
If `SB_SUMANTG` or `HBT_SUPPORT` password changes in SAP:
```powershell
npx.cmd -y @coaspe/sap-abap-mcp@latest auth login KRISALA_101 --username SB_SUMANTG
npx.cmd -y @coaspe/sap-abap-mcp@latest auth login KRISALA --username SB_SUMANTG
npx.cmd -y @coaspe/sap-abap-mcp@latest auth login KRISALA_120 --username HBT_SUPPORT
```

---

## 8. Troubleshooting Guide

| Symptom / Error Code | Root Cause | Resolution |
| :--- | :--- | :--- |
| **`PROFILE_NOT_ALLOWED`** | `mcp_config.json` passes `--profile KRISALA`, blocking `KRISALA_101` or `KRISALA_120`. | Remove `--profile KRISALA` for multi-client mode (Option A) or register dedicated `SAP-Krisala-101` / `SAP-Krisala-120` servers (Option B). |
| **`ECONNREFUSED` / Timeout to `192.168.41.33:44300`** | Corporate VPN disconnected or `hosts` mapping missing. | Connect FortiClient VPN and verify `192.168.41.33 vhkdxds4ap01.sap.krisala.com` exists in `C:\Windows\System32\drivers\etc\hosts`. |
| **`SAP_TLS_CERTIFICATE_UNTRUSTED`** | Node.js does not trust the corporate/SAP TLS certificate chain. | Ensure `NODE_USE_SYSTEM_CA=1` is active (Node 24.6+) or attach a PEM CA via `profile edit <ID> --ca-file <abs-path.pem>`. |
| **`AUTH_REQUIRED` / HTTP `401`** | Missing or expired SAP password in DPAPI store, or locked SAP user. | Run `npx.cmd -y @coaspe/sap-abap-mcp@latest auth login <PROFILE_ID>` after confirming the user isn't locked in `SU01`. |
| **`WINDOWS_SECRET_READ_FAILED`** | DPAPI `.dpapi` files are tied to the current Windows user & machine. | Re-run `auth login <PROFILE_ID>` on the current Windows user session to re-encrypt credentials. |
| **ADT 403 / Authorization Error** | SAP user lacks ADT or table query authorizations in that client, or table matches `USR*`/`PA0*`/`HRP1000`. | Verify `S_ADT_RES` / `S_DEVELOP` / `S_TABU_*` roles in `SU01`/`PFCG`; avoid blocked security/HR prefix tables. |
