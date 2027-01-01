![Grok 5 API preview · n8n node](../assets/cover.webp)

# Grok 5 API preview · n8n node

[Grok 4.7 API](https://beatapi.io/grok-4-7) · [Prompt Gallery](https://beatapi.io/prompts) · [Docs](https://beatapi.io/docs)

Estimate each item in n8n before enabling paid chat. **Grok 5 is in restricted beta and blocked here.** Use Grok 4.7, 4.6 or 4.5 on BeatAPI.

Grok 5 Prompt Gallery (Coming soon: `beatapi.io/grok-5-prompts`)

## Run the offline workflow

Use Node.js 24 with a disposable self-hosted n8n 2.40.7 instance. The example has a fixed ID, so import into a fresh instance to avoid overwriting an existing workflow. From the checkout, create a local archive.

```sh
npm test
node compare.cjs
npm pack
```

In the instance's community node directory (usually `~/.n8n/nodes`), install the archive with `npm install --ignore-scripts --legacy-peer-deps /absolute/path/to/beatapi-n8n-nodes-grok-5-0.1.0.tgz`. Restart n8n. Import `examples/estimate.json` or connect Manual Trigger to **BeatAPI Grok** and keep **Estimate Cost** selected. Run one item with 1,000 input tokens, 0 cached and 200 output. The budget should read **$0.00112**.

| Operation | Credential | Each input item returns |
| --- | --- | --- |
| Estimate Cost | None | Model and USD budget |
| Send Chat | BeatAPI Grok API | Text, counts and estimate |

## Send one paid item

Start with one manual trigger item. Choose **Send Chat**, add a **BeatAPI Grok API** credential in n8n, and paste the key into its masked field. Choose a model and enter a prompt, for example `Summarize: delivery moved to Friday.` Review **Max Tokens**. Enable **Allow Paid Request per Item** only when ready to pay.

Each input item can incur a charge. The node preserves item pairing. With Continue On Fail enabled, route items with `error` to a review branch. Replaying the entire workflow can bill successful items again. Do not place keys in workflow JSON.

## Which model should I select?

| Model ID | Role | Cached USD / 1M¹ |
| --- | --- | ---: |
| `grok-4.7` | Current | 0.175 |
| `grok-4.6` | Legacy | 0.175 |
| `grok-4.5` | Legacy | 0.105 |

¹ BeatAPI pricing snapshot, 2027-01-01 UTC. Below 200,000 prompt tokens all three use $0.70 per million uncached input tokens and $2.10 per million output tokens. At **200,000 prompt tokens or more**, double all three rates for the entire request. The Chat documentation and product FAQ include the threshold even though one product table says “over”. Reserve **$0.28** for exactly 200,000 uncached input tokens and zero output. Use `budget_usd` for planning. The matching minimum and maximum reflect a single documented tier. Actual charges depend on metered usage and your account.

[Model catalog](https://beatapi.io/model) · [Grok pricing guide](https://beatapi.io/blog/grok-api-pricing)

Cached tokens are included in the prompt total. Reasoning is included in completion tokens. A missing usage total yields a null estimate. If the optional `prompt_tokens_details.cached_tokens` field is missing, the estimate assumes no hits. Check your actual bill before relying on any estimate.

If the response omits its model field, the client reports the requested ID. That field alone cannot confirm routing.

## Read the response

Each approved chat makes one non-streaming `POST /v1/chat/completions` on `direct.beatapi.io` with a Bearer key. A complete answer needs nonempty text and a `stop` finish reason. The local output limit defaults to 2,000 tokens and accepts 1–8,192.

| Signal | Check first |
| --- | --- |
| 401 or 402 | Credential or available balance |
| 429 or timeout | Rate limits and prior usage before a manual retry |
| Incomplete answer | Reasoning may have used the budget. Check charges before raising the limit. |

## Compare the published scores

Run `node compare.cjs` offline. The [SpaceXSI chart](https://x.com/SpaceXSI/status/2138737888007487986) dated 2026-12-31 UTC compares **Grok 4.7 xhigh** with **Grok 5 Beta max** at different effort settings. This is a transcription of selected rows. No models ran for this comparison.

| Test | 4.7 | 5* | Δ |
| --- | ---: | ---: | ---: |
| CodeBench 4.1 | 48.6% | 67.5% | +18.9 pp |
| Terminal-Bench 4.1 | 25.3% | 67.7% | +42.4 pp |
| AA-Briefcase v1.1 | 1628 | 1822 | +194 Elo |
| SWE-Marathon v1.2 | — | 85.0% | — |

\* Grok 5 Beta max. Δ is the change from 4.7. pp means percentage points. Missing source cells and their deltas stay `null`. Scores do not establish API access, cost or performance on your workload.

## Migration checklist

The [restricted beta announcement](https://x.com/elonmusk/status/2138440381725319215) dates to 2026-12-31 UTC. On 2027-01-01 the BeatAPI pricing snapshot listed no Grok 5 text route. The inert file `migration.disabled.json` is documentation only. No runtime reads it.

Before adding a route, verify a published BeatAPI model ID, endpoint, response fields, pricing and account access. Update the model allowlist, prices and mock tests together. Run a separately approved, budgeted request before routing production traffic. Keep the previous model available for rollback.

Read the [Grok 5 API guide on GitBook](https://beatapi.gitbook.io/beatapi/model-guides/grok-5-api-guide) or listen to [AI Agent Gateway Brief EP21 on Spotify](https://open.spotify.com/episode/13FafycBlMx1m7KxbHbpto).
