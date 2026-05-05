import type {
  Agent,
  ApiResult,
  BillingSummary,
  Company,
  Integration,
  PartnerApiClient,
  ReceptionistTemplate,
  RequirementInput,
  RequirementSummary,
} from "./types";

const now = "2026-05-05T12:00:00.000Z";

const templates: ReceptionistTemplate[] = [
  {
    id: "tpl-clinic-receptionist-sv",
    name: "Klinikreceptionist",
    locale: "sv-SE",
    description:
      "Tar emot samtal, bokar om tider och fångar triageuppgifter för vårdteam.",
    channels: ["phone", "chat"],
    recommendedFor: ["Tandvård", "Vårdcentral", "Fysioterapi"],
    updatedAt: "2026-04-28T09:30:00.000Z",
  },
  {
    id: "tpl-property-service-sv",
    name: "Fastighetsservice",
    locale: "sv-SE",
    description:
      "Registrerar felanmälningar, prioriterar ärenden och kopplar jourärenden vidare.",
    channels: ["phone", "email"],
    recommendedFor: ["Fastighet", "Bostadsrätt", "Jourservice"],
    updatedAt: "2026-04-24T13:10:00.000Z",
  },
  {
    id: "tpl-salon-booking-sv",
    name: "Bokningsassistent",
    locale: "sv-SE",
    description:
      "Hanterar bokningar, väntelistor och avbokningar för lokala tjänsteföretag.",
    channels: ["phone", "chat", "email"],
    recommendedFor: ["Salong", "Naprapat", "Optiker"],
    updatedAt: "2026-04-20T15:45:00.000Z",
  },
];

let companies: Company[] = [
  {
    id: "cmp-nordic-dental",
    name: "Nordic Dental Stockholm",
    organizationNumber: "559184-4421",
    city: "Stockholm",
    industry: "Tandvård",
    contactEmail: "drift@nordicdental.se",
    phoneNumber: "+46855501910",
    status: "active",
    createdAt: "2026-03-12T08:15:00.000Z",
  },
  {
    id: "cmp-malmo-fastighet",
    name: "Malmö Fastighetsservice",
    organizationNumber: "556772-1184",
    city: "Malmö",
    industry: "Fastighet",
    contactEmail: "support@malmofastighet.se",
    phoneNumber: "+46405550125",
    status: "onboarding",
    createdAt: "2026-04-02T10:00:00.000Z",
  },
  {
    id: "cmp-uppsala-halsa",
    name: "Uppsala Hälsoklinik",
    organizationNumber: "559004-7718",
    city: "Uppsala",
    industry: "Privat vård",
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
    status: "active",
    phoneNumber: "+46855501333",
    createdAt: "2026-03-15T11:30:00.000Z",
  },
  {
    id: "agt-oskar",
    companyId: "cmp-malmo-fastighet",
    templateId: "tpl-property-service-sv",
    name: "Oskar",
    voice: "sv-SE Oskar",
    status: "provisioning",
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
    missingFields: [],
    updatedAt: "2026-04-29T08:00:00.000Z",
  },
  {
    id: "req-malmo-fastighet",
    companyId: "cmp-malmo-fastighet",
    templateId: "tpl-property-service-sv",
    sufficiency: "partial",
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
        phoneNumber: "+46855501000",
        createdAt: now,
      };

      agents = [agent, ...agents];

      return ok(agent);
    },
    getBilling: () => ok({ ...billing }),
    getIntegrations: () => ok([...integrations]),
  };
}

function createRequirement(input: RequirementInput): RequirementSummary {
  const requirement: RequirementSummary = {
    id: `req-${input.companyId}-${input.templateId}`,
    companyId: input.companyId,
    templateId: input.templateId,
    sufficiency: Object.keys(input.answers).length >= 4 ? "sufficient" : "partial",
    missingFields:
      Object.keys(input.answers).length >= 4
        ? []
        : ["businessHours", "handoffInstructions"],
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
