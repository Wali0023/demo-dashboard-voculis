import type {
  Agent,
  ApiResult,
  BillingSummary,
  Company,
  Integration,
  Language,
  PartnerApiClient,
  ReceptionistTemplate,
  RequirementInput,
  RequirementSummary,
  ToolTestResult,
  Voice,
} from "./types";

const now = "2026-05-05T12:00:00.000Z";

const languages: Language[] = [
  {
    id: "sv",
    name: "Swedish",
    nativeName: "Svenska",
  },
  {
    id: "en",
    name: "English",
    nativeName: "English",
  },
  {
    id: "da",
    name: "Danish",
    nativeName: "Dansk",
  },
  {
    id: "nb",
    name: "Norwegian Bokmal",
    nativeName: "Norsk bokmal",
  },
];

const voices: Voice[] = [
  {
    id: "voice-alva",
    name: "Alva",
    displayName: "Alva - Swedish Receptionist",
    provider: "ElevenLabs",
    locale: "sv-SE",
  },
  {
    id: "voice-linnea",
    name: "Linnea",
    displayName: "Linnea - Clinic Receptionist",
    provider: "Tele2",
    locale: "sv-SE",
  },
  {
    id: "voice-oskar",
    name: "Oskar",
    displayName: "Oskar - Property Service",
    provider: "Tele2",
    locale: "sv-SE",
  },
  {
    id: "voice-maja",
    name: "Maja",
    displayName: "Maja - Booking Assistant",
    provider: "Tele2",
    locale: "sv-SE",
  },
];

const templates: ReceptionistTemplate[] = [
  {
    id: "tpl-swedish-receptionist",
    name: "Swedish Receptionist",
    source: "partner",
    status: "active",
    locale: "sv-SE",
    description:
      "Handles inbound calls, routes to departments, and captures basic messages.",
    channels: ["phone"],
    recommendedFor: ["Reception", "Clinics", "Local service"],
    requirements: [
      {
        id: "company-info",
        title: "Company Info Requirements",
        items: [
          {
            key: "company_name",
            description: "Exact legal name for greetings.",
            required: true,
            source: "partner",
          },
          {
            key: "office_hours",
            description: "Timezone-aware opening schedule.",
            required: false,
            source: "partner",
          },
        ],
      },
      {
        id: "agent-behavior",
        title: "Agent Behavior",
        items: [
          {
            key: "fallback_number",
            description: "Routing destination if AI cannot resolve.",
            required: true,
            source: "partner",
          },
          {
            key: "greeting_script",
            description: "Initial phrase spoken when picking up.",
            required: true,
            source: "global",
          },
        ],
      },
    ],
    voice: {
      id: "voice-alva",
      name: "Alva",
      provider: "ElevenLabs",
      locale: "sv-SE",
    },
    integrations: [
      {
        id: "call-summary-webhook",
        name: "Call Summary Webhook",
        description: "Sends transcript post-call.",
        configured: true,
        source: "partner",
      },
      {
        id: "calendar-sync",
        name: "Calendar Sync",
        description: "Not configured in template.",
        configured: false,
        source: "global",
      },
    ],
    updatedAt: "2026-04-24T10:30:00.000Z",
  },
  {
    id: "tpl-clinic-receptionist-sv",
    name: "Clinic Receptionist",
    source: "global",
    status: "active",
    locale: "sv-SE",
    description:
      "Receives calls, reschedules appointments, and captures triage details.",
    channels: ["phone", "chat"],
    recommendedFor: ["Dental care", "Primary care", "Physiotherapy"],
    requirements: [
      {
        id: "clinic-profile",
        title: "Clinic Profile",
        items: [
          {
            key: "clinic_name",
            description: "Public clinic name used in greetings.",
            required: true,
            source: "global",
          },
          {
            key: "booking_policy",
            description: "Rules for rescheduling and cancellations.",
            required: true,
            source: "partner",
          },
        ],
      },
    ],
    voice: {
      id: "voice-linnea",
      name: "Linnea",
      provider: "Tele2",
      locale: "sv-SE",
    },
    integrations: [],
    updatedAt: "2026-04-28T09:30:00.000Z",
  },
  {
    id: "tpl-property-service-sv",
    name: "Property Service",
    source: "global",
    status: "active",
    locale: "sv-SE",
    description:
      "Registers service cases, prioritizes issues, and routes urgent calls.",
    channels: ["phone", "email"],
    recommendedFor: ["Property", "Housing association", "On-call service"],
    requirements: [
      {
        id: "service-routing",
        title: "Service Routing",
        items: [
          {
            key: "emergency_contact",
            description: "Escalation contact for urgent maintenance.",
            required: true,
            source: "partner",
          },
          {
            key: "property_list",
            description: "Supported addresses and property aliases.",
            required: true,
            source: "partner",
          },
        ],
      },
    ],
    voice: {
      id: "voice-oskar",
      name: "Oskar",
      provider: "Tele2",
      locale: "sv-SE",
    },
    integrations: [],
    updatedAt: "2026-04-24T13:10:00.000Z",
  },
  {
    id: "tpl-salon-booking-sv",
    name: "Booking Assistant",
    source: "global",
    status: "draft",
    locale: "sv-SE",
    description:
      "Handles bookings, waitlists, and cancellations for local service teams.",
    channels: ["phone", "chat", "email"],
    recommendedFor: ["Salon", "Naprapath", "Optician"],
    requirements: [
      {
        id: "booking-rules",
        title: "Booking Rules",
        items: [
          {
            key: "service_catalog",
            description: "Services, durations, and booking buffers.",
            required: true,
            source: "global",
          },
          {
            key: "calendar_provider",
            description: "Calendar destination for confirmed bookings.",
            required: false,
            source: "partner",
          },
        ],
      },
    ],
    voice: {
      id: "voice-maja",
      name: "Maja",
      provider: "Tele2",
      locale: "sv-SE",
    },
    integrations: [],
    updatedAt: "2026-04-20T15:45:00.000Z",
  },
];

let companies: Company[] = [
  {
    id: "cmp-nordic-dental",
    name: "Nordic Dental Stockholm",
    organizationNumber: "559184-4421",
    city: "Stockholm",
    industry: "Tandvard",
    description: "Privat tandvardsklinik med tidsbokning och allman support.",
    contactEmail: "drift@nordicdental.se",
    phoneNumber: "+46855501910",
    status: "active",
    createdAt: "2026-03-12T08:15:00.000Z",
  },
  {
    id: "cmp-malmo-fastighet",
    name: "Malmo Fastighetsservice",
    organizationNumber: "556772-1184",
    city: "Malmo",
    industry: "Fastighet",
    description: "Fastighetsservice och felanmalan for bostadsrattforeningar.",
    contactEmail: "support@malmofastighet.se",
    phoneNumber: "+46405550125",
    status: "onboarding",
    createdAt: "2026-04-02T10:00:00.000Z",
  },
  {
    id: "cmp-uppsala-halsa",
    name: "Uppsala Halsoklinik",
    organizationNumber: "559004-7718",
    city: "Uppsala",
    industry: "Privat vard",
    description: "Halsoklinik med tidsbokning, avbokning och patientfragor.",
    contactEmail: "kontakt@uppsalahalsa.se",
    phoneNumber: "+46185550183",
    status: "lead",
    createdAt: "2026-04-18T14:20:00.000Z",
  },
];

let agents: Agent[] = [
  {
    id: "agt-linnea",
    companyId: "cmp-nordic-dental",
    templateId: "tpl-clinic-receptionist-sv",
    name: "Linnea",
    voice: "sv-SE Linnea",
    access: { type: "none" },
    integrations: ["int-google-calendar"],
    status: "active",
    elevenLabsAgentId: "el-agt-linnea",
    phoneNumber: "+46855501333",
    createdAt: "2026-03-15T11:30:00.000Z",
  },
  {
    id: "agt-oskar",
    companyId: "cmp-malmo-fastighet",
    templateId: "tpl-property-service-sv",
    name: "Oskar",
    voice: "sv-SE Oskar",
    access: { type: "none" },
    integrations: [],
    status: "provisioning",
    elevenLabsAgentId: "el-agt-oskar",
    phoneNumber: "+46405550144",
    createdAt: "2026-04-05T09:05:00.000Z",
  },
];

let requirements: RequirementSummary[] = [
  {
    id: "req-nordic-dental",
    companyId: "cmp-nordic-dental",
    templateId: "tpl-clinic-receptionist-sv",
    sufficiency: "sufficient",
    score: 100,
    canCreate: true,
    missingFields: [],
    updatedAt: "2026-04-29T08:00:00.000Z",
  },
  {
    id: "req-malmo-fastighet",
    companyId: "cmp-malmo-fastighet",
    templateId: "tpl-property-service-sv",
    sufficiency: "partial",
    score: 60,
    canCreate: false,
    missingFields: ["openingHours", "escalationContact"],
    updatedAt: "2026-04-25T16:35:00.000Z",
  },
];

const billing: BillingSummary = {
  plan: "Partner Growth",
  currency: "SEK",
  monthlySpend: 18450,
  includedMinutes: 10000,
  usedMinutes: 8420,
  renewalDate: "2026-06-01",
};

const integrations: Integration[] = [
  {
    id: "int-google-calendar",
    provider: "Google Calendar",
    category: "calendar",
    status: "connected",
    connectedAt: "2026-03-15T12:20:00.000Z",
  },
  {
    id: "int-telia-telephony",
    provider: "Telia Touchpoint",
    category: "telephony",
    status: "attention",
    connectedAt: "2026-04-06T08:40:00.000Z",
  },
  {
    id: "int-hubspot",
    provider: "HubSpot",
    category: "crm",
    status: "available",
  },
];

export function createFixturePartnerApiClient(): PartnerApiClient {
  return {
    mode: "fixture",
    getTemplates: () => ok([...templates]),
    getTemplate: async (templateId) => {
      const template = templates.find((item) => item.id === templateId);

      return template
        ? ok({ ...template })
        : notFound("Template was not found in fixture data.");
    },
    getVoices: () => ok([...voices]),
    getLanguages: () => ok([...languages]),
    createRequirements: (input) => ok(createRequirement(input)),
    getCompanies: () => ok([...companies]),
    createCompany: (input) => {
      const company: Company = {
        ...input,
        id: `cmp-${slugify(input.name)}`,
        createdAt: now,
      };

      companies = [company, ...companies];

      return ok(company);
    },
    getCompany: async (companyId) => {
      const company = companies.find((item) => item.id === companyId);

      return company
        ? ok({ ...company })
        : notFound("Company was not found in fixture data.");
    },
    updateCompany: async (companyId, patch) => {
      const company = companies.find((item) => item.id === companyId);

      if (!company) {
        return notFound("Company was not found in fixture data.");
      }

      const updated = { ...company, ...patch };
      companies = companies.map((item) => (item.id === companyId ? updated : item));

      return ok(updated);
    },
    getAgents: (companyId) =>
      ok(agents.filter((agent) => agent.companyId === companyId)),
    createAgent: (input) => {
      const agent: Agent = {
        ...input,
        id: `agt-${slugify(input.name)}`,
        status: "provisioning",
        elevenLabsAgentId: `el-${slugify(input.name)}`,
        phoneNumber: input.access.type === "none" ? "" : "+46855501000",
        createdAt: now,
      };

      agents = [agent, ...agents];

      return ok(agent);
    },
    testTransferCall: (input) =>
      ok(createToolTestResult(
        `Fixture transfer-call test accepted for ${input.contacts.length} contact${input.contacts.length === 1 ? "" : "s"}.`,
        input.dryRun,
        input,
      )),
    testSendEmail: (input) =>
      ok(createToolTestResult(
        `Fixture send-email test accepted for ${input.recipients.length} recipient${input.recipients.length === 1 ? "" : "s"}.`,
        input.dryRun,
        input,
      )),
    getBilling: () => ok({ ...billing }),
    getIntegrations: () => ok([...integrations]),
  };
}

function createToolTestResult(
  message: string,
  dryRun: boolean,
  details: unknown,
): ToolTestResult {
  return {
    id: `tool-test-${Date.now()}`,
    status: "success",
    message,
    testedAt: new Date().toISOString(),
    dryRun,
    details,
  };
}

function createRequirement(input: RequirementInput): RequirementSummary {
  const requiredFieldMap: Record<string, string | undefined> = {
    "company.name": input.fields.company?.name,
    "company.description": input.fields.company?.description,
    "agent.role": input.fields.agent?.role,
    "agent.tasks": input.fields.agent?.tasks,
    "voice.voiceId": input.fields.voice?.voiceId,
    "voice.mainLanguageId": input.fields.voice?.mainLanguageId,
  };

  const missingFields = Object.entries(requiredFieldMap)
    .filter(([, value]) => !(typeof value === "string" && value.trim().length > 0))
    .map(([key]) => key);
  const completedAnswers = Object.keys(requiredFieldMap).length - missingFields.length;
  const canCreate = missingFields.length === 0;

  const requirement: RequirementSummary = {
    id: `req-${input.companyId}-${input.templateId}`,
    companyId: input.companyId,
    templateId: input.templateId,
    sufficiency: canCreate ? "sufficient" : completedAnswers > 0 ? "partial" : "insufficient",
    score: Math.round((completedAnswers / Object.keys(requiredFieldMap).length) * 100),
    canCreate,
    missingFields,
    updatedAt: now,
  };

  requirements = [
    requirement,
    ...requirements.filter((item) => item.id !== requirement.id),
  ];

  return requirement;
}

function ok<T>(data: T): Promise<ApiResult<T>> {
  return Promise.resolve({ data, error: null });
}

function notFound<T>(message: string): ApiResult<T> {
  return {
    data: null,
    error: {
      code: "http_error",
      message,
      status: 404,
    },
  };
}

function slugify(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
