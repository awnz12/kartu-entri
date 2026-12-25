// Kartu Entri — Opportunity Vetting Desk.
// Deterministic scoring engine + page state. No backend, no scraping, no wallet.
// The same module is used by the page UI, the agent site-actions, and the bridge.

export const REWARD_TYPES = ["cash", "points", "test", "draw"];
export const ELIGIBILITY = ["open", "excluded", "regional_other", "unclear"];
export const JUDGING = ["measurable", "subjective", "views"];

// Illustrative seed dataset. These are sample cards modelled on real listing
// patterns (regional-only bounties, test-token rewards, micro pools), labelled
// as samples on the page. They are not live listings.
export const SEED = [
  {
    id: "sample-regional-writing",
    title: "Sample: Regional writing bounty (one country only)",
    poolUsd: 800, paidPlaces: 10, entrants: 23, feeUsd: 0,
    deadlineDays: 2, rewardType: "cash", eligibility: "regional_other",
    requiresDeposit: false, requiresKyc: false, requiresSocialPost: false,
    effortHours: 4, judging: "subjective",
  },
  {
    id: "sample-agentic-hackathon",
    title: "Sample: Global agentic-web hackathon",
    poolUsd: 10000, paidPlaces: 3, entrants: 3480, feeUsd: 0,
    deadlineDays: 20, rewardType: "cash", eligibility: "open",
    requiresDeposit: false, requiresKyc: false, requiresSocialPost: false,
    effortHours: 40, judging: "subjective",
  },
  {
    id: "sample-creator-challenge",
    title: "Sample: Creator challenge, 30 paid places",
    poolUsd: 1000, paidPlaces: 30, entrants: 331, feeUsd: 0,
    deadlineDays: 13, rewardType: "cash", eligibility: "open",
    requiresDeposit: false, requiresKyc: false, requiresSocialPost: true,
    effortHours: 10, judging: "views",
  },
  {
    id: "sample-micro-bounty",
    title: "Sample: Micro one-liner bounty",
    poolUsd: 2, paidPlaces: 5, entrants: 3000, feeUsd: 0.4,
    deadlineDays: 1, rewardType: "cash", eligibility: "open",
    requiresDeposit: false, requiresKyc: false, requiresSocialPost: false,
    effortHours: 1, judging: "subjective",
  },
  {
    id: "sample-testnet-points",
    title: "Sample: Testnet points program",
    poolUsd: 0, paidPlaces: 0, entrants: 42000, feeUsd: 0,
    deadlineDays: 30, rewardType: "points", eligibility: "unclear",
    requiresDeposit: false, requiresKyc: false, requiresSocialPost: true,
    effortHours: 5, judging: "measurable",
  },
  {
    id: "sample-deposit-agent",
    title: "Sample: Trading-agent bounty (fund your wallet)",
    poolUsd: 500, paidPlaces: 10, entrants: 200, feeUsd: 0,
    deadlineDays: 3, rewardType: "cash", eligibility: "unclear",
    requiresDeposit: true, requiresKyc: false, requiresSocialPost: false,
    effortHours: 8, judging: "measurable",
  },
  {
    id: "sample-measurable-race",
    title: "Sample: Measurable code-speed race",
    poolUsd: 2000, paidPlaces: 10, entrants: 120, feeUsd: 0,
    deadlineDays: 38, rewardType: "cash", eligibility: "open",
    requiresDeposit: false, requiresKyc: false, requiresSocialPost: false,
    effortHours: 12, judging: "measurable",
  },
];

/**
 * Deterministic opportunity scoring. Same input always gives the same card.
 * Hard gates first (eligibility, deposit), then weighted components.
 */
export class Scoring {
  static score(opp) {
    const reasons = [];
    let cap = 100;
    let hardSkip = false;

    if (opp.eligibility === "excluded" || opp.eligibility === "regional_other") {
      hardSkip = true; cap = Math.min(cap, 10);
      reasons.push("Eligibility gate: your country is not eligible (regional/excluded). Do not start work.");
    } else if (opp.eligibility === "unclear") {
      cap = Math.min(cap, 49);
      reasons.push("Eligibility unclear: verify country eligibility verbatim from the official rules before any work.");
    } else {
      reasons.push("Eligibility: open to your country per the listing.");
    }

    if (opp.requiresDeposit) {
      hardSkip = true; cap = Math.min(cap, 15);
      reasons.push("Deposit gate: entering requires funding/deposit. Skip unless you explicitly accept that risk.");
    }

    // Reward reality (20)
    let reward = 0;
    if (opp.rewardType === "cash" && opp.poolUsd > 0 && opp.poolUsd < 50) {
      reward = 6; reasons.push(`Reward is cash but the pool is micro ($${opp.poolUsd} total).`);
    }
    else if (opp.rewardType === "cash") { reward = 20; reasons.push("Reward is real cash/stablecoin."); }
    else if (opp.rewardType === "draw") { reward = 8; reasons.push("Reward is a draw, not guaranteed pay."); }
    else if (opp.rewardType === "points") { reward = 4; cap = Math.min(cap, 39); reasons.push("Reward is points with no announced cash value. Assume $0."); }
    else { reward = 2; cap = Math.min(cap, 39); reasons.push("Reward is test tokens with no cash value."); }

    // Odds (35): paid places vs entrants
    let odds = 0;
    if (opp.paidPlaces > 0 && opp.entrants > 0) {
      const ratio = opp.paidPlaces / opp.entrants;
      odds = Math.round(35 * Math.min(1, Math.sqrt(ratio) * 1.8));
      reasons.push(`Odds: ${opp.paidPlaces} paid places vs ~${opp.entrants} entrants.`);
    } else if (opp.paidPlaces > 0) {
      odds = 18; reasons.push("Entrant count unknown; odds estimated cautiously.");
    } else {
      reasons.push("No paid places stated.");
    }

    // Pool vs effort (15)
    let value = 0;
    if (opp.poolUsd > 0 && opp.paidPlaces > 0) {
      const perPlace = opp.poolUsd / opp.paidPlaces;
      const perHour = perPlace / Math.max(1, opp.effortHours || 1);
      value = Math.round(15 * Math.min(1, Math.log10(perHour + 1) / 1.6));
      reasons.push(`Value: ~$${Math.round(perPlace)} per paid place for ~${opp.effortHours || "?"}h effort.`);
    }

    // Fee (10)
    let fee = 10;
    if (opp.feeUsd > 0) {
      fee = opp.feeUsd >= 1 ? 2 : 5;
      reasons.push(`Entry fee $${opp.feeUsd} is a real cost against a small pool.`);
    } else {
      reasons.push("Free to enter.");
    }

    // Deadline (10)
    let deadline = 5;
    if (opp.deadlineDays >= 7) deadline = 10;
    else if (opp.deadlineDays >= 3) deadline = 7;
    else if (opp.deadlineDays >= 1) deadline = 3;
    else { deadline = 0; reasons.push("Deadline is today or passed."); }
    if (opp.deadlineDays >= 1) reasons.push(`Deadline in ~${opp.deadlineDays} day(s).`);

    // Judging (10)
    let judging = 5;
    if (opp.judging === "measurable") { judging = 10; reasons.push("Measurable scoring: skill can win."); }
    else if (opp.judging === "views") { judging = 3; reasons.push("Views-based scoring favours big accounts."); }
    else { judging = 5; reasons.push("Subjective judging: outcome is hard to control."); }

    if (opp.requiresKyc) reasons.push("KYC required to get paid.");
    if (opp.requiresSocialPost) reasons.push("Requires a public social post from your own account.");

    const raw = reward + odds + value + fee + deadline + judging;
    const total = Math.min(raw, cap);
    const label = hardSkip || total < 40 ? "SKIP" : total >= 65 ? "GO" : "WAIT";
    return {
      label, // GO / WAIT / SKIP  (GAS / TUNGGU / SKIP in Indonesian UI)
      score: total,
      components: { reward, odds, value, fee, deadline, judging },
      reasons,
    };
  }

  static entryCardText(opp, result) {
    const lines = [
      `KARTU ENTRI — ${opp.title}`,
      `Decision: ${result.label} (score ${result.score}/100)`,
      `Pool: $${opp.poolUsd} | Paid places: ${opp.paidPlaces} | Entrants: ~${opp.entrants}`,
      `Fee: $${opp.feeUsd} | Deadline: ~${opp.deadlineDays} day(s) | Reward: ${opp.rewardType}`,
      `Eligibility: ${opp.eligibility} | Judging: ${opp.judging}`,
      "Why:",
      ...result.reasons.map((r) => `- ${r}`),
    ];
    return lines.join("\n");
  }
}

function cleanOpportunity(input) {
  const num = (v, d = 0) => {
    const n = Number(v);
    return Number.isFinite(n) && n >= 0 ? n : d;
  };
  const title = String(input?.title || "").trim().slice(0, 120);
  if (!title) return { ok: false, reason: "Title is required.", field: "title" };
  return {
    ok: true,
    opp: {
      id: input.id || `user-${Date.now()}`,
      title,
      poolUsd: num(input.poolUsd),
      paidPlaces: Math.round(num(input.paidPlaces)),
      entrants: Math.round(num(input.entrants)),
      feeUsd: num(input.feeUsd),
      deadlineDays: Math.round(num(input.deadlineDays)),
      rewardType: REWARD_TYPES.includes(input.rewardType) ? input.rewardType : "cash",
      eligibility: ELIGIBILITY.includes(input.eligibility) ? input.eligibility : "unclear",
      requiresDeposit: Boolean(input.requiresDeposit),
      requiresKyc: Boolean(input.requiresKyc),
      requiresSocialPost: Boolean(input.requiresSocialPost),
      effortHours: Math.max(1, num(input.effortHours, 4)),
      judging: JUDGING.includes(input.judging) ? input.judging : "subjective",
    },
  };
}

export class App {
  static page = {
    opportunities: [...SEED],
    shortlist: new Set(),
    version: 1,
    lang: "en",

    getState() {
      return {
        version: this.version,
        lang: this.lang,
        opportunities: this.opportunities.map((o) => ({
          ...o,
          shortlisted: this.shortlist.has(o.id),
          result: Scoring.score(o),
        })),
      };
    },
    catalogIds() {
      return this.opportunities.map((o) => o.id);
    },
    scoreOpportunity(input) {
      // Accepts either {id} for a listed opportunity or full fields to score ad hoc.
      if (input?.id && !input.title) {
        const found = this.opportunities.find((o) => o.id === input.id);
        if (!found) return { ok: false, reason: `No opportunity with id ${input.id}.`, field: "id" };
        const result = Scoring.score(found);
        return { ok: true, opportunity: found, result, card: Scoring.entryCardText(found, result) };
      }
      const cleaned = cleanOpportunity(input || {});
      if (!cleaned.ok) return cleaned;
      const result = Scoring.score(cleaned.opp);
      return { ok: true, opportunity: cleaned.opp, result, card: Scoring.entryCardText(cleaned.opp, result) };
    },
    addOpportunity(input) {
      const cleaned = cleanOpportunity(input || {});
      if (!cleaned.ok) return cleaned;
      this.opportunities = [cleaned.opp, ...this.opportunities];
      this.version += 1;
      this.persist();
      const result = Scoring.score(cleaned.opp);
      return { ok: true, opportunity: cleaned.opp, result, card: Scoring.entryCardText(cleaned.opp, result), version: this.version };
    },
    shortlistOpportunity(id, shortlisted = true) {
      const found = this.opportunities.find((o) => o.id === id);
      if (!found) return { ok: false, reason: `No opportunity with id ${id}.`, field: "id" };
      if (shortlisted) this.shortlist.add(id); else this.shortlist.delete(id);
      this.version += 1;
      this.persist();
      return { ok: true, id, shortlisted: this.shortlist.has(id), version: this.version };
    },
    exportEntryCard(id) {
      const scored = this.scoreOpportunity({ id });
      if (!scored.ok) return scored;
      return { ok: true, id, card: scored.card };
    },
    persist() {
      try {
        if (typeof localStorage !== "undefined") {
          localStorage.setItem("kartu-entri-user", JSON.stringify({
            user: this.opportunities.filter((o) => !SEED.some((s) => s.id === o.id)),
            shortlist: [...this.shortlist],
          }));
        }
      } catch { /* storage unavailable: page still works in-memory */ }
    },
    restore() {
      try {
        if (typeof localStorage === "undefined") return;
        const raw = localStorage.getItem("kartu-entri-user");
        if (!raw) return;
        const data = JSON.parse(raw);
        if (Array.isArray(data.user)) this.opportunities = [...data.user, ...SEED];
        if (Array.isArray(data.shortlist)) this.shortlist = new Set(data.shortlist);
      } catch { /* ignore corrupt storage */ }
    },
  };
}
