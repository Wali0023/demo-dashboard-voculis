import type {
  Agent,
  ApiError,
  ApiResult,
  BillingSummary,
  Company,
  Integration,
  PartnerApiClient,
  ReceptionistTemplate,
  RequirementSummary,
} from "./types";

type LiveClientConfig = {
  apiBaseUrl: string | null;
  apiKey: string | null;
};

export function createLivePartnerApiClient(
  config: LiveClientConfig,
): PartnerApiClient {
  const request = createRequester(config);

  return {
    mode: "live",
    getTemplates: () => request<ReceptionistTemplate[]>("/templates"),
    getTemplate: (templateId) =>
      request<ReceptionistTemplate>(`/templates/${encodeURIComponent(templateId)}`),
    createRequirements: (input) =>
      request<RequirementSummary>("/requirements", {
        method: "POST",
        body: input,
      }),
    getCompanies: () => request<Company[]>("/companies"),
    createCompany: (input) =>
      request<Company>("/companies", {
        method: "POST",
        body: input,
      }),
    getCompany: (companyId) =>
      request<Company>(`/companies/${encodeURIComponent(companyId)}`),
    updateCompany: (companyId, patch) =>
      request<Company>(`/companies/${encodeURIComponent(companyId)}`, {
        method: "PATCH",
        body: patch,
      }),
    getAgents: (companyId) =>
      request<Agent[]>(`/agents?companyId=${encodeURIComponent(companyId)}`),
    createAgent: (input) =>
      request<Agent>("/agents", {
        method: "POST",
        body: input,
      }),
    getBilling: () => request<BillingSummary>("/billing"),
    getIntegrations: () => request<Integration[]>("/integrations"),
  };
}

function createRequester(config: LiveClientConfig) {
  return async function request<T>(
    path: string,
    options: {
      method?: "GET" | "POST" | "PATCH";
      body?: unknown;
    } = {},
  ): Promise<ApiResult<T>> {
    if (!config.apiBaseUrl || !config.apiKey) {
      return failure({
        code: "configuration_error",
        message: "Live API mode requires base URL and API key.",
      });
    }

    const url = `${config.apiBaseUrl.replace(/\/+$/, "")}/api/partner-api${path}`;

    try {
      const response = await fetch(url, {
        method: options.method ?? "GET",
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${config.apiKey}`,
          ...(options.body ? { "Content-Type": "application/json" } : {}),
        },
        body: options.body ? JSON.stringify(options.body) : undefined,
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
      return failure({
        code: "network_error",
        message: error instanceof Error ? error.message : "Network request failed.",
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
  if (typeof payload === "object" && payload && "message" in payload) {
    const message = (payload as { message?: unknown }).message;

    if (typeof message === "string" && message.trim()) {
      return message;
    }
  }

  return fallback || "Partner API request failed.";
}

function failure<T>(error: ApiError): ApiResult<T> {
  return { data: null, error };
}
