// Shared reads for other agent websites. Both reads return only public page
// data (the illustrative sample cards and deterministic scoring of fields the
// caller supplies), so they are open to every site. No writes are shared.
import { App } from "../script.js";

const OPP_PROPERTIES = {
  title: { type: "string", minLength: 1, maxLength: 120, description: "Opportunity title." },
  poolUsd: { type: "number", minimum: 0 },
  paidPlaces: { type: "integer", minimum: 0 },
  entrants: { type: "integer", minimum: 0 },
  feeUsd: { type: "number", minimum: 0 },
  deadlineDays: { type: "integer", minimum: 0 },
  rewardType: { type: "string", enum: ["cash", "points", "test", "draw"] },
  eligibility: { type: "string", enum: ["open", "excluded", "regional_other", "unclear"] },
  requiresDeposit: { type: "boolean" },
  requiresKyc: { type: "boolean" },
  requiresSocialPost: { type: "boolean" },
  effortHours: { type: "number", minimum: 1 },
  judging: { type: "string", enum: ["measurable", "subjective", "views"] },
};

class BridgeActions {
  static EVERY_SITE = ["*"];

  static registerActions(actions) {
    actions.register({
      name: "get_opportunities",
      description: "Read Kartu Entri's public sample opportunities with deterministic GO/WAIT/SKIP scores. Sample cards are illustrative, not live listings.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => ({ opportunities: App.page.getState().opportunities }),
    });
    actions.register({
      name: "score_opportunity",
      description: "Score an opportunity deterministically (GO/WAIT/SKIP) from structured fields: eligibility, reward type, pool, paid places, entrants, fee, deadline, effort, judging. Returns score, reasons and a copyable entry card.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: { id: { type: "string" }, ...OPP_PROPERTIES },
      },
      execute: (args) => App.page.scoreOpportunity(args),
    });
  }
}

export const registerActions = BridgeActions.registerActions;
