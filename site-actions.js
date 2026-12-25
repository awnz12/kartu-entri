// Registers Kartu Entri's operations with the agent runtime.
// Only names in agent-manifest.json actions.agentTools become website_* tools.
import { App } from "./script.js";

const OPP_PROPERTIES = {
  title: { type: "string", minLength: 1, maxLength: 120, description: "Opportunity title." },
  poolUsd: { type: "number", minimum: 0, description: "Total prize pool in USD (0 if none stated)." },
  paidPlaces: { type: "integer", minimum: 0, description: "Number of paid places/winners." },
  entrants: { type: "integer", minimum: 0, description: "Entrants so far (0 if unknown)." },
  feeUsd: { type: "number", minimum: 0, description: "Entry fee in USD." },
  deadlineDays: { type: "integer", minimum: 0, description: "Days until the deadline." },
  rewardType: { type: "string", enum: ["cash", "points", "test", "draw"], description: "cash = real money/stablecoin; points/test = no announced cash value; draw = lottery." },
  eligibility: { type: "string", enum: ["open", "excluded", "regional_other", "unclear"], description: "Visitor's country eligibility from the official rules. unclear if not stated." },
  requiresDeposit: { type: "boolean", description: "True if entering requires a deposit or funding a wallet." },
  requiresKyc: { type: "boolean", description: "True if KYC is required to get paid." },
  requiresSocialPost: { type: "boolean", description: "True if a public social post from the visitor's account is required." },
  effortHours: { type: "number", minimum: 1, description: "Estimated effort in hours." },
  judging: { type: "string", enum: ["measurable", "subjective", "views"], description: "How winners are decided." },
};

class SiteActions {
  static registerActions(actions) {
    actions.register(SiteActions.getOpportunitiesAction());
    actions.register(SiteActions.scoreOpportunityAction());
    actions.register(SiteActions.addOpportunityAction());
    actions.register(SiteActions.shortlistAction());
    actions.register(SiteActions.exportCardAction());
  }

  static getOpportunitiesAction() {
    return {
      name: "get_opportunities",
      description: "Read the opportunities currently listed on this page with their deterministic GO/WAIT/SKIP scores and shortlist state. Call before answering about listed opportunities; the visitor can also use the page, so read again each turn you need it.",
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => App.page.getState(),
    };
  }

  static scoreOpportunityAction() {
    return {
      name: "score_opportunity",
      description: "Score one opportunity deterministically. Pass id for a listed opportunity, or full fields for a new one the visitor describes. Returns label GO/WAIT/SKIP, score, component breakdown, reasons and a copyable entry card. This is the only source of scores; never estimate a score yourself.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: { id: { type: "string", description: "Id from website_get_opportunities." }, ...OPP_PROPERTIES },
      },
      execute: (args) => App.page.scoreOpportunity(args),
    };
  }

  static addOpportunityAction() {
    return {
      name: "add_opportunity",
      description: "Add an opportunity the visitor describes to the page list (saved in their browser) and return its entry card. Only when the visitor asks to add/check their own opportunity with enough fields; ask for missing eligibility and reward type first.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["title", "rewardType", "eligibility"],
        properties: OPP_PROPERTIES,
      },
      execute: (args) => App.page.addOpportunity(args),
    };
  }

  static shortlistAction() {
    return {
      name: "shortlist_opportunity",
      description: "Mark or unmark a listed opportunity as shortlisted on the page. Reversible by the visitor.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["id"],
        properties: {
          id: { type: "string", description: "Id from website_get_opportunities." },
          shortlisted: { type: "boolean", description: "True to shortlist, false to remove. Default true." },
        },
      },
      execute: (args) => App.page.shortlistOpportunity(args.id, args.shortlisted !== false),
    };
  }

  static exportCardAction() {
    return {
      name: "export_entry_card",
      description: "Return the copyable text entry card (Kartu Entri) for a listed opportunity id.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["id"],
        properties: { id: { type: "string", description: "Id from website_get_opportunities." } },
      },
      execute: (args) => App.page.exportEntryCard(args.id),
    };
  }
}

export const registerActions = SiteActions.registerActions;
