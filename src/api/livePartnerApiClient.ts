import type {
  AgentInput,
  AgentToolConfiguration,
  Agent,
  ApiError,
  ApiResult,
  BillingSummary,
  Company,
  CompanyInput,
  Integration,
  Language,
  PartnerApiClient,
  ReceptionistTemplate,
  RequirementInput,
  RequirementSummary,
  ToolTestResult,
  EmailContact,
  TransferContact,
  Voice,
} from "./types";

type LiveClientConfig = {
  apiBaseUrl: string | null;
  apiKey: string | null;
};

const REQUEST_TIMEOUT_MS = 45_000;
const ORG_CACHE_KEY = "voculis_company_org_numbers";

export function createLivePartnerApiClient(
  config: LiveClientConfig,
): PartnerApiClient {
  const request = createRequester(config);

  return {
    mode: "live",
    getTemplates: async () => {
      const result = await request<unknown>("/templates");
      const mapped = mapArrayResult<Record<string, unknown>>(result, "templates");

      if (mapped.error) {
        return mapped;
      }

      return {
        data: mapped.data.map((item) => normalizeTemplate(item)),
        error: null,
      };
    },
    getTemplate: (templateId) =>
      request<unknown>(`/templates/${encodeURIComponent(templateId)}`).then((result) => {
        if (result.error) {
          return result;
        }

        return {
          data: normalizeTemplate(unwrapObject(result.data, "template")),
          error: null,
        };
      }),
    getVoices: async () => {
      const result = await request<unknown>("/voices");
      const mapped = mapArrayResult<Record<string, unknown>>(result, "voices");

      if (mapped.error) {
        return mapped;
      }

      return {
        data: mapped.data.map((item) => normalizeVoice(item)).filter((voice): voice is Voice => Boolean(voice)),
        error: null,
      };
    },
    getLanguages: async () => {
      const result = await request<unknown>("/languages");
      const mapped = mapArrayResult<Record<string, unknown>>(result, "languages");

      if (mapped.error) {
        return mapped;
      }

      return {
        data: mapped.data.map((item) => normalizeLanguage(item)).filter((language): language is Language => Boolean(language)),
        error: null,
      };
    },
    createRequirements: async (input) => {
      const result = await request<unknown>("/requirements", {
        method: "POST",
        body: input,
      });

      if (result.error) {
        return result;
      }

      return { data: normalizeRequirementSummary(result.data, input), error: null };
    },
    getCompanies: async () => {
      const result = await request<unknown>("/companies");
      const mapped = mapArrayResult<Record<string, unknown>>(result, "companies");

      if (mapped.error) {
        return mapped;
      }

      return { data: mapped.data.map((item) => normalizeCompany(item)), error: null };
    },
    createCompany: (input) =>
      request<unknown>("/companies", {
        method: "POST",
        body: toPartnerCompanyPayload(input),
      }).then((result) => {
        if (result.error) {
          return result;
        }

        const payload = unwrapObject(result.data, "company");
        const normalized = normalizeCompany(payload, input);
        writeOrganizationOverride(normalized.id, input.organizationNumber);
        return { data: normalized, error: null };
      }),
    getCompany: (companyId) =>
      request<unknown>(`/companies/${encodeURIComponent(companyId)}`).then((result) => {
        if (result.error) {
          return result;
        }

        return { data: normalizeCompany(unwrapObject(result.data, "company")), error: null };
      }),
    updateCompany: (companyId, patch) =>
      request<unknown>(`/companies/${encodeURIComponent(companyId)}`, {
        method: "PATCH",
        body: toPartnerCompanyPayload(patch),
      }).then((result) => {
        if (result.error) {
          return result;
        }

        if (typeof patch.organizationNumber === "string") {
          writeOrganizationOverride(companyId, patch.organizationNumber);
        }

        return {
          data: normalizeCompany(unwrapObject(result.data, "company"), {
            id: companyId,
            organizationNumber: patch.organizationNumber,
            phoneNumber: patch.phoneNumber,
          }),
          error: null,
        };
      }),
    getAgents: async (companyId) => {
      const result = await request<unknown>(`/agents?companyId=${encodeURIComponent(companyId)}`);
      const mapped = mapArrayResult<Record<string, unknown>>(result, "agents");

      if (mapped.error) {
        return mapped;
      }

      return {
        data: mapped.data.map((item) => normalizeAgent(item)),
        error: null,
      };
    },
    createAgent: (input) =>
      request<unknown>("/agents", {
        method: "POST",
        body: toPartnerAgentPayload(input),
      }).then((result) => {
        if (result.error) {
          return result;
        }

        const payload = unwrapObject(result.data, "agent");

        return {
          data: normalizeAgent(payload, input),
          error: null,
        };
      }),
    testTransferCall: (input) =>
      request<unknown>("/tools/transfer-call/test", {
        method: "POST",
        body: toPartnerTransferToolTestPayload(input),
      }).then((result) => {
        if (result.error) {
          return result;
        }

        return {
          data: normalizeToolTestResult(
            result.data,
            "Transfer-call API test completed.",
            input.dryRun,
          ),
          error: null,
        };
      }),
    testSendEmail: (input) =>
      request<unknown>("/tools/send-email/test", {
        method: "POST",
        body: toPartnerEmailToolTestPayload(input),
      }).then((result) => {
        if (result.error) {
          return result;
        }

        return {
          data: normalizeToolTestResult(
            result.data,
            "Send-email API test completed.",
            input.dryRun,
          ),
          error: null,
        };
      }),
    getBilling: async () => {
      const result = await request<unknown>("/billing");

      if (result.error) {
        return result;
      }

      return { data: normalizeBillingSummary(result.data), error: null };
    },
    getIntegrations: async () => {
      const result = await request<unknown>("/integrations");
      return mapArrayResult<Integration>(result, "integrations");
    },
  };
}

function mapArrayResult<T>(
  result: ApiResult<unknown>,
  key: string,
): ApiResult<T[]> {
  if (result.error) {
    return result;
  }

  const data = result.data;

  if (Array.isArray(data)) {
    return { data: data as T[], error: null };
  }

  if (isRecord(data) && Array.isArray(data[key])) {
    return { data: data[key] as T[], error: null };
  }

  if (isRecord(data) && Array.isArray(data.data)) {
    return { data: data.data as T[], error: null };
  }

  return {
    data: null,
    error: {
      code: "parse_error",
      message: `Partner API response for '${key}' did not match expected format.`,
      details: data,
    },
  };
}

function normalizeBillingSummary(payload: unknown): BillingSummary {
  if (isRecord(payload) && typeof payload.plan === "string") {
    return payload as BillingSummary;
  }

  const totals = isRecord(payload) && isRecord(payload.totals) ? payload.totals : null;
  const minutesUsed =
    totals && typeof totals.minutesUsed === "number" ? totals.minutesUsed : 0;
  const monthlySpend =
    totals && typeof totals.totalCharge === "number" ? totals.totalCharge : 0;

  return {
    plan: "Partner API",
    currency: "SEK",
    monthlySpend,
    includedMinutes: 0,
    usedMinutes: minutesUsed,
    renewalDate: "",
  };
}

function normalizeTemplate(payload: Record<string, unknown>): ReceptionistTemplate {
  const requirementsRaw = Array.isArray(payload.requirements) ? payload.requirements : [];
  const requirementItems = requirementsRaw
    .filter(isRecord)
    .map((item) => ({
      key: asString(item.key) || asString(item.label) || "unknown",
      description: asString(item.description) || "",
      required: Boolean(item.required),
      source: "partner" as const,
    }));

  const groupedRequirements = [
    {
      id: "requirements",
      title: "Requirements",
      items: requirementItems,
    },
  ];

  const defaults = isRecord(payload.defaults) ? payload.defaults : null;
  const defaultVoice = defaults && isRecord(defaults.voice) ? defaults.voice : null;
  const voiceId =
    (defaultVoice && asString(defaultVoice.voiceId)) ||
    (defaultVoice && asString(defaultVoice.id)) ||
    (defaults && asString(defaults.voiceId)) ||
    (defaults && asString(defaults.defaultVoiceId)) ||
    null;
  const voiceName = defaults && isRecord(defaults.voice) ? asString(defaults.voice.name) : null;
  const voiceProvider = defaults && isRecord(defaults.voice) ? asString(defaults.voice.provider) : null;
  const voiceLocale = defaults && isRecord(defaults.voice) ? asString(defaults.voice.locale) : null;

  return {
    id: asString(payload.id) || "template",
    name: asString(payload.name) || "Untitled template",
    source: asString(payload.source) === "global" ? "global" : "partner",
    status: "active",
    locale: "sv-SE",
    description: asString(payload.description) || "",
    channels: ["phone"],
    recommendedFor: [asString(payload.category) || "General"],
    requirements: groupedRequirements,
    voice: {
      id: voiceId || undefined,
      name: voiceName || "Default voice",
      provider: voiceProvider || "Tele2",
      locale: voiceLocale || "sv-SE",
    },
    integrations: [],
    updatedAt: new Date().toISOString(),
  };
}

function normalizeVoice(payload: Record<string, unknown>): Voice | null {
  const id =
    asString(payload.id) ||
    asString(payload.voiceId) ||
    asString(payload.elevenLabsVoiceId) ||
    asString(payload.externalId);

  if (!id) {
    return null;
  }

  const name =
    asString(payload.name) ||
    asString(payload.voiceName) ||
    asString(payload.displayName) ||
    asString(payload.label) ||
    id;

  return {
    id,
    name,
    displayName: asString(payload.displayName) || name,
    provider: asString(payload.provider) || asString(payload.vendor) || "ElevenLabs",
    locale:
      asString(payload.locale) ||
      asString(payload.languageCode) ||
      asString(payload.mainLanguageId) ||
      "sv-SE",
  };
}

function normalizeLanguage(payload: Record<string, unknown>): Language | null {
  const id =
    asString(payload.id) ||
    asString(payload.languageId) ||
    asString(payload.code) ||
    asString(payload.locale);

  if (!id) {
    return null;
  }

  const name =
    asString(payload.name) ||
    asString(payload.displayName) ||
    asString(payload.label) ||
    id;

  return {
    id,
    name,
    nativeName: asString(payload.nativeName) || asString(payload.localName) || name,
  };
}

function normalizeRequirementSummary(
  payload: unknown,
  input: RequirementInput,
): RequirementSummary {
  const record = unwrapObject(payload);
  const sufficiency = isRecord(record.sufficiency) ? record.sufficiency : null;
  const missing = sufficiency && Array.isArray(sufficiency.missing) ? sufficiency.missing : [];

  const score = sufficiency && typeof sufficiency.score === "number" ? sufficiency.score : 0;
  const sufficient = sufficiency && typeof sufficiency.sufficient === "boolean" ? sufficiency.sufficient : false;
  const canCreateAgent = typeof record.canCreateAgent === "boolean" ? record.canCreateAgent : sufficient;

  return {
    id: asString(record.intakeId) || `req-${Date.now()}`,
    companyId: input.companyId,
    templateId: input.templateId,
    sufficiency: sufficient ? "sufficient" : score >= 40 ? "partial" : "insufficient",
    score,
    canCreate: canCreateAgent,
    missingFields: missing
      .filter(isRecord)
      .map((item) => asString(item.key) || asString(item.label))
      .filter((value): value is string => Boolean(value)),
    updatedAt: new Date().toISOString(),
  };
}

function normalizeCompany(payload: Record<string, unknown>, fallback?: Partial<Company>): Company {
  const createdAt = formatFirestoreTimestamp(payload.createdAt) || new Date().toISOString();
  const status = payload.isActive === false ? "paused" : "active";
  const id = asString(payload.id) || fallback?.id || "company";
  const organizationNumber =
    asString(payload.organizationNumber) ||
    asString(payload.orgNumber) ||
    fallback?.organizationNumber ||
    readOrganizationOverride(id) ||
    "";

  return {
    id,
    name: asString(payload.name) || fallback?.name || "Unnamed company",
    organizationNumber,
    city: asString(payload.city) || fallback?.city || "",
    industry: asString(payload.industry) || fallback?.industry || "",
    description: asString(payload.description) || fallback?.description || "",
    contactEmail: asString(payload.contactEmail) || fallback?.contactEmail || "",
    phoneNumber: asString(payload.phone) || asString(payload.phoneNumber) || fallback?.phoneNumber || "",
    status,
    createdAt,
  };
}

function normalizeAgent(payload: Record<string, unknown>, fallback?: Partial<Agent>): Agent {
  const createdAt = formatFirestoreTimestamp(payload.createdAt) || new Date().toISOString();
  const accessTypeRaw = asString(payload.accessType) || fallback?.access?.type || "none";
  const statusRaw =
    asString(payload.status) ||
    (typeof payload.isActive === "boolean" ? (payload.isActive ? "active" : "paused") : null) ||
    fallback?.status ||
    "draft";

  return {
    id: asString(payload.id) || fallback?.id || "agent",
    companyId: asString(payload.companyId) || fallback?.companyId || "",
    templateId: asString(payload.templateId) || fallback?.templateId || "",
    name: asString(payload.name) || asString(payload.agentName) || fallback?.name || "Unnamed agent",
    voice: asString(payload.voiceName) || fallback?.voice || "",
    access: {
      type:
        accessTypeRaw === "sip_trunk" || accessTypeRaw === "sip"
          ? "sip"
          : accessTypeRaw === "byoc"
            ? "byoc"
            : accessTypeRaw === "phone_number"
              ? "phone_number"
              : "none",
    },
    integrations: Array.isArray(payload.integrations)
      ? payload.integrations.filter((value): value is string => typeof value === "string")
      : fallback?.integrations || [],
    requirementsId: asString(payload.intakeId) || fallback?.requirementsId,
    toolConfiguration: normalizeToolConfiguration(payload, fallback?.toolConfiguration),
    elevenLabsAgentId: asString(payload.elevenLabsAgentId) || fallback?.elevenLabsAgentId,
    status:
      statusRaw === "active" || statusRaw === "paused" || statusRaw === "provisioning"
        ? statusRaw
        : "draft",
    phoneNumber: asString(payload.phone) || asString(payload.phoneNumber) || fallback?.phoneNumber || "",
    createdAt,
  };
}

function toPartnerCompanyPayload(input: Partial<CompanyInput>): Record<string, unknown> {
  const { phoneNumber, ...rest } = input;
  const payload: Record<string, unknown> = { ...rest };

  if (typeof phoneNumber === "string") {
    payload.phone = phoneNumber;
  }

  if (typeof input.organizationNumber === "string") {
    payload.orgNumber = input.organizationNumber;
  }

  if (typeof input.status === "string") {
    payload.isActive = input.status !== "paused";
  }

  return payload;
}

function toPartnerAgentPayload(input: AgentInput): Record<string, unknown> {
  const accessType =
    input.access.type === "sip" || input.access.type === "byoc"
      ? "sip_trunk"
      : input.access.type;
  const toolConfiguration = getNonEmptyToolConfiguration(input.toolConfiguration);
  const fields: Record<string, unknown> = {
    agent: {
      greetingMessage: input.fields?.agent?.greetingMessage,
      role: input.fields?.agent?.role,
      tasks: input.fields?.agent?.tasks,
      limitations: input.fields?.agent?.limitations,
      workflows: input.fields?.agent?.workflows,
      tone: input.fields?.agent?.tone,
    },
    voice: {
      voiceId: input.fields?.voice?.voiceId,
      voiceName: input.fields?.voice?.voiceName || input.voice,
      mainLanguageId: input.fields?.voice?.mainLanguageId || "sv",
      mainLanguage: input.fields?.voice?.mainLanguage || "Swedish",
      additionalLanguageIds: input.fields?.voice?.additionalLanguageIds || [],
      additionalLanguages: input.fields?.voice?.additionalLanguages || [],
    },
  };

  if (toolConfiguration) {
    fields.tools = toolConfiguration;
  }

  const payload: Record<string, unknown> = {
    templateId: input.templateId,
    companyId: input.companyId,
    intakeId: input.intakeId || input.requirementsId,
    agentName: input.name,
    fields,
    access: {
      type: accessType,
    },
    integrations: input.integrations,
  };

  if (toolConfiguration) {
    payload.toolConfiguration = toolConfiguration;
    payload.transferContacts = toolConfiguration.transferContacts;
    payload.emailContacts = toolConfiguration.emailContacts;
  }

  return payload;
}

function toPartnerTransferToolTestPayload(input: {
  companyId: string;
  templateId: string;
  agentName: string;
  contacts: TransferContact[];
  dryRun: boolean;
}): Record<string, unknown> {
  return {
    companyId: input.companyId,
    templateId: input.templateId,
    agentName: input.agentName,
    tool: "transferCall",
    dryRun: input.dryRun,
    contacts: input.contacts,
    contact: input.contacts[0] ?? null,
  };
}

function toPartnerEmailToolTestPayload(input: {
  companyId: string;
  templateId: string;
  agentName: string;
  recipients: EmailContact[];
  dryRun: boolean;
}): Record<string, unknown> {
  return {
    companyId: input.companyId,
    templateId: input.templateId,
    agentName: input.agentName,
    tool: "sendEmail",
    dryRun: input.dryRun,
    recipients: input.recipients,
    recipient: input.recipients[0] ?? null,
    subject: "Voculis tool test",
    body: "This is a dry-run test from the Tele2 demo dashboard.",
  };
}

function normalizeToolTestResult(
  payload: unknown,
  fallbackMessage: string,
  dryRun: boolean,
): ToolTestResult {
  const record = isRecord(payload) ? payload : {};
  const rawStatus = asString(record.status);
  const success =
    rawStatus === "success" ||
    rawStatus === "ok" ||
    rawStatus === "completed" ||
    record.ok === true ||
    record.success === true;

  return {
    id: asString(record.id) || asString(record.requestId) || `tool-test-${Date.now()}`,
    status: success || !rawStatus ? "success" : "failed",
    message: asString(record.message) || fallbackMessage,
    testedAt: asString(record.testedAt) || asString(record.createdAt) || new Date().toISOString(),
    dryRun: typeof record.dryRun === "boolean" ? record.dryRun : dryRun,
    details: payload,
  };
}

function getNonEmptyToolConfiguration(
  toolConfiguration: AgentToolConfiguration | undefined,
): AgentToolConfiguration | null {
  if (!toolConfiguration) {
    return null;
  }

  const transferContacts = toolConfiguration.transferContacts.filter(hasToolContactContent);
  const emailContacts = toolConfiguration.emailContacts.filter(hasToolContactContent);

  if (!transferContacts.length && !emailContacts.length) {
    return null;
  }

  return { transferContacts, emailContacts };
}

function normalizeToolConfiguration(
  payload: Record<string, unknown>,
  fallback?: AgentToolConfiguration,
): AgentToolConfiguration | undefined {
  const collectedFields = isRecord(payload.collectedFields) ? payload.collectedFields : null;
  const collectedTools = collectedFields && isRecord(collectedFields.tools) ? collectedFields.tools : null;
  const sources = [
    isRecord(payload.toolConfiguration) ? payload.toolConfiguration : null,
    collectedTools,
    payload,
  ];

  for (const source of sources) {
    if (!source) {
      continue;
    }

    const transferContacts = normalizeTransferContacts(source.transferContacts);
    const emailContacts = normalizeEmailContacts(source.emailContacts);

    if (transferContacts.length || emailContacts.length) {
      return { transferContacts, emailContacts };
    }
  }

  return fallback;
}

function normalizeTransferContacts(value: unknown): TransferContact[] {
  return Array.isArray(value)
    ? value.filter(isRecord).map((item, index) => ({
        id: asString(item.id) || `transfer-${index}`,
        name: asString(item.name) || "",
        phoneNumber: asString(item.phoneNumber) || asString(item.phone) || "",
        scenario: asString(item.scenario) || "",
      }))
    : [];
}

function normalizeEmailContacts(value: unknown): EmailContact[] {
  return Array.isArray(value)
    ? value.filter(isRecord).map((item, index) => ({
        id: asString(item.id) || `email-${index}`,
        name: asString(item.name) || "",
        email: asString(item.email) || "",
        scenario: asString(item.scenario) || "",
      }))
    : [];
}

function hasToolContactContent(contact: TransferContact | EmailContact): boolean {
  return Object.values(contact).some((value) => value.trim().length > 0);
}

function readOrganizationOverride(companyId: string): string | null {
  try {
    const raw = window.localStorage.getItem(ORG_CACHE_KEY);

    if (!raw) {
      return null;
    }

    const parsed = JSON.parse(raw) as Record<string, string>;
    const value = parsed[companyId];

    return typeof value === "string" ? value : null;
  } catch {
    return null;
  }
}

function writeOrganizationOverride(companyId: string, organizationNumber: string): void {
  try {
    const raw = window.localStorage.getItem(ORG_CACHE_KEY);
    const parsed = raw ? (JSON.parse(raw) as Record<string, string>) : {};
    parsed[companyId] = organizationNumber;
    window.localStorage.setItem(ORG_CACHE_KEY, JSON.stringify(parsed));
  } catch {
    // Ignore localStorage write failures.
  }
}

function formatFirestoreTimestamp(value: unknown): string | null {
  if (!isRecord(value)) {
    return null;
  }

  const seconds = typeof value._seconds === "number" ? value._seconds : null;

  if (seconds === null) {
    return null;
  }

  return new Date(seconds * 1000).toISOString();
}

function unwrapObject(value: unknown, key?: string): Record<string, unknown> {
  if (!isRecord(value)) {
    return {};
  }

  if (key && isRecord(value[key])) {
    return value[key] as Record<string, unknown>;
  }

  return value;
}

function asString(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value : null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function createRequester(config: LiveClientConfig) {
  return async function request<T>(
    path: string,
    options: {
      method?: "GET" | "POST" | "PATCH";
      body?: unknown;
    } = {},
  ): Promise<ApiResult<T>> {
    if (!config.apiBaseUrl) {
      return failure({
        code: "configuration_error",
        message: "Live API mode requires base URL.",
      });
    }

    const url = `${config.apiBaseUrl.replace(/\/+$/, "")}/api/partner-api${path}`;

    try {
      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

      const headers: HeadersInit = {
        Accept: "application/json",
        ...(config.apiKey
          ? {
              Authorization: `Bearer ${config.apiKey}`,
              "X-Voculis-Api-Key": config.apiKey,
            }
          : {}),
        ...(options.body ? { "Content-Type": "application/json" } : {}),
      };

      const response = await fetch(url, {
        method: options.method ?? "GET",
        headers,
        body: options.body ? JSON.stringify(options.body) : undefined,
        signal: controller.signal,
      }).finally(() => {
        window.clearTimeout(timeoutId);
      });

      const payload = await readPayload(response);

      if (!payload.ok) {
        return failure(payload.error);
      }

      if (!response.ok) {
        return failure({
          code: "http_error",
          message: getErrorMessage(payload.value, response.statusText),
          status: response.status,
          details: payload.value,
        });
      }

      return { data: payload.value as T, error: null };
    } catch (error) {
      const isTimeout = error instanceof DOMException && error.name === "AbortError";

      return failure({
        code: "network_error",
        message: isTimeout
          ? `Partner API request timed out after ${REQUEST_TIMEOUT_MS / 1000}s.`
          : error instanceof Error
            ? error.message
            : "Network request failed.",
        details: error,
      });
    }
  };
}

async function readPayload(
  response: Response,
): Promise<{ ok: true; value: unknown } | { ok: false; error: ApiError }> {
  const text = await response.text();

  if (!text) {
    return { ok: true, value: null };
  }

  try {
    return { ok: true, value: JSON.parse(text) as unknown };
  } catch (error) {
    return {
      ok: false,
      error: {
        code: "parse_error",
        message: "Partner API returned invalid JSON.",
        status: response.status,
        details: error,
      },
    };
  }
}

function getErrorMessage(payload: unknown, fallback: string): string {
  const detailMessage = getNestedDetailMessage(payload);

  if (detailMessage) {
    return detailMessage;
  }

  if (typeof payload === "object" && payload && "error" in payload) {
    const error = (payload as { error?: unknown }).error;

    if (typeof error === "string" && error.trim()) {
      const embeddedDetail = getEmbeddedDetailMessage(error);

      if (embeddedDetail) {
        return embeddedDetail;
      }

      const suffix = getSufficiencyDetails(payload);
      return suffix ? `${error}. ${suffix}` : error;
    }
  }

  if (typeof payload === "object" && payload && "message" in payload) {
    const message = (payload as { message?: unknown }).message;

    if (typeof message === "string" && message.trim()) {
      return message;
    }
  }

  return fallback || "Partner API request failed.";
}

function getNestedDetailMessage(payload: unknown): string | null {
  if (!isRecord(payload) || !isRecord(payload.detail)) {
    return null;
  }

  const message = asString(payload.detail.message);
  const code = asString(payload.detail.code) || asString(payload.detail.status);

  if (!message) {
    return null;
  }

  return code ? `${message} (${code})` : message;
}

function getEmbeddedDetailMessage(value: string): string | null {
  const bodyPrefix = "Body:";
  const bodyIndex = value.indexOf(bodyPrefix);

  if (bodyIndex === -1) {
    return null;
  }

  const jsonStart = value.indexOf("{", bodyIndex);

  if (jsonStart === -1) {
    return null;
  }

  try {
    return getNestedDetailMessage(JSON.parse(value.slice(jsonStart)));
  } catch {
    return null;
  }
}

function getSufficiencyDetails(payload: unknown): string | null {
  if (!isRecord(payload) || !isRecord(payload.sufficiency)) {
    return null;
  }

  const missing = Array.isArray(payload.sufficiency.missing)
    ? payload.sufficiency.missing
    : [];

  const labels = missing
    .filter(isRecord)
    .map((item) => asString(item.key) || asString(item.label))
    .filter((value): value is string => Boolean(value));

  if (!labels.length) {
    return null;
  }

  return `Missing: ${labels.slice(0, 6).join(", ")}${labels.length > 6 ? ", ..." : ""}`;
}

function failure<T>(error: ApiError): ApiResult<T> {
  return { data: null, error };
}
