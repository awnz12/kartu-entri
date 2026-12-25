import test from "node:test";
import assert from "node:assert/strict";
import { App, Scoring, SEED } from "../script.js";

const byId = (id) => SEED.find((o) => o.id === id);

test("regional-only bounty is a hard SKIP", () => {
  const r = Scoring.score(byId("sample-regional-writing"));
  assert.equal(r.label, "SKIP");
  assert.ok(r.score <= 10);
});

test("deposit requirement is a hard SKIP", () => {
  const r = Scoring.score(byId("sample-deposit-agent"));
  assert.equal(r.label, "SKIP");
  assert.ok(r.score <= 15);
});

test("points reward can never be GO", () => {
  const r = Scoring.score(byId("sample-testnet-points"));
  assert.notEqual(r.label, "GO");
  assert.ok(r.score <= 39);
});

test("measurable race with open eligibility scores GO or WAIT, never SKIP", () => {
  const r = Scoring.score(byId("sample-measurable-race"));
  assert.ok(["GO", "WAIT"].includes(r.label), r.label);
});

test("micro bounty with fee and thousands of entrants is SKIP", () => {
  assert.equal(Scoring.score(byId("sample-micro-bounty")).label, "SKIP");
});

test("scoring is deterministic", () => {
  const a = Scoring.score(byId("sample-creator-challenge"));
  const b = Scoring.score(byId("sample-creator-challenge"));
  assert.deepEqual(a, b);
});

test("page actions: add, score, shortlist, export", () => {
  const added = App.page.addOpportunity({
    title: "Test bounty", poolUsd: 1000, paidPlaces: 30, entrants: 331,
    feeUsd: 0, deadlineDays: 13, rewardType: "cash", eligibility: "open",
    effortHours: 10, judging: "views",
  });
  assert.equal(added.ok, true);
  assert.ok(added.card.includes("KARTU ENTRI"));
  const scored = App.page.scoreOpportunity({ id: added.opportunity.id });
  assert.equal(scored.ok, true);
  assert.equal(App.page.shortlistOpportunity(added.opportunity.id).ok, true);
  assert.equal(App.page.exportEntryCard(added.opportunity.id).ok, true);
  assert.equal(App.page.scoreOpportunity({ id: "nope" }).ok, false);
  assert.equal(App.page.addOpportunity({ title: "" }).ok, false);
});
