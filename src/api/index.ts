import { voculisConfig } from "../config/voculisConfig";
import { createFixturePartnerApiClient } from "./fixturePartnerApiClient";
import { createLivePartnerApiClient } from "./livePartnerApiClient";
import type { PartnerApiClient } from "./types";

export type {
  Agent,
  AgentInput,
  AgentToolConfiguration,
  ApiError,
  ApiResult,
  BillingSummary,
  Company,
  CompanyInput,
  CompanyPatch,
  EmailToolTestInput,
  EmailContact,
  Integration,
  Language,
  PartnerApiClient,
  ReceptionistTemplate,
  RequirementInput,
  RequirementSummary,
  ToolTestResult,
  TransferContact,
  TransferToolTestInput,
  Voice,
} from "./types";

export function createPartnerApiClient(): PartnerApiClient {
  if (voculisConfig.mode === "live") {
    return createLivePartnerApiClient(voculisConfig);
  }

  return createFixturePartnerApiClient();
}

export const partnerApiClient = createPartnerApiClient();
