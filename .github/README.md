[![Grok 5 API preview · n8n node](https://raw.githubusercontent.com/BeatAPI/n8n-nodes-grok-5/main/assets/cover.webp)](https://beatapi.io/grok-5-api)

# Grok 5 API Preview · n8n Community Node

[![npm version](https://img.shields.io/npm/v/%40beatapi%2Fn8n-nodes-grok-5)](https://www.npmjs.com/package/@beatapi/n8n-nodes-grok-5)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://github.com/BeatAPI/n8n-nodes-grok-5/blob/main/LICENSE)

[Grok 5 API](https://beatapi.io/grok-5-api) · [Grok 5 Prompt Gallery](https://beatapi.io/grok-5-prompts) · [Grok 4.7 API](https://beatapi.io/grok-4-7) · [What is Grok 5](https://beatapi.io/blog/what-is-grok-5)

Estimate per-item BeatAPI token costs for Grok 4.7, 4.6, and 4.5 offline in self-hosted n8n, or enable one static switch to send a potentially billed chat request per valid input item with no per-item interactive confirmation. Grok 5 is in SpaceXSI Closed Beta with no BeatAPI endpoint or quote yet. Package checks are offline and mocked—no live calls were run.

## Install in self-hosted n8n (Node.js 24+)

### Option 1: n8n GUI (Owner / Admin)

1. Sign in to your self-hosted n8n instance as an **Owner** or **Admin**.
2. Go to **Instance settings > Community nodes > Install**.
3. Enter the exact package name: `@beatapi/n8n-nodes-grok-5`
4. Confirm and install.

### Option 2: Manual install (optional)

In your n8n community nodes directory (`~/.n8n/nodes`), run:

```sh
npm install --ignore-scripts --legacy-peer-deps @beatapi/n8n-nodes-grok-5
```

Restart n8n after installation completes.

## Reproducible offline check (no API key required)

Add a **Manual Trigger** connected to **BeatAPI Grok** (`@beatapi/n8n-nodes-grok-5.beatGrok`) with these node inputs:

| Field | Value |
| --- | --- |
| **Operation** | `Estimate Cost` |
| **Model** | `grok-4.7` |
| **Prompt Tokens** | `1000` |
| **Cached Prompt Tokens** | `0` |
| **Completion Tokens** | `200` |

Or import the workflow JSON below into a fresh/disposable n8n instance (note: `"id": "grokBudgetDemo01"` is fixed, so import into a clean workflow to avoid overwriting an existing one):

```json
{
  "id": "grokBudgetDemo01",
  "name": "Grok offline estimate",
  "active": false,
  "nodes": [
    {
      "name": "Run",
      "type": "n8n-nodes-base.manualTrigger",
      "typeVersion": 1,
      "parameters": {},
      "position": [0, 0],
      "id": "start"
    },
    {
      "name": "Estimate",
      "type": "@beatapi/n8n-nodes-grok-5.beatGrok",
      "typeVersion": 1,
      "parameters": {
        "operation": "estimate",
        "model": "grok-4.7",
        "inputTokens": 1000,
        "cached": 0,
        "outputTokens": 200
      },
      "position": [250, 0],
      "id": "estimate"
    }
  ],
  "connections": {
    "Run": {
      "main": [
        [
          {
            "node": "Estimate",
            "type": "main",
            "index": 0
          }
        ]
      ]
    }
  }
}
```

Expected output for one item:

```json
{
  "model": "grok-4.7",
  "estimate": {
    "minimum_usd": 0.00112,
    "maximum_usd": 0.00112,
    "budget_usd": 0.00112,
    "tier": "standard",
    "estimate_only": true
  }
}
```

Setting **Cached Prompt Tokens** to `400` changes `budget_usd` to **`0.00091`**.

| Operation | Credential | Each input item returns |
| --- | --- | --- |
| `Estimate Cost` | None | `model` and offline USD `estimate` |
| `Send Chat` | **BeatAPI Grok API** | `text`, usage counts, and `estimate` |

## Send one paid item (opt-in)

Start with a single manual trigger item. Select **Send Chat**, create a **BeatAPI Grok API** credential in n8n, and paste your key into its masked **API Key** field (never place API keys in workflow JSON). Choose `grok-4.7`, `grok-4.6`, or `grok-4.5`, enter a **Prompt** (for example `Summarize: delivery moved to Friday.`), review **Max Tokens** (`1–8,192`, default `2,000`), and turn on **Allow Paid Request per Item** (default `false`) only when ready to incur charges.

Each input item can trigger a billed request. The node preserves item pairing; with **Continue On Fail** enabled, route items containing `error` to a review branch. Replaying an entire workflow can bill previously successful items again.

## Configurable models & pricing boundaries

| Model ID | Status on BeatAPI | Cached Input USD / 1M¹ |
| --- | --- | ---: |
| `grok-4.7` | Live (current) | 0.175 |
| `grok-4.6` | Live (legacy) | 0.175 |
| `grok-4.5` | Live (legacy) | 0.105 |

¹ BeatAPI pricing snapshot, `2027-01-01` UTC. Below `200,000` prompt tokens, all three models use `$0.70 / 1M` uncached input tokens and `$2.10 / 1M` output tokens. At **`200,000` prompt tokens or more**, all three rates double across the entire request (Chat documentation and product FAQ include the `200,000` boundary even though one product table writes "over"). Reserve **`$0.28`** for exactly `200,000` uncached input tokens with zero output. Use `budget_usd` for planning; actual charges depend on metered usage and your account.

Cached tokens are included in the prompt total, and reasoning tokens are included in completion tokens. Missing usage totals yield a `null` estimate; if optional `prompt_tokens_details.cached_tokens` is omitted, the estimate assumes zero cache hits. If the response omits `model`, the node reports the requested ID—that field alone does not confirm backend routing.

## Response contract & error checks

Each approved item sends one non-streaming `POST /v1/chat/completions` to `direct.beatapi.io` using the **BeatAPI Grok API** Bearer credential. A valid completion requires non-empty text and `finish_reason: "stop"`. The local output cap defaults to `2,000` tokens (`1–8,192`).

| Signal | Check first |
| --- | --- |
| `401` or `402` | **BeatAPI Grok API** credential or available BeatAPI balance |
| `429` or timeout | Rate limits and prior metered usage before any manual retry |
| Incomplete answer | Reasoning may have consumed **Max Tokens**; inspect charges before raising the limit |

## Published score comparison (standalone script, not a node operation)

The **BeatAPI Grok** n8n node exposes only `Estimate Cost` and `Send Chat`—published benchmark comparison is **not** a node operation. Installing via the n8n GUI does not create a `node_modules` directory or `compare.cjs` in your current working directory; the selected rows from the [SpaceXSI launch chart](https://x.com/SpaceXSI/status/2138737888007487986) (`2026-12-31` UTC) are transcribed directly below (comparing **Grok 4.7 xhigh** with **Grok 5 Beta max** at different effort settings; no models were run):

| Benchmark | Grok 4.7 xhigh | Grok 5 Beta max* | Delta |
| --- | ---: | ---: | ---: |
| CodeBench 4.1 | 48.6% | 67.5% | +18.9 pp |
| Terminal-Bench 4.1 | 25.3% | 67.7% | +42.4 pp |
| AA-Briefcase v1.1 | 1628 | 1822 | +194 Elo |
| SWE-Marathon v1.2 | — | 85.0% | — |

\* Grok 5 Beta max (`pp` = percentage points). Missing source cells and their deltas stay `null`. To print this table as JSON offline, run `node compare.cjs` from a cloned repository checkout, or—after a manual install in `~/.n8n/nodes`—run `node node_modules/@beatapi/n8n-nodes-grok-5/compare.cjs` from `~/.n8n/nodes`. Published scores do not establish API availability, cost, or performance on your workload.

## Grok 5 Closed Beta migration checklist

The [SpaceXSI restricted beta announcement](https://x.com/elonmusk/status/2138440381725319215) dates to `2026-12-31` UTC. On `2027-01-01`, BeatAPI listed no Grok 5 text endpoint or price, and this node intentionally rejects `grok-5` / `grok-5-beta`. The inert file `migration.disabled.json` is documentation only—no runtime code reads it, and there is no automatic GA or one-line switch.

Before enabling any future Grok 5 route:

1. Verify a published BeatAPI model ID, endpoint, response fields, pricing, and account access.
2. Update the model allowlist, pricing logic, and offline mock tests together.
3. Run one separately approved, budgeted item before routing production workflows.
4. Keep `grok-4.7` configured for immediate rollback.

## Contributor tests (source checkout only)

Not required for n8n GUI or manual package users. If you clone this repository to contribute, install locked dependencies first (`npm ci --ignore-scripts --legacy-peer-deps`), then run the offline mocked test suite and standalone score script:

```sh
npm ci --ignore-scripts --legacy-peer-deps
npm test
node compare.cjs
```

## References

[Grok 5 API](https://beatapi.io/grok-5-api) · [Grok 5 Prompt Gallery](https://beatapi.io/grok-5-prompts) · [Grok 4.7 API](https://beatapi.io/grok-4-7) · [What is Grok 5](https://beatapi.io/blog/what-is-grok-5) · [Grok 5 API Guide (GitBook)](https://beatapi.gitbook.io/beatapi/model-guides/grok-5-api-guide) · [AI Agent Gateway Brief EP21 (Spotify)](https://open.spotify.com/episode/13FafycBlMx1m7KxbHbpto)
