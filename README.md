# Kartu Entri — Opportunity Vetting Desk

An open agentic website for the Open Agentic Web Challenge. Small creators and
freelancers check a bounty, contest or hackathon before working on it:
country eligibility first, then reward reality (real money vs points/test
tokens), odds vs effort, and deadline — producing a deterministic
GO / WAIT / SKIP entry card (GAS / TUNGGU / SKIP in Indonesian).

## Run locally

```shell
node <agentify-website-skill>/scripts/serve_site.mjs . --port 8791
# open http://localhost:8791/
```

Any static HTTPS host with CORS `*` on the public JSON files works
(GitHub Pages qualifies). No backend; the agent network runs in the
visitor's browser with the visitor's own LLM key (BYOK, Otari default).

## Layout

- `index.html`, `styles.css`, `script.js` — page UI (English + Bahasa
  Indonesia toggle), sample cards, add/check form, deterministic scoring
  engine (`Scoring` in `script.js`, unit-tested in `tests/`).
- `kartu_entri.hocon` — agent network source: `vetting_desk` front agent +
  `eligibility_checker`, `reward_reality`, `odds_planner` specialists.
- `kartu_entri.network.json`, `agent-manifest.json`, `links.json`,
  `agent-mcp.json`, `.well-known/` — published bundle (generated files are
  rebuilt, never hand-edited).
- `site-actions.js` — `website_*` actions: get/score/add/shortlist/export.
- `bridge/bridge-actions.js` — shared public reads for other agent sites
  (`get_opportunities`, `score_opportunity`, open to every origin; sample
  data only, no writes shared).
- `runtime/` — official agentify-website browser runtime (Apache-2.0),
  copied unchanged.

## Rebuild + test

```shell
node <agentify-website-skill>/scripts/build_network.mjs kartu_entri.hocon --manifest agent-manifest.json
node --test "tests/*.test.mjs"
node <agentic-web-repo>/conformance/check_site.mjs http://localhost:8791/ --local-site --scripted-only
```

Sample cards are illustrative examples modelled on real listing patterns,
not live listings. Kartu Entri never promises income; points and test
tokens score as $0 until a project proves otherwise.
