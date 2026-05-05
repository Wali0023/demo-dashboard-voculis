import { voculisConfig } from "../config/voculisConfig";
import { createFixturePartnerApiClient } from "./fixturePartnerApiClient";
import { createLivePartnerApiClient } from "./livePartnerApiClient";
import type { PartnerApiClient } from "./types";

export type {
  Agent,
  AgentInput,
  ApiError,
  ApiResult,
  BillingSummary,
  Company,
  CompanyInput,
  CompanyPatch,
  Integration,
  PartnerApiClient,
  ReceptionistTemplate,
  RequirementInput,
  RequirementSummary,
} from "./types";

export function createPartnerApiClient(): PartnerApiClient {
  if (voculisConfig.mode === "live") {
    return createLivePartnerApiClient(voculisConfig);
  }

  return createFixturePartnerApiClient();
}

export const partnerApiClient = createPartnerApiClient();
