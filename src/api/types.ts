export type ApiMode = "fixture" | "live";

export type ApiErrorCode =
  | "configuration_error"
  | "network_error"
  | "http_error"
  | "parse_error";

export type ApiError = {
  code: ApiErrorCode;
  message: string;
  status?: number;
  details?: unknown;
};

export type ApiResult<T> =
  | {
      data: T;
      error: null;
    }
  | {
      data: null;
      error: ApiError;
    };

export type ReceptionistTemplate = {
  id: string;
  name: string;
  source: "partner" | "global";
  status: "active" | "draft" | "archived";
  locale: "sv-SE" | "en-US";
  description: string;
  channels: Array<"phone" | "chat" | "email">;
  recommendedFor: string[];
  requirements: TemplateRequirementGroup[];
  voice: TemplateVoice;
  integrations: TemplateIntegration[];
  updatedAt: string;
};

export type TemplateRequirementGroup = {
  id: string;
  title: string;
  items: TemplateRequirement[];
};

export type TemplateRequirement = {
  key: string;
  description: string;
  required: boolean;
  source: "partner" | "global";
};

export type TemplateVoice = {
  id?: string;
  name: string;
  provider: string;
  locale: string;
};

export type Voice = {
  id: string;
  name: string;
  displayName: string;
  provider: string;
  locale: string;
};

export type Language = {
  id: string;
  name: string;
  nativeName: string;
};

export type TemplateIntegration = {
  id: string;
  name: string;
  description: string;
  configured: boolean;
  source: "partner" | "global";
};

export type RequirementInput = {
  companyId: string;
  templateId: string;
  intake?: {
    method: "manual" | "website" | "document";
    text?: string;
    documentText?: string;
    websiteUrl?: string;
  };
  fields: {
    company?: {
      name?: string;
      description?: string;
    };
    agent?: {
      name?: string;
      role?: string;
      tasks?: string;
      limitations?: string;
      workflows?: string;
      tone?: string;
      greetingMessage?: string;
    };
    voice?: {
      voiceId?: string;
      voiceName?: string;
      mainLanguageId?: string;
      mainLanguage?: string;
      additionalLanguageIds?: string[];
      additionalLanguages?: string[];
    };
    tools?: AgentToolConfiguration;
  };
};

export type RequirementSummary = {
  id: string;
  companyId: string;
  templateId: string;
  sufficiency: "insufficient" | "partial" | "sufficient";
  score: number;
  canCreate: boolean;
  missingFields: string[];
  updatedAt: string;
};

export type Company = {
  id: string;
  name: string;
  organizationNumber: string;
  city: string;
  industry: string;
  description: string;
  contactEmail: string;
  phoneNumber: string;
  status: "lead" | "onboarding" | "active" | "paused";
  createdAt: string;
};

export type CompanyInput = Omit<Company, "id" | "createdAt">;

export type CompanyPatch = Partial<CompanyInput>;

export type AgentInput = {
  companyId: string;
  templateId: string;
  intakeId?: string;
  name: string;
  voice: string;
  requirementsId?: string;
  fields?: {
    agent?: {
      greetingMessage?: string;
      role?: string;
      tasks?: string;
      limitations?: string;
      workflows?: string;
      tone?: string;
    };
    voice?: {
      voiceId?: string;
      voiceName?: string;
      mainLanguageId?: string;
      mainLanguage?: string;
      additionalLanguageIds?: string[];
      additionalLanguages?: string[];
    };
  };
  access: {
    type: "none" | "sip" | "byoc" | "phone_number";
  };
  integrations: string[];
  toolConfiguration?: AgentToolConfiguration;
};

export type Agent = AgentInput & {
  id: string;
  elevenLabsAgentId?: string;
  status: "draft" | "provisioning" | "active" | "paused";
  phoneNumber: string;
  createdAt: string;
};

export type BillingSummary = {
  plan: string;
  currency: "SEK" | "EUR" | "USD";
  monthlySpend: number;
  includedMinutes: number;
  usedMinutes: number;
  renewalDate: string;
};

export type Integration = {
  id: string;
  provider: string;
  category: "calendar" | "crm" | "telephony" | "analytics";
  status: "connected" | "available" | "attention";
  connectedAt?: string;
};

export type TransferContact = {
  id: string;
  name: string;
  phoneNumber: string;
  scenario: string;
};

export type EmailContact = {
  id: string;
  name: string;
  email: string;
  scenario: string;
};

export type AgentToolConfiguration = {
  transferContacts: TransferContact[];
  emailContacts: EmailContact[];
};

export type TransferToolTestInput = {
  companyId: string;
  templateId: string;
  agentName: string;
  contacts: TransferContact[];
  dryRun: boolean;
};

export type EmailToolTestInput = {
  companyId: string;
  templateId: string;
  agentName: string;
  recipients: EmailContact[];
  dryRun: boolean;
};

export type ToolTestResult = {
  id: string;
  status: "success" | "failed";
  message: string;
  testedAt: string;
  dryRun: boolean;
  details?: unknown;
};

export type PartnerApiClient = {
  mode: ApiMode;
  getTemplates: () => Promise<ApiResult<ReceptionistTemplate[]>>;
  getTemplate: (templateId: string) => Promise<ApiResult<ReceptionistTemplate>>;
  getVoices: () => Promise<ApiResult<Voice[]>>;
  getLanguages: () => Promise<ApiResult<Language[]>>;
  createRequirements: (
    input: RequirementInput,
  ) => Promise<ApiResult<RequirementSummary>>;
  getCompanies: () => Promise<ApiResult<Company[]>>;
  createCompany: (input: CompanyInput) => Promise<ApiResult<Company>>;
  getCompany: (companyId: string) => Promise<ApiResult<Company>>;
  updateCompany: (
    companyId: string,
    patch: CompanyPatch,
  ) => Promise<ApiResult<Company>>;
  getAgents: (companyId: string) => Promise<ApiResult<Agent[]>>;
  createAgent: (input: AgentInput) => Promise<ApiResult<Agent>>;
  testTransferCall: (
    input: TransferToolTestInput,
  ) => Promise<ApiResult<ToolTestResult>>;
  testSendEmail: (
    input: EmailToolTestInput,
  ) => Promise<ApiResult<ToolTestResult>>;
  getBilling: () => Promise<ApiResult<BillingSummary>>;
  getIntegrations: () => Promise<ApiResult<Integration[]>>;
};
