import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import {
  Bell,
  Bot,
  Building2,
  CreditCard,
  Download,
  FileText,
  Gauge,
  HelpCircle,
  LayoutDashboard,
  Mail,
  MapPin,
  Plus,
  Plug,
  Phone,
  Radio,
  Save,
  Search,
  Settings,
  ShieldCheck,
  Tag,
  Trash2,
  User,
  Wrench,
  X,
} from "lucide-react";
import {
  Navigate,
  NavLink,
  Route,
  BrowserRouter as Router,
  Routes,
} from "react-router-dom";
import {
  Badge,
  Button,
  DataTable,
  Drawer,
  SelectField,
  SplitPanel,
  StateBlock,
  StatCard,
  TextInput,
  Toggle,
} from "./components/dashboard";
import { partnerApiClient } from "./api";
import type {
  Agent,
  ApiError,
  BillingSummary,
  Company,
  CompanyInput,
  CompanyPatch,
  EmailContact,
  Integration,
  Language,
  ReceptionistTemplate,
  RequirementSummary,
  ToolTestResult,
  TransferContact,
  Voice,
} from "./api";
import { voculisConfig } from "./config/voculisConfig";

const emptyAgents: Agent[] = [];
const emptyCompanies: Company[] = [];
const emptyTemplates: ReceptionistTemplate[] = [];
const emptyIntegrations: Integration[] = [];
const emptyVoices: Voice[] = [];
const emptyLanguages: Language[] = [];

const SWEDISH_MOBILE_PHONE_REGEX = /^\+467\d{8}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const TOOL_IDS = {
  transferCall: "transferCall",
  sendEmail: "sendEmail",
} as const;

type AgentToolId = (typeof TOOL_IDS)[keyof typeof TOOL_IDS];

type ToolTestFeedback = {
  status: "idle" | "loading" | "success" | "error";
  message: string;
  result?: ToolTestResult;
};

type TemplateSnapshot =
  | { status: "loading" }
  | { status: "ready"; templates: ReceptionistTemplate[]; error: ApiError | null };

type CompaniesSnapshot =
  | { status: "loading" }
  | {
      status: "ready";
      companies: Company[];
      agentsByCompany: Record<string, Agent[]>;
      errors: ApiError[];
    };

type AgentsSnapshot =
  | { status: "loading" }
  | {
      status: "ready";
      agents: Agent[];
      companies: Company[];
      templates: ReceptionistTemplate[];
      integrations: Integration[];
      errors: ApiError[];
    };

type AgentBuilderSnapshot =
  | { status: "loading" }
  | {
      status: "ready";
      templates: ReceptionistTemplate[];
      companies: Company[];
      integrations: Integration[];
      voices: Voice[];
      languages: Language[];
      errors: ApiError[];
    };

type BuilderStep = "template" | "company" | "requirements" | "review";

type AgentBuilderForm = {
  templateId: string;
  companyId: string;
  companyMode: "existing" | "create";
  company: CompanyForm;
  agentName: string;
  voice: string;
  voiceId: string;
  mainLanguageId: string;
  additionalLanguageIds: string[];
  businessHours: string;
  fallbackNumber: string;
  greetingScript: string;
  handoffInstructions: string;
  intakeSource: string;
  integrationIds: string[];
  enabledToolIds: AgentToolId[];
  transferContacts: TransferContact[];
  emailContacts: EmailContact[];
};

type CompanyForm = {
  name: string;
  organizationNumber: string;
  city: string;
  industry: string;
  description: string;
  contactEmail: string;
  phoneNumber: string;
  status: Company["status"];
};

const emptyCompanyForm: CompanyForm = {
  name: "",
  organizationNumber: "",
  city: "",
  industry: "",
  description: "",
  contactEmail: "",
  phoneNumber: "",
  status: "lead",
};

function getTemplateVoiceChoice(
  template: ReceptionistTemplate | null | undefined,
  voices: Voice[],
): Voice | null {
  if (!template) {
    return voices[0] ?? null;
  }

  const templateVoiceId = template.voice.id;

  if (templateVoiceId) {
    const matchingVoice = voices.find((voice) => voice.id === templateVoiceId);

    return matchingVoice ?? {
      id: templateVoiceId,
      name: template.voice.name,
      displayName: template.voice.name,
      provider: template.voice.provider,
      locale: template.voice.locale,
    };
  }

  return voices.find((voice) => voice.name === template.voice.name) ?? voices[0] ?? null;
}

function getVoiceLabel(voice: Voice): string {
  return voice.displayName;
}

function getLanguageLabel(language: Language): string {
  if (language.nativeName === language.name) {
    return language.name;
  }

  return `${language.name} (${language.nativeName})`;
}

export function App() {
  return (
    <Router>
      <DashboardShell>
        <Routes>
          <Route path="/" element={<Navigate to="/overview" replace />} />
          {routes.map((route) => (
            <Route
              key={route.path}
              path={route.path}
              element={<DashboardPage route={route} />}
            />
          ))}
          <Route path="*" element={<Navigate to="/overview" replace />} />
        </Routes>
      </DashboardShell>
    </Router>
  );
}

type DashboardRoute = {
  path: string;
  label: string;
  title: string;
  description: string;
  status: "fixture-first" | "demo-only" | "configuration";
  icon: typeof Gauge;
};

const routes: DashboardRoute[] = [
  {
    path: "/overview",
    label: "Overview",
    title: "Overview",
    description: "System status and operational metrics for your active integration.",
    status: "fixture-first",
    icon: LayoutDashboard,
  },
  {
    path: "/templates",
    label: "Templates",
    title: "Templates",
    description: "Template catalog browsing with unsupported mutations disabled.",
    status: "fixture-first",
    icon: FileText,
  },
  {
    path: "/companies",
    label: "Customers",
    title: "Customers",
    description: "Company records, partner account mapping, and supported lookups.",
    status: "fixture-first",
    icon: Building2,
  },
  {
    path: "/agent-builder",
    label: "Agent Builder",
    title: "Agent Builder",
    description: "Supported company, requirement, and agent creation flow.",
    status: "demo-only",
    icon: Wrench,
  },
  {
    path: "/agents",
    label: "Agents",
    title: "Agents",
    description: "Agent inventory and returned Tele2 fields.",
    status: "fixture-first",
    icon: Bot,
  },
  {
    path: "/integrations",
    label: "Integrations",
    title: "Integrations",
    description: "Integration connection state; setup mutations are demo-only.",
    status: "fixture-first",
    icon: Plug,
  },
  {
    path: "/billing-settings",
    label: "Billing",
    title: "Billing & Settings",
    description: "Billing visibility and read-only API credential guidance.",
    status: "configuration",
    icon: CreditCard,
  },
  {
    path: "/settings",
    label: "Settings",
    title: "Settings",
    description: "Workspace defaults and API demo guardrails.",
    status: "configuration",
    icon: Settings,
  },
];

function DashboardShell({ children }: { children: ReactNode }) {
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">
            <Radio size={18} aria-hidden="true" />
          </div>
          <div>
            <strong>Tele2</strong>
          </div>
        </div>

        <nav className="nav-list" aria-label="Dashboard screens">
          {routes.map((route) => {
            const Icon = route.icon;

            return (
              <NavLink key={route.path} to={route.path} className="nav-link">
                <Icon size={20} aria-hidden="true" />
                <span>{route.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="sidebar-user">
          <div className="avatar">
            <User size={15} aria-hidden="true" />
          </div>
          <div>
            <strong>Admin User</strong>
            <span>admin@tele2.com</span>
          </div>
        </div>
      </aside>

      <main className="workspace">
        <header className="topbar">
          <div className="mode-tabs" aria-label="Data mode">
            <button className={voculisConfig.mode === "fixture" ? "active" : ""}>
              Fixture
            </button>
            <button className={voculisConfig.mode === "live" ? "active" : ""}>
              Live
            </button>
            <span className="mode-pill">
              <i />
              {voculisConfig.mode} mode
            </span>
          </div>
          <div className="topbar-actions">
            <button type="button" aria-label="Notifications">
              <Bell size={20} aria-hidden="true" />
            </button>
            <button type="button" aria-label="Help">
              <HelpCircle size={20} aria-hidden="true" />
            </button>
          </div>
        </header>

        <div className="page-canvas">{children}</div>
      </main>
    </div>
  );
}

function DashboardPage({ route }: { route: DashboardRoute }) {
  const isOverview = route.path === "/overview";
  const isTemplates = route.path === "/templates";
  const isCompanies = route.path === "/companies";
  const isAgentBuilder = route.path === "/agent-builder";
  const isAgents = route.path === "/agents";

  return (
    <>
      <PageHeader route={route} />
      {isOverview ? (
        <OverviewContent />
      ) : isTemplates ? (
        <TemplatesContent />
      ) : isCompanies ? (
        <CompaniesContent />
      ) : isAgentBuilder ? (
        <AgentBuilderContent />
      ) : isAgents ? (
        <AgentsContent />
      ) : (
        <ReusableSurface route={route} />
      )}
    </>
  );
}

function PageHeader({ route }: { route: DashboardRoute }) {
  const isOverview = route.path === "/overview";
  const isTemplates = route.path === "/templates";
  const isCompanies = route.path === "/companies";
  const isAgentBuilder = route.path === "/agent-builder";
  const isAgents = route.path === "/agents";

  return (
    <section className="page-header">
      <div>
        <h1>{route.title}</h1>
        <p>{route.description}</p>
      </div>
      <div className="header-actions">
        {isOverview || isTemplates || isCompanies || isAgentBuilder || isAgents ? null : (
          <Button demoOnly>
            <Download size={16} aria-hidden="true" />
            Export Report
          </Button>
        )}
        {isTemplates || isCompanies || isAgentBuilder || isAgents ? null : (
          <Button variant="primary" demoOnly={route.status === "demo-only" || isOverview}>
            <Plus size={16} aria-hidden="true" />
            New Agent
          </Button>
        )}
      </div>
    </section>
  );
}

function CompanyField({
  label,
  value,
  onChange,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: "email" | "text";
}) {
  return (
    <label className="company-field">
      <span>{label}</span>
      <input
        onChange={(event) => onChange(event.target.value)}
        type={type}
        value={value}
      />
    </label>
  );
}

function InfoTile({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: string;
}) {
  return (
    <article className="info-tile">
      {icon}
      <span>{label}</span>
      <strong>{value}</strong>
    </article>
  );
}

function companyToForm(company: Company): CompanyForm {
  return {
    name: company.name,
    organizationNumber: company.organizationNumber,
    city: company.city,
    industry: company.industry,
    description: company.description,
    contactEmail: company.contactEmail,
    phoneNumber: company.phoneNumber,
    status: company.status,
  };
}

function formToCompanyInput(form: CompanyForm): CompanyInput {
  return {
    name: form.name.trim(),
    organizationNumber: form.organizationNumber.trim(),
    city: form.city.trim(),
    industry: form.industry.trim(),
    description: form.description.trim(),
    contactEmail: form.contactEmail.trim(),
    phoneNumber: form.phoneNumber.trim(),
    status: form.status,
  };
}

function getCompanyPatch(input: CompanyInput): CompanyPatch {
  return {
    name: input.name,
    organizationNumber: input.organizationNumber,
    city: input.city,
    industry: input.industry,
    description: input.description,
    contactEmail: input.contactEmail,
    phoneNumber: input.phoneNumber,
    status: input.status,
  };
}

function getCompanyInitials(value: string): string {
  const initials = value
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  return initials || "CO";
}

function getCompanyStatusTone(
  status: Company["status"],
): "success" | "warning" | "error" | "info" | "neutral" {
  if (status === "active") {
    return "success";
  }

  if (status === "paused") {
    return "warning";
  }

  if (status === "onboarding") {
    return "info";
  }

  return "neutral";
}

function CompaniesContent() {
  const [snapshot, setSnapshot] = useState<CompaniesSnapshot>({ status: "loading" });
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [formMode, setFormMode] = useState<"create" | "edit">("edit");
  const [form, setForm] = useState<CompanyForm>(emptyCompanyForm);
  const [feedback, setFeedback] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const loadCompanies = async (nextSelectedId?: string) => {
    setSnapshot({ status: "loading" });

    const companiesResult = await partnerApiClient.getCompanies();
    const companies = companiesResult.data ?? [];
    const agentResults = await Promise.all(
      companies.map((company) => partnerApiClient.getAgents(company.id)),
    );
    const agentsByCompany = companies.reduce<Record<string, Agent[]>>((acc, company, index) => {
      acc[company.id] = agentResults[index]?.data ?? [];
      return acc;
    }, {});
    const errors = [companiesResult.error, ...agentResults.map((result) => result.error)].filter(
      Boolean,
    ) as ApiError[];

    setSnapshot({ status: "ready", companies, agentsByCompany, errors });
    setSelectedId(nextSelectedId ?? selectedId ?? companies[0]?.id ?? null);
  };

  useEffect(() => {
    void loadCompanies();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const companies = snapshot.status === "ready" ? snapshot.companies : emptyCompanies;
  const filteredCompanies = useMemo(
    () =>
      companies.filter((company) =>
        [
          company.name,
          company.organizationNumber,
          company.city,
          company.industry,
          company.contactEmail,
          company.phoneNumber,
          company.status,
        ]
          .join(" ")
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
      ),
    [companies, query],
  );
  const selectedCompany =
    formMode === "edit"
      ? companies.find((company) => company.id === selectedId) ?? filteredCompanies[0] ?? null
      : null;
  const selectedAgents =
    snapshot.status === "ready" && selectedCompany
      ? snapshot.agentsByCompany[selectedCompany.id] ?? []
      : [];

  useEffect(() => {
    if (formMode === "edit" && selectedCompany) {
      setForm(companyToForm(selectedCompany));
      setFeedback(null);
    }
  }, [formMode, selectedCompany]);

  async function selectCompany(companyId: string) {
    setSelectedId(companyId);
    setFormMode("edit");
    const result = await partnerApiClient.getCompany(companyId);

    if (result.data) {
      setForm(companyToForm(result.data));
    } else if (result.error) {
      setFeedback({ tone: "error", text: result.error.message });
    }
  }

  function updateField<K extends keyof CompanyForm>(key: K, value: CompanyForm[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function saveCompany() {
    setIsSaving(true);
    setFeedback(null);

    const input = formToCompanyInput(form);
    const result =
      formMode === "create" || !selectedCompany
        ? await partnerApiClient.createCompany(input)
        : await partnerApiClient.updateCompany(selectedCompany.id, getCompanyPatch(input));

    setIsSaving(false);

    if (result.error) {
      setFeedback({ tone: "error", text: result.error.message });
      return;
    }

    setFormMode("edit");
    setFeedback({
      tone: "success",
      text: formMode === "create" ? "Company created." : "Company updated.",
    });
    await loadCompanies(result.data.id);
  }

  return (
    <div className="companies-shell">
      <section className="companies-list-panel">
        <div className="companies-list-head">
          <h2>Companies</h2>
          <Button
            variant="primary"
            disabled={isSaving}
            onClick={() => {
              setFormMode("create");
              setSelectedId(null);
              setForm(emptyCompanyForm);
              setFeedback(null);
            }}
          >
            <Plus size={16} aria-hidden="true" />
            New
          </Button>
        </div>

        <label className="search-field company-search">
          <Search size={17} aria-hidden="true" />
          <input
            aria-label="Search companies"
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search companies..."
            type="search"
            value={query}
          />
        </label>

        <div className="company-list">
          {snapshot.status === "loading" ? (
            <StateBlock state="loading" title="Loading companies" body="Fetching Tele2 company records." />
          ) : filteredCompanies.length ? (
            filteredCompanies.map((company) => {
              const linkedAgents =
                snapshot.status === "ready" ? snapshot.agentsByCompany[company.id]?.length ?? 0 : 0;

              return (
                <button
                  className={company.id === selectedCompany?.id ? "company-list-item active" : "company-list-item"}
                  key={company.id}
                  onClick={() => void selectCompany(company.id)}
                  type="button"
                >
                  <span>
                    <strong>{company.name}</strong>
                    <Badge tone="neutral">{company.industry}</Badge>
                  </span>
                  <small>
                    <MapPin size={14} aria-hidden="true" />
                    {company.city}
                    <Bot size={14} aria-hidden="true" />
                    {linkedAgents} agents
                  </small>
                </button>
              );
            })
          ) : (
            <StateBlock state="empty" title="No matching companies" body="Adjust the search to find another partner company." />
          )}
        </div>
      </section>

      <section className="company-detail-panel">
        {snapshot.status === "ready" && snapshot.errors.length ? (
          <StateBlock
            state="error"
            title="Company request issue"
            body={snapshot.errors[0]?.message ?? "Tele2 company data could not be loaded."}
          />
        ) : null}

        <div className="company-detail-card">
          <div className="company-detail-head">
            <div className="company-identity">
              <div className="company-avatar">
                {getCompanyInitials(formMode === "create" ? form.name : selectedCompany?.name ?? "")}
              </div>
              <div>
                <h2>{formMode === "create" ? "Create company" : selectedCompany?.name ?? "Company details"}</h2>
                <p>{formMode === "create" ? "Add a supported Tele2 company record." : selectedCompany?.organizationNumber}</p>
              </div>
            </div>
            <div className="company-actions">
              <Badge tone={getCompanyStatusTone(form.status)}>{form.status}</Badge>
              <Button disabled={isSaving} onClick={() => void saveCompany()} variant="primary">
                {formMode === "create" ? <Plus size={16} aria-hidden="true" /> : <Save size={16} aria-hidden="true" />}
                {isSaving ? "Saving" : formMode === "create" ? "Create" : "Save"}
              </Button>
            </div>
          </div>

          <div className="company-form-grid">
            <CompanyField label="Company name" value={form.name} onChange={(value) => updateField("name", value)} />
            <CompanyField label="Organization number" value={form.organizationNumber} onChange={(value) => updateField("organizationNumber", value)} />
            <CompanyField label="City" value={form.city} onChange={(value) => updateField("city", value)} />
            <CompanyField label="Industry" value={form.industry} onChange={(value) => updateField("industry", value)} />
            <CompanyField label="Description" value={form.description} onChange={(value) => updateField("description", value)} />
            <CompanyField label="Contact email" type="email" value={form.contactEmail} onChange={(value) => updateField("contactEmail", value)} />
            <CompanyField label="Phone number" value={form.phoneNumber} onChange={(value) => updateField("phoneNumber", value)} />
            <label className="company-field">
              <span>Status</span>
              <select
                onChange={(event) => updateField("status", event.target.value as Company["status"])}
                value={form.status}
              >
                <option value="lead">Lead</option>
                <option value="onboarding">Onboarding</option>
                <option value="active">Active</option>
                <option value="paused">Paused</option>
              </select>
            </label>
          </div>

          {feedback ? (
            <div className={`company-feedback company-feedback-${feedback.tone}`}>
              {feedback.text}
            </div>
          ) : null}
        </div>

        <div className="company-contact-grid">
          <InfoTile icon={<MapPin size={16} />} label="Location" value={form.city || "Not set"} />
          <InfoTile icon={<Mail size={16} />} label="Email" value={form.contactEmail || "Not set"} />
          <InfoTile icon={<Phone size={16} />} label="Phone" value={form.phoneNumber || "Not set"} />
        </div>

        <section className="linked-agents-panel">
          <div className="panel-head">
            <div>
              <h2>Linked Agents</h2>
              <p>Agents are read from supported company-scoped Tele2 data.</p>
            </div>
          </div>
          <div className="linked-agent-grid">
            {formMode === "create" ? (
              <StateBlock state="empty" title="No linked agents yet" body="Create the company before agent links are available." />
            ) : selectedAgents.length ? (
              selectedAgents.map((agent) => (
                <article className="linked-agent-card" key={agent.id}>
                  <div>
                    <Bot size={18} aria-hidden="true" />
                    <div>
                      <strong>{agent.name}</strong>
                      <p>{agent.voice}</p>
                    </div>
                  </div>
                  <div className="linked-agent-meta">
                    <Badge tone={agent.status === "active" ? "success" : "warning"}>{agent.status}</Badge>
                    <span>{agent.phoneNumber}</span>
                  </div>
                </article>
              ))
            ) : (
              <StateBlock state="empty" title="No linked agents" body="This company does not have Tele2 agents yet." />
            )}
          </div>
        </section>
      </section>
    </div>
  );
}

function TemplatesContent() {
  const [snapshot, setSnapshot] = useState<TemplateSnapshot>({
    status: "loading",
  });
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    let isActive = true;

    partnerApiClient.getTemplates().then((result) => {
      if (isActive) {
        const partnerTemplates = (result.data ?? []).filter(
          (template) => template.source === "partner",
        );

        setSnapshot({
          status: "ready",
          templates: partnerTemplates,
          error: result.error,
        });
      }
    });

    return () => {
      isActive = false;
    };
  }, []);

  const templates = useMemo(
    () => (snapshot.status === "ready" ? snapshot.templates : []),
    [snapshot],
  );
  const filteredTemplates = useMemo(
    () =>
      templates.filter((template) =>
        [template.name, template.description, template.locale, template.source]
          .join(" ")
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
      ),
    [query, templates],
  );
  const selectedTemplate =
    filteredTemplates.find((template) => template.id === selectedId) ??
    filteredTemplates[0] ??
    templates[0] ??
    null;

  useEffect(() => {
    if (!selectedId && templates[0]) {
      setSelectedId(templates[0].id);
    }
  }, [selectedId, templates]);

  return (
    <div className="templates-shell">
      <section className="templates-main">
        <div className="templates-toolbar">
          <div>
            <h2>Agent Templates</h2>
            <p>Browse supported Tele2 templates and inspect required setup.</p>
          </div>
          <div className="templates-controls">
            <label className="search-field">
              <Search size={17} aria-hidden="true" />
              <input
                aria-label="Search templates"
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search templates..."
                type="search"
                value={query}
              />
            </label>
            <Button variant="primary" demoOnly>
              <Plus size={16} aria-hidden="true" />
              New Template
            </Button>
          </div>
        </div>

        <div className="table-wrap templates-table">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Source</th>
                <th>Language</th>
                <th>Required Fields</th>
                <th>Last Updated</th>
              </tr>
            </thead>
            <tbody>
              {snapshot.status === "loading" ? (
                <tr>
                  <td colSpan={5}>Loading templates...</td>
                </tr>
              ) : filteredTemplates.length ? (
                filteredTemplates.map((template) => (
                  <tr
                    className={template.id === selectedTemplate?.id ? "selected" : ""}
                    key={template.id}
                    onClick={() => setSelectedId(template.id)}
                  >
                    <td>
                      <ActivityLabel icon={<FileText size={16} />} label={template.name} />
                    </td>
                    <td>
                      <Badge tone={template.source === "partner" ? "info" : "neutral"}>
                        {template.source}
                      </Badge>
                    </td>
                    <td>{formatLocale(template.locale)}</td>
                    <td>{countRequiredFields(template)} fields</td>
                    <td>{formatDate(template.updatedAt)}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5}>No templates match this search.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {snapshot.status === "ready" && snapshot.error ? (
          <StateBlock
            state="error"
            title="Template request failed"
            body={snapshot.error.message}
          />
        ) : null}
      </section>

      <TemplateDetail template={selectedTemplate} />
    </div>
  );
}

function TemplateDetail({ template }: { template: ReceptionistTemplate | null }) {
  if (!template) {
    return (
      <aside className="template-detail">
        <StateBlock
          state="empty"
          title="No template selected"
          body="Choose a template from the catalog to inspect requirements."
        />
      </aside>
    );
  }

  return (
    <aside className="template-detail">
      <div className="template-detail-head">
        <div className="detail-badges">
          <Badge tone={template.source === "partner" ? "info" : "neutral"}>
            {template.source} template
          </Badge>
          <Badge tone={template.status === "active" ? "success" : "warning"}>
            {template.status}
          </Badge>
        </div>
        <button type="button" aria-label="Close template detail">
          <X size={20} aria-hidden="true" />
        </button>
      </div>

      <div className="template-summary">
        <h2>{template.name}</h2>
        <p>{template.description}</p>
        <div className="template-tags">
          {template.recommendedFor.map((item) => (
            <span key={item}>{item}</span>
          ))}
        </div>
      </div>

      <div className="requirement-groups">
        {template.requirements.map((group) => (
          <section className="requirement-group" key={group.id}>
            <h3>
              <Tag size={16} aria-hidden="true" />
              {group.title}
            </h3>
            <div className="requirement-list">
              {group.items.map((item) => (
                <article className="requirement-card" key={item.key}>
                  <div>
                    <strong>{item.key}</strong>
                    <p>{item.description}</p>
                  </div>
                  <div className="requirement-meta">
                    <Badge tone={item.required ? "error" : "neutral"}>
                      {item.required ? "Required" : "Optional"}
                    </Badge>
                    <Badge tone={item.source === "partner" ? "info" : "neutral"}>
                      {item.source}
                    </Badge>
                  </div>
                </article>
              ))}
            </div>
          </section>
        ))}
      </div>

      <section className="requirement-group">
        <h3>
          <Radio size={16} aria-hidden="true" />
          Voice Configuration
        </h3>
        <article className="voice-card">
          <div className="voice-avatar">{template.voice.name.slice(0, 1)}</div>
          <div>
            <strong>{template.voice.name}</strong>
            <p>
              {template.voice.provider} - {template.voice.locale}
            </p>
          </div>
        </article>
      </section>

      <section className="requirement-group">
        <h3>
          <Plug size={16} aria-hidden="true" />
          Integrations
        </h3>
        <div className="requirement-list">
          {template.integrations.length ? (
            template.integrations.map((integration) => (
              <article className="integration-card" key={integration.id}>
                <div>
                  <strong>{integration.name}</strong>
                  <p>{integration.description}</p>
                </div>
                <Badge tone={integration.configured ? "success" : "neutral"}>
                  {integration.configured ? "Configured" : "Not configured"}
                </Badge>
              </article>
            ))
          ) : (
            <p>No integrations configured in this template.</p>
          )}
        </div>
      </section>

      <div className="template-actions">
        <Button demoOnly>Duplicate</Button>
        <Button variant="primary" demoOnly>Deploy Template</Button>
      </div>
    </aside>
  );
}

function countRequiredFields(template: ReceptionistTemplate): number {
  return template.requirements.reduce(
    (total, group) => total + group.items.filter((item) => item.required).length,
    0,
  );
}

function formatLocale(locale: ReceptionistTemplate["locale"]): string {
  return locale === "sv-SE" ? "Swedish" : "English";
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "2-digit",
    year: "numeric",
  }).format(new Date(value));
}

async function loadAgentsSnapshot(): Promise<AgentsSnapshot> {
  const [companiesResult, templatesResult, integrationsResult] = await Promise.all([
    partnerApiClient.getCompanies(),
    partnerApiClient.getTemplates(),
    partnerApiClient.getIntegrations(),
  ]);
  const companies = companiesResult.data ?? [];
  const agentResults = await Promise.all(
    companies.map((company) => partnerApiClient.getAgents(company.id)),
  );
  const errors = [
    companiesResult.error,
    templatesResult.error,
    integrationsResult.error,
    ...agentResults.map((result) => result.error),
  ].filter(Boolean) as ApiError[];

  return {
    status: "ready",
    companies,
    templates: templatesResult.data ?? [],
    integrations: integrationsResult.data ?? [],
    agents: agentResults.flatMap((result) => result.data ?? []),
    errors,
  };
}

function agentsSnapshotFromUnhandledError(error: unknown): AgentsSnapshot {
  return {
    status: "ready",
    companies: [],
    templates: [],
    integrations: [],
    agents: [],
    errors: [
      {
        code: "network_error",
        message: error instanceof Error ? error.message : "Unexpected agent loading error.",
        details: error,
      },
    ],
  };
}

function getAgentStatusTone(
  status: Agent["status"],
): "success" | "warning" | "error" | "info" | "neutral" {
  if (status === "active") {
    return "success";
  }

  if (status === "provisioning") {
    return "info";
  }

  if (status === "paused") {
    return "warning";
  }

  return "neutral";
}

function formatAgentAccess(agent: Agent): string {
  if (agent.phoneNumber) {
    return agent.phoneNumber;
  }

  if (agent.access.type === "sip") {
    return "SIP returned by API";
  }

  if (agent.access.type === "byoc") {
    return "BYOC returned by API";
  }

  if (agent.access.type === "phone_number") {
    return "Phone number returned by API";
  }

  return "No live phone/SIP provisioning";
}

function formatAgentToolConfiguration(agent: Agent): string {
  const transferCount = agent.toolConfiguration?.transferContacts.length ?? 0;
  const emailCount = agent.toolConfiguration?.emailContacts.length ?? 0;

  return [
    transferCount ? `Överföra samtal (${transferCount})` : "",
    emailCount ? `Skicka mail (${emailCount})` : "",
  ].filter(Boolean).join(", ");
}

function getAgentToolSearchText(agent: Agent): string {
  const toolConfiguration = agent.toolConfiguration;

  if (!toolConfiguration) {
    return "";
  }

  return [
    ...toolConfiguration.transferContacts.flatMap((contact) => [
      contact.name,
      contact.phoneNumber,
      contact.scenario,
    ]),
    ...toolConfiguration.emailContacts.flatMap((contact) => [
      contact.name,
      contact.email,
      contact.scenario,
    ]),
  ].join(" ");
}

function getAgentInitial(value: string): string {
  return value.trim()[0]?.toUpperCase() ?? "A";
}

function AgentsContent() {
  const [snapshot, setSnapshot] = useState<AgentsSnapshot>({ status: "loading" });
  const [query, setQuery] = useState("");
  const [companyFilter, setCompanyFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<Agent["status"] | "all">("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    let isActive = true;

    loadAgentsSnapshot()
      .then((nextSnapshot) => {
        if (isActive) {
          setSnapshot(nextSnapshot);
          setSelectedId(nextSnapshot.status === "ready" ? nextSnapshot.agents[0]?.id ?? null : null);
        }
      })
      .catch((error) => {
        if (isActive) {
          const nextSnapshot = agentsSnapshotFromUnhandledError(error);
          setSnapshot(nextSnapshot);
          setSelectedId(null);
        }
      });

    return () => {
      isActive = false;
    };
  }, []);

  const agents = snapshot.status === "ready" ? snapshot.agents : emptyAgents;
  const companies = snapshot.status === "ready" ? snapshot.companies : emptyCompanies;
  const templates = snapshot.status === "ready" ? snapshot.templates : emptyTemplates;
  const integrations = snapshot.status === "ready" ? snapshot.integrations : emptyIntegrations;
  const companyById = useMemo(
    () => new Map(companies.map((company) => [company.id, company])),
    [companies],
  );
  const templateById = useMemo(
    () => new Map(templates.map((template) => [template.id, template])),
    [templates],
  );
  const integrationById = useMemo(
    () => new Map(integrations.map((integration) => [integration.id, integration])),
    [integrations],
  );
  const filteredAgents = useMemo(
    () =>
      agents.filter((agent) => {
        const company = companyById.get(agent.companyId);
        const template = templateById.get(agent.templateId);
        const matchesQuery = [
          agent.id,
          agent.elevenLabsAgentId,
          agent.name,
          agent.voice,
          agent.status,
          agent.phoneNumber,
          agent.access.type,
          company?.name,
          template?.name,
          agent.integrations.map((id) => integrationById.get(id)?.provider ?? id).join(" "),
          getAgentToolSearchText(agent),
        ]
          .join(" ")
          .toLowerCase()
          .includes(query.trim().toLowerCase());

        return (
          matchesQuery &&
          (companyFilter === "all" || agent.companyId === companyFilter) &&
          (statusFilter === "all" || agent.status === statusFilter)
        );
      }),
    [agents, companyById, companyFilter, integrationById, query, statusFilter, templateById],
  );
  const selectedAgent =
    filteredAgents.find((agent) => agent.id === selectedId) ?? filteredAgents[0] ?? null;
  const selectedCompany = selectedAgent ? companyById.get(selectedAgent.companyId) : null;
  const selectedTemplate = selectedAgent ? templateById.get(selectedAgent.templateId) : null;
  const selectedIntegrations =
    selectedAgent?.integrations.map((id) => integrationById.get(id)?.provider ?? id) ?? [];

  return (
    <div className="agents-shell">
      <section className="agents-main-panel">
        <div className="agents-toolbar">
          <label className="search-field agents-search">
            <Search size={17} aria-hidden="true" />
            <input
              aria-label="Search agents"
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search agents..."
              type="search"
              value={query}
            />
          </label>
          <select
            aria-label="Filter by company"
            onChange={(event) => setCompanyFilter(event.target.value)}
            value={companyFilter}
          >
            <option value="all">All companies</option>
            {companies.map((company) => (
              <option key={company.id} value={company.id}>{company.name}</option>
            ))}
          </select>
          <select
            aria-label="Filter by status"
            onChange={(event) => setStatusFilter(event.target.value as Agent["status"] | "all")}
            value={statusFilter}
          >
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="provisioning">Provisioning</option>
            <option value="draft">Draft</option>
            <option value="paused">Paused</option>
          </select>
          <Button variant="primary" demoOnly>
            <Plus size={16} aria-hidden="true" />
            New Agent
          </Button>
        </div>

        {snapshot.status === "loading" ? (
          <StateBlock state="loading" title="Loading agents" body="Fetching company-scoped Tele2 agents." />
        ) : snapshot.errors.length ? (
          <StateBlock state="error" title="Agent request issue" body={snapshot.errors[0]?.message ?? "Tele2 agent data could not be loaded."} />
        ) : null}

        <div className="agents-table-wrap">
          {snapshot.status === "loading" ? null : filteredAgents.length ? (
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Company</th>
                  <th>Template</th>
                  <th>Status</th>
                  <th>Phone/SIP</th>
                  <th>Integrations</th>
                  <th>Tools</th>
                </tr>
              </thead>
              <tbody>
                {filteredAgents.map((agent) => (
                  <tr
                    className={agent.id === selectedAgent?.id ? "selected" : ""}
                    key={agent.id}
                    onClick={() => setSelectedId(agent.id)}
                  >
                    <td>
                      <span className="agent-name-cell">
                        <i>{getAgentInitial(agent.name)}</i>
                        <strong>{agent.name}</strong>
                      </span>
                    </td>
                    <td>{companyById.get(agent.companyId)?.name ?? agent.companyId}</td>
                    <td>{templateById.get(agent.templateId)?.name ?? agent.templateId}</td>
                    <td><Badge tone={getAgentStatusTone(agent.status)}>{agent.status}</Badge></td>
                    <td>{formatAgentAccess(agent)}</td>
                    <td>{agent.integrations.length || "None"}</td>
                    <td>{formatAgentToolConfiguration(agent) || "None"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <StateBlock state="empty" title="No matching agents" body="Adjust search or filters to inspect another Tele2 agent." />
          )}
        </div>
      </section>

      <aside className="agent-detail-panel">
        {selectedAgent ? (
          <>
            <div className="agent-detail-head">
              <button type="button" aria-label="Close agent details" disabled>
                <X size={18} aria-hidden="true" />
              </button>
              <div className="agent-detail-title">
                <div className="agent-avatar">{getAgentInitial(selectedAgent.name)}</div>
                <div>
                  <h2>{selectedAgent.name}</h2>
                  <p>{selectedCompany?.name ?? selectedAgent.companyId}</p>
                </div>
              </div>
              <div className="agent-actions">
                <Button demoOnly>Edit Agent</Button>
                <Button demoOnly>Test Call</Button>
              </div>
            </div>

            <section className="agent-detail-section">
              <h3>Identifiers</h3>
              <dl className="agent-detail-grid">
                <div><dt>Agent ID</dt><dd>{selectedAgent.id}</dd></div>
                <div><dt>ElevenLabs ID</dt><dd>{selectedAgent.elevenLabsAgentId ?? "Not returned"}</dd></div>
                <div><dt>Company ID</dt><dd>{selectedAgent.companyId}</dd></div>
                <div><dt>Template ID</dt><dd>{selectedAgent.templateId}</dd></div>
              </dl>
            </section>

            <section className="agent-detail-section">
              <h3>Configuration</h3>
              <dl className="agent-detail-grid">
                <div><dt>Status</dt><dd><Badge tone={getAgentStatusTone(selectedAgent.status)}>{selectedAgent.status}</Badge></dd></div>
                <div><dt>Company</dt><dd>{selectedCompany?.name ?? "Unknown"}</dd></div>
                <div><dt>Template</dt><dd>{selectedTemplate?.name ?? "Unknown"}</dd></div>
                <div><dt>Voice</dt><dd>{selectedAgent.voice}</dd></div>
                <div><dt>Phone/SIP access</dt><dd>{formatAgentAccess(selectedAgent)}</dd></div>
                <div><dt>Access type</dt><dd>{selectedAgent.access.type}</dd></div>
              </dl>
            </section>

            <section className="agent-detail-section">
              <h3>Integrations</h3>
              <div className="agent-integration-list">
                {selectedIntegrations.length ? (
                  selectedIntegrations.map((integration) => (
                    <span key={integration}>
                      <Plug size={14} aria-hidden="true" />
                      {integration}
                    </span>
                  ))
                ) : (
                  <p>No integrations returned for this agent.</p>
                )}
              </div>
            </section>

            <section className="agent-detail-section">
              <h3>Åtaganden/verktyg</h3>
              {selectedAgent.toolConfiguration &&
              (selectedAgent.toolConfiguration.transferContacts.length ||
                selectedAgent.toolConfiguration.emailContacts.length) ? (
                <div className="agent-tool-detail">
                  {selectedAgent.toolConfiguration.transferContacts.length ? (
                    <div>
                      <strong>Överföra samtal</strong>
                      {selectedAgent.toolConfiguration.transferContacts.map((contact) => (
                        <p key={contact.id}>
                          {contact.name} - {contact.phoneNumber} - {contact.scenario}
                        </p>
                      ))}
                    </div>
                  ) : null}
                  {selectedAgent.toolConfiguration.emailContacts.length ? (
                    <div>
                      <strong>Skicka mail</strong>
                      {selectedAgent.toolConfiguration.emailContacts.map((contact) => (
                        <p key={contact.id}>
                          {contact.name} - {contact.email} - {contact.scenario}
                        </p>
                      ))}
                    </div>
                  ) : null}
                </div>
              ) : (
                <p>No tool commitments returned for this agent.</p>
              )}
            </section>

            <section className="agent-detail-section">
              <h3>Timestamps</h3>
              <dl className="agent-detail-grid">
                <div><dt>Created</dt><dd>{formatDate(selectedAgent.createdAt)}</dd></div>
                <div><dt>Relative</dt><dd>{formatRelativeDate(selectedAgent.createdAt)}</dd></div>
              </dl>
            </section>
          </>
        ) : (
          <StateBlock state="empty" title="No agent selected" body="Select an agent row to inspect returned Tele2 fields." />
        )}
      </aside>
    </div>
  );
}

function OverviewContent() {
  const [snapshot, setSnapshot] = useState<OverviewSnapshot>({
    status: "loading",
  });

  useEffect(() => {
    let isActive = true;

    loadOverviewSnapshot()
      .then((nextSnapshot) => {
        if (isActive) {
          setSnapshot(nextSnapshot);
        }
      })
      .catch((error) => {
        if (isActive) {
          setSnapshot(snapshotFromUnhandledError(error));
        }
      });

    return () => {
      isActive = false;
    };
  }, []);

  const metrics = useMemo(() => getOverviewMetrics(snapshot), [snapshot]);
  const connection = getConnectionState(snapshot);
  const recentActivity = getRecentActivity(snapshot);

  return (
    <div className="dashboard-stack">
      <section className="connection-grid">
        <StateBlock
          state={connection.state}
          title={connection.title}
          body={connection.body}
        />
        <div className="status-strip">
          <Badge tone={connection.badgeTone}>{connection.badge}</Badge>
          <span>{connection.endpoint}</span>
        </div>
      </section>

      <section className="stats-grid">
        <StatCard label="Templates" value={metrics.templates} delta={metrics.templateDelta} icon={<FileText size={18} />} />
        <StatCard label="Companies" value={metrics.companies} delta={metrics.companyDelta} icon={<Building2 size={18} />} />
        <StatCard label="Agents" value={metrics.agents} delta={metrics.agentDelta} icon={<Bot size={18} />} featured />
        <StatCard label="Integrations" value={metrics.integrations} delta={metrics.integrationDelta} icon={<Plug size={18} />} />
        <StatCard label="API Usage" value={metrics.usage} delta={metrics.usageDelta} icon={<CreditCard size={18} />} progress={metrics.usageProgress} />
      </section>

      <section className="panel">
        <div className="panel-head">
          <div>
            <h2>Agent Provisioning Flow</h2>
            <p>Standard automated sequence for new deployments.</p>
          </div>
        </div>
        <ol className="flow">
          {["Templates", "Company", "Requirements", "Agent Created", "Usage"].map((step, index) => (
            <li key={step} className={index === 3 ? "current" : ""}>
              <span>{index + 1}</span>
              <strong>{step}</strong>
            </li>
          ))}
        </ol>
      </section>

      <section className="panel panel-table">
        <div className="panel-head">
          <h2>Recent Activity</h2>
          <Button variant="tertiary" demoOnly>View All Logs</Button>
        </div>
        <DataTable
          columns={["Event", "Resource", "Status", "Timestamp"]}
          rows={recentActivity}
        />
      </section>
    </div>
  );
}

type OverviewSnapshot =
  | { status: "loading" }
  | {
      status: "ready";
      templates: ReceptionistTemplate[];
      companies: Company[];
      agents: Agent[];
      billing: BillingSummary | null;
      integrations: Integration[];
      errors: ApiError[];
    };

function snapshotFromUnhandledError(error: unknown): OverviewSnapshot {
  return {
    status: "ready",
    templates: [],
    companies: [],
    agents: [],
    billing: null,
    integrations: [],
    errors: [
      {
        code: "network_error",
        message: error instanceof Error ? error.message : "Unexpected overview loading error.",
        details: error,
      },
    ],
  };
}

async function loadOverviewSnapshot(): Promise<OverviewSnapshot> {
  const [templates, companies, billing, integrations] = await Promise.all([
    partnerApiClient.getTemplates(),
    partnerApiClient.getCompanies(),
    partnerApiClient.getBilling(),
    partnerApiClient.getIntegrations(),
  ]);

  const errors = [templates.error, companies.error, billing.error, integrations.error].filter(
    Boolean,
  ) as ApiError[];

  const agentResults = await Promise.all(
    (companies.data ?? []).map((company) => partnerApiClient.getAgents(company.id)),
  );

  errors.push(...(agentResults.map((result) => result.error).filter(Boolean) as ApiError[]));

  return {
    status: "ready",
    templates: templates.data ?? [],
    companies: companies.data ?? [],
    agents: agentResults.flatMap((result) => result.data ?? []),
    billing: billing.data,
    integrations: integrations.data ?? [],
    errors,
  };
}

function getOverviewMetrics(snapshot: OverviewSnapshot) {
  if (snapshot.status === "loading") {
    return {
      templates: "-",
      templateDelta: "Loading",
      companies: "-",
      companyDelta: "Loading",
      agents: "-",
      agentDelta: "Loading",
      integrations: "-",
      integrationDelta: "Loading",
      usage: "-",
      usageDelta: "Loading",
      usageProgress: 0,
    };
  }

  const activeAgents = snapshot.agents.filter((agent) => agent.status === "active").length;
  const connectedIntegrations = snapshot.integrations.filter(
    (integration) => integration.status === "connected",
  ).length;
  const usagePercent = snapshot.billing && snapshot.billing.includedMinutes > 0
    ? Math.round((snapshot.billing.usedMinutes / snapshot.billing.includedMinutes) * 100)
    : 0;

  return {
    templates: String(snapshot.templates.length),
    templateDelta: "Catalog ready",
    companies: String(snapshot.companies.length),
    companyDelta: "Partner accounts",
    agents: String(snapshot.agents.length),
    agentDelta: `${activeAgents} active`,
    integrations: String(snapshot.integrations.length),
    integrationDelta: `${connectedIntegrations} connected`,
    usage: snapshot.billing ? `${usagePercent}%` : "N/A",
    usageDelta: snapshot.billing ? "of included minutes" : "Demo-only",
    usageProgress: usagePercent,
  };
}

function getConnectionState(snapshot: OverviewSnapshot): {
  state: "loading" | "empty" | "error";
  title: string;
  body: string;
  badge: string;
  badgeTone: "success" | "warning" | "error" | "info" | "neutral";
  endpoint: string;
} {
  if (snapshot.status === "loading") {
    return {
      state: "loading",
      title: "Checking Tele2 data",
      body: "Loading templates, companies, agents, billing, and integrations.",
      badge: "Checking",
      badgeTone: "info",
      endpoint: "Tele2 client",
    };
  }

  if (voculisConfig.mode === "fixture") {
    const missing = [
      !voculisConfig.apiBaseUrl ? "base URL" : null,
      !voculisConfig.apiKey ? "API key" : null,
    ].filter(Boolean);

    return {
      state: "empty",
      title: "Fixture mode active",
      body: missing.length
        ? `Live mode is disabled because ${missing.join(" and ")} is missing.`
        : "Fixture records are powering the demo dashboard.",
      badge: "Fixture",
      badgeTone: "info",
      endpoint: "Local fixture dataset",
    };
  }

  if (snapshot.errors.length) {
    return {
      state: "error",
      title: "Live connection issue",
      body: snapshot.errors[0]?.message ?? "Tele2 data could not be loaded.",
      badge: "Live error",
      badgeTone: "error",
      endpoint: voculisConfig.apiBaseUrl ?? "Tele2",
    };
  }

  return {
    state: "empty",
    title: "Live Tele2 connected",
    body: "Overview metrics are loaded from supported Tele2 endpoints.",
    badge: "Live connected",
    badgeTone: "success",
    endpoint: voculisConfig.apiBaseUrl ?? "Tele2",
  };
}

function getRecentActivity(snapshot: OverviewSnapshot): Array<Array<ReactNode>> {
  if (snapshot.status === "loading") {
    return [["Loading Tele2 events", "Overview", <Badge tone="info">Loading</Badge>, "Now"]];
  }

  if (snapshot.errors.length) {
    return [
      [
        "Tele2 request failed",
        snapshot.errors[0]?.code ?? "Connection",
        <Badge tone="error">Error</Badge>,
        "Now",
      ],
    ];
  }

  const latestAgent = snapshot.agents[0];
  const latestCompany = snapshot.companies[0];
  const connectedIntegration = snapshot.integrations.find(
    (integration) => integration.status === "connected",
  );

  return [
    [
      <ActivityLabel icon={<Bot size={16} />} label={latestAgent ? `Agent '${latestAgent.name}' created` : "Agent inventory loaded"} />,
      latestCompany?.name ?? "Partner account",
      <Badge tone="success">Success</Badge>,
      latestAgent ? formatRelativeDate(latestAgent.createdAt) : "Now",
    ],
    [
      <ActivityLabel icon={<ShieldCheck size={16} />} label="Requirements checked" />,
      latestCompany?.name ?? "Company profile",
      <Badge tone="success">Ready</Badge>,
      "Fixture sync",
    ],
    [
      <ActivityLabel icon={<Plug size={16} />} label={connectedIntegration ? `${connectedIntegration.provider} connected` : "Integration status reviewed"} />,
      connectedIntegration?.category ?? "Integrations",
      <Badge tone={connectedIntegration ? "success" : "warning"}>
        {connectedIntegration ? "Connected" : "Attention"}
      </Badge>,
      connectedIntegration?.connectedAt ? formatRelativeDate(connectedIntegration.connectedAt) : "Now",
    ],
    [
      <ActivityLabel icon={<CreditCard size={16} />} label="Usage minutes updated" />,
      snapshot.billing?.plan ?? "Billing",
      <Badge tone={snapshot.billing ? "success" : "neutral"}>
        {snapshot.billing ? "Updated" : "Demo-only"}
      </Badge>,
      snapshot.billing?.renewalDate ?? "Fixture",
    ],
  ];
}

function ActivityLabel({ icon, label }: { icon: ReactNode; label: string }) {
  return (
    <span className="activity-label">
      {icon}
      {label}
    </span>
  );
}

function getDemoOnlyActions(route: DashboardRoute): string[] {
  if (route.path === "/integrations") {
    return ["Add New Endpoint", "Save Integration Config"];
  }

  if (route.path === "/billing-settings") {
    return ["Rotate API Key", "Export CSV"];
  }

  if (route.path === "/settings") {
    return ["Delete Company", "Delete Agent"];
  }

  return ["Unsupported Mutation"];
}

function formatRelativeDate(value: string): string {
  const timestamp = new Date(value).getTime();

  if (Number.isNaN(timestamp)) {
    return value;
  }

  const days = Math.max(0, Math.round((Date.now() - timestamp) / 86_400_000));

  if (days === 0) {
    return "Today";
  }

  return `${days}d ago`;
}

function isFilled(value: string): boolean {
  return value.trim().length > 0;
}

function isValidTransferPhone(phoneNumber: string): boolean {
  return SWEDISH_MOBILE_PHONE_REGEX.test(phoneNumber.trim());
}

function isValidEmailAddress(email: string): boolean {
  return EMAIL_REGEX.test(email.trim());
}

function isValidTransferContact(contact: TransferContact): boolean {
  return (
    isFilled(contact.name) &&
    isValidTransferPhone(contact.phoneNumber) &&
    isFilled(contact.scenario)
  );
}

function isValidEmailContact(contact: EmailContact): boolean {
  return (
    isFilled(contact.name) &&
    isValidEmailAddress(contact.email) &&
    isFilled(contact.scenario)
  );
}

function normalizeTransferContact(contact: TransferContact): TransferContact {
  return {
    ...contact,
    name: contact.name.trim(),
    phoneNumber: contact.phoneNumber.trim(),
    scenario: contact.scenario.trim(),
  };
}

function normalizeEmailContact(contact: EmailContact): EmailContact {
  return {
    ...contact,
    name: contact.name.trim(),
    email: contact.email.trim(),
    scenario: contact.scenario.trim(),
  };
}

function createTransferContact(): TransferContact {
  return {
    id: `transfer-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    name: "",
    phoneNumber: "",
    scenario: "",
  };
}

function createEmailContact(): EmailContact {
  return {
    id: `email-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    name: "",
    email: "",
    scenario: "",
  };
}

function hasEnabledTool(form: AgentBuilderForm, toolId: AgentToolId): boolean {
  return form.enabledToolIds.includes(toolId);
}

function getTransferToolValidationMessage(form: AgentBuilderForm): string | null {
  if (!form.transferContacts.length) {
    return "Lägg till minst en person för Överföra samtal.";
  }

  if (!form.transferContacts.every(isValidTransferContact)) {
    return "Fyll i namn, telefonnummer i formatet +467xxxxxxxx och scenario för varje person som kan få ett samtal.";
  }

  return null;
}

function getEmailToolValidationMessage(form: AgentBuilderForm): string | null {
  if (!form.emailContacts.length) {
    return "Lägg till minst en mottagare för Skicka mail.";
  }

  if (!form.emailContacts.every(isValidEmailContact)) {
    return "Fyll i namn, giltig e-postadress och scenario för varje mottagare som kan få mail.";
  }

  return null;
}

function getToolValidationMessage(form: AgentBuilderForm): string | null {
  if (hasEnabledTool(form, TOOL_IDS.transferCall)) {
    const transferMessage = getTransferToolValidationMessage(form);

    if (transferMessage) {
      return transferMessage;
    }
  }

  if (hasEnabledTool(form, TOOL_IDS.sendEmail)) {
    const emailMessage = getEmailToolValidationMessage(form);

    if (emailMessage) {
      return emailMessage;
    }
  }

  return null;
}

function getSelectedToolConfiguration(form: AgentBuilderForm) {
  return {
    transferContacts: hasEnabledTool(form, TOOL_IDS.transferCall)
      ? form.transferContacts.map(normalizeTransferContact)
      : [],
    emailContacts: hasEnabledTool(form, TOOL_IDS.sendEmail)
      ? form.emailContacts.map(normalizeEmailContact)
      : [],
  };
}

function getToolInstructionSummary(form: AgentBuilderForm): string {
  const toolConfiguration = getSelectedToolConfiguration(form);
  const lines: string[] = [];

  if (toolConfiguration.transferContacts.length) {
    lines.push("Överföra samtal:");
    toolConfiguration.transferContacts.forEach((contact) => {
      lines.push(`- ${contact.name}, ${contact.phoneNumber}. Scenario: ${contact.scenario}`);
    });
  }

  if (toolConfiguration.emailContacts.length) {
    lines.push("Skicka mail:");
    toolConfiguration.emailContacts.forEach((contact) => {
      lines.push(`- ${contact.name}, ${contact.email}. Scenario: ${contact.scenario}`);
    });
  }

  return lines.join("\n");
}

function getBuilderWorkflows(form: AgentBuilderForm): string {
  const toolSummary = getToolInstructionSummary(form);

  return [
    `Business hours: ${form.businessHours}. Fallback number: ${form.fallbackNumber}.`,
    toolSummary ? `Åtaganden/verktyg:\n${toolSummary}` : "",
  ]
    .filter(Boolean)
    .join("\n\n");
}

function AgentBuilderContent() {
  const [snapshot, setSnapshot] = useState<AgentBuilderSnapshot>({ status: "loading" });
  const [step, setStep] = useState<BuilderStep>("template");
  const [form, setForm] = useState<AgentBuilderForm>({
    templateId: "",
    companyId: "",
    companyMode: "existing",
    company: { ...emptyCompanyForm, status: "onboarding" },
    agentName: "Reception Assistant",
    voice: "",
    voiceId: "",
    mainLanguageId: "sv",
    additionalLanguageIds: [],
    businessHours: "Mon-Fri 08:00-17:00",
    fallbackNumber: "",
    greetingScript: "Hej, du har kommit till receptionen. Hur kan jag hjalpa dig?",
    handoffInstructions: "Collect name, phone number, reason for calling, and preferred callback time.",
    intakeSource: "Manual intake only",
    integrationIds: [],
    enabledToolIds: [],
    transferContacts: [],
    emailContacts: [],
  });
  const [requirements, setRequirements] = useState<RequirementSummary | null>(null);
  const [feedback, setFeedback] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const [createdAgent, setCreatedAgent] = useState<Agent | null>(null);
  const [transferToolTest, setTransferToolTest] = useState<ToolTestFeedback | null>(null);
  const [emailToolTest, setEmailToolTest] = useState<ToolTestFeedback | null>(null);
  const [isChecking, setIsChecking] = useState(false);
  const [isCreating, setIsCreating] = useState(false);

  useEffect(() => {
    let isActive = true;

    Promise.all([
      partnerApiClient.getTemplates(),
      partnerApiClient.getCompanies(),
      partnerApiClient.getIntegrations(),
      partnerApiClient.getVoices(),
      partnerApiClient.getLanguages(),
    ]).then(([templatesResult, companiesResult, integrationsResult, voicesResult, languagesResult]) => {
      if (!isActive) {
        return;
      }

      const templates = (templatesResult.data ?? []).filter(
        (template) => template.source === "partner",
      );
      const companies = companiesResult.data ?? [];
      const integrations = integrationsResult.data ?? [];
      const voices = voicesResult.data ?? [];
      const languages = languagesResult.data ?? [];
      const firstTemplate = templates[0];
      const firstCompany = companies[0];
      const firstVoice = getTemplateVoiceChoice(firstTemplate, voices);
      const firstLanguage = languages[0];

      setSnapshot({
        status: "ready",
        templates,
        companies,
        integrations,
        voices,
        languages,
        errors: [
          templatesResult.error,
          companiesResult.error,
          integrationsResult.error,
          voicesResult.error,
          languagesResult.error,
        ].filter(Boolean) as ApiError[],
      });
      setForm((current) => ({
        ...current,
        templateId: current.templateId || firstTemplate?.id || "",
        companyId: current.companyId || firstCompany?.id || "",
        voice: current.voice || firstVoice?.name || "",
        voiceId: current.voiceId || firstVoice?.id || "",
        mainLanguageId: current.mainLanguageId || firstLanguage?.id || "sv",
        fallbackNumber: current.fallbackNumber || firstCompany?.phoneNumber || "",
      }));
    });

    return () => {
      isActive = false;
    };
  }, []);

  const templates = snapshot.status === "ready" ? snapshot.templates : [];
  const companies = snapshot.status === "ready" ? snapshot.companies : [];
  const integrations = snapshot.status === "ready" ? snapshot.integrations : [];
  const voices = snapshot.status === "ready" ? snapshot.voices : emptyVoices;
  const languages = snapshot.status === "ready" ? snapshot.languages : emptyLanguages;
  const selectedTemplate = templates.find((template) => template.id === form.templateId) ?? null;
  const selectedCompany = companies.find((company) => company.id === form.companyId) ?? null;
  const selectedVoice = voices.find((voice) => voice.id === form.voiceId) ?? null;
  const voiceOptions =
    form.voiceId && !selectedVoice
      ? [
          {
            id: form.voiceId,
            name: form.voice || selectedTemplate?.voice.name || "Template voice",
            displayName: form.voice || selectedTemplate?.voice.name || "Template voice",
            provider: selectedTemplate?.voice.provider || "Tele2",
            locale: selectedTemplate?.voice.locale || "sv-SE",
          },
          ...voices,
        ]
      : voices;
  const selectedMainLanguage =
    languages.find((language) => language.id === form.mainLanguageId) ?? null;
  const languageOptions =
    form.mainLanguageId && !selectedMainLanguage
      ? [
          {
            id: form.mainLanguageId,
            name: form.mainLanguageId,
            nativeName: form.mainLanguageId,
          },
          ...languages,
        ]
      : languages;
  const additionalLanguageOptions = languageOptions.filter(
    (language) => language.id !== form.mainLanguageId,
  );
  const selectedAdditionalLanguages = form.additionalLanguageIds.map(
    (languageId) =>
      languageOptions.find((language) => language.id === languageId) ?? {
        id: languageId,
        name: languageId,
        nativeName: languageId,
      },
  );
  const canCreateAgent = Boolean(requirements?.canCreate || requirements?.sufficiency === "sufficient");
  const steps: BuilderStep[] = ["template", "company", "requirements", "review"];

  function resetToolTests() {
    setTransferToolTest(null);
    setEmailToolTest(null);
  }

  function updateBuilderField<K extends keyof AgentBuilderForm>(
    key: K,
    value: AgentBuilderForm[K],
  ) {
    setForm((current) => ({ ...current, [key]: value }));
    setCreatedAgent(null);
    setFeedback(null);
    resetToolTests();
  }

  function selectBuilderVoice(voiceId: string) {
    const voice = voices.find((item) => item.id === voiceId);

    setForm((current) => ({
      ...current,
      voiceId,
      voice: voice?.name ?? current.voice,
    }));
    setCreatedAgent(null);
    setFeedback(null);
  }

  function selectBuilderMainLanguage(languageId: string) {
    setForm((current) => ({
      ...current,
      mainLanguageId: languageId,
      additionalLanguageIds: current.additionalLanguageIds.filter((id) => id !== languageId),
    }));
    setCreatedAgent(null);
    setFeedback(null);
  }

  function toggleBuilderAdditionalLanguage(languageId: string, checked: boolean) {
    setForm((current) => {
      const additionalLanguageIds = checked
        ? Array.from(new Set([...current.additionalLanguageIds, languageId]))
        : current.additionalLanguageIds.filter((id) => id !== languageId);

      return {
        ...current,
        additionalLanguageIds: additionalLanguageIds.filter(
          (id) => id !== current.mainLanguageId,
        ),
      };
    });
    setCreatedAgent(null);
    setFeedback(null);
  }

  function selectBuilderTemplate(template: ReceptionistTemplate) {
    const voice = getTemplateVoiceChoice(template, voices);

    setForm((current) => ({
      ...current,
      templateId: template.id,
      voice: voice?.name || current.voice,
      voiceId: voice?.id || current.voiceId,
    }));
    setCreatedAgent(null);
    setFeedback(null);
  }

  function getBuilderLanguageFields() {
    const mainLanguageId = form.mainLanguageId.trim() || "sv";
    const mainLanguage =
      languageOptions.find((language) => language.id === mainLanguageId)?.name ||
      mainLanguageId;
    const additionalLanguageIds = form.additionalLanguageIds.filter(
      (languageId) => languageId !== mainLanguageId,
    );
    const additionalLanguages = additionalLanguageIds.map(
      (languageId) =>
        languageOptions.find((language) => language.id === languageId)?.name ||
        languageId,
    );

    return {
      mainLanguageId,
      mainLanguage,
      additionalLanguageIds,
      additionalLanguages,
    };
  }

  function updateBuilderCompany<K extends keyof CompanyForm>(key: K, value: CompanyForm[K]) {
    setForm((current) => ({
      ...current,
      company: { ...current.company, [key]: value },
    }));
    setFeedback(null);
    resetToolTests();
  }

  function toggleBuilderTool(toolId: AgentToolId) {
    setForm((current) => {
      const enabledToolIds = current.enabledToolIds.includes(toolId)
        ? current.enabledToolIds.filter((id) => id !== toolId)
        : [...current.enabledToolIds, toolId];

      return { ...current, enabledToolIds };
    });
    setCreatedAgent(null);
    setFeedback(null);
    resetToolTests();
  }

  function addTransferContact() {
    setForm((current) => ({
      ...current,
      transferContacts: [...current.transferContacts, createTransferContact()],
    }));
    setCreatedAgent(null);
    setFeedback(null);
    resetToolTests();
  }

  function updateTransferContact(
    id: string,
    field: keyof TransferContact,
    value: string,
  ) {
    setForm((current) => ({
      ...current,
      transferContacts: current.transferContacts.map((contact) =>
        contact.id === id ? { ...contact, [field]: value } : contact,
      ),
    }));
    setCreatedAgent(null);
    setFeedback(null);
    resetToolTests();
  }

  function removeTransferContact(id: string) {
    setForm((current) => ({
      ...current,
      transferContacts: current.transferContacts.filter((contact) => contact.id !== id),
    }));
    setCreatedAgent(null);
    setFeedback(null);
    resetToolTests();
  }

  function addEmailContact() {
    setForm((current) => ({
      ...current,
      emailContacts: [...current.emailContacts, createEmailContact()],
    }));
    setCreatedAgent(null);
    setFeedback(null);
    resetToolTests();
  }

  function updateEmailContact(
    id: string,
    field: keyof EmailContact,
    value: string,
  ) {
    setForm((current) => ({
      ...current,
      emailContacts: current.emailContacts.map((contact) =>
        contact.id === id ? { ...contact, [field]: value } : contact,
      ),
    }));
    setCreatedAgent(null);
    setFeedback(null);
    resetToolTests();
  }

  function removeEmailContact(id: string) {
    setForm((current) => ({
      ...current,
      emailContacts: current.emailContacts.filter((contact) => contact.id !== id),
    }));
    setCreatedAgent(null);
    setFeedback(null);
    resetToolTests();
  }

  async function testTransferCallTool() {
    if (!selectedTemplate) {
      setTransferToolTest({
        status: "error",
        message: "Välj en template innan du testar API:t.",
      });
      return;
    }

    const companyId = selectedCompany?.id || form.companyId;

    if (!companyId) {
      setTransferToolTest({
        status: "error",
        message: "Välj ett befintligt företag eller kör kravchecken innan API-testet.",
      });
      return;
    }

    const validationMessage = getTransferToolValidationMessage(form);

    if (validationMessage) {
      setTransferToolTest({ status: "error", message: validationMessage });
      return;
    }

    setTransferToolTest({
      status: "loading",
      message: "Testar överförings-API...",
    });

    const result = await partnerApiClient.testTransferCall({
      companyId,
      templateId: selectedTemplate.id,
      agentName: form.agentName.trim() || "Reception Assistant",
      contacts: form.transferContacts.map(normalizeTransferContact),
      dryRun: true,
    });

    setTransferToolTest(
      result.error
        ? {
            status: "error",
            message: result.error.message,
          }
        : {
            status: "success",
            message: result.data.message,
            result: result.data,
          },
    );
  }

  async function testSendEmailTool() {
    if (!selectedTemplate) {
      setEmailToolTest({
        status: "error",
        message: "Välj en template innan du testar API:t.",
      });
      return;
    }

    const companyId = selectedCompany?.id || form.companyId;

    if (!companyId) {
      setEmailToolTest({
        status: "error",
        message: "Välj ett befintligt företag eller kör kravchecken innan API-testet.",
      });
      return;
    }

    const validationMessage = getEmailToolValidationMessage(form);

    if (validationMessage) {
      setEmailToolTest({ status: "error", message: validationMessage });
      return;
    }

    setEmailToolTest({
      status: "loading",
      message: "Testar mail-API...",
    });

    const result = await partnerApiClient.testSendEmail({
      companyId,
      templateId: selectedTemplate.id,
      agentName: form.agentName.trim() || "Reception Assistant",
      recipients: form.emailContacts.map(normalizeEmailContact),
      dryRun: true,
    });

    setEmailToolTest(
      result.error
        ? {
            status: "error",
            message: result.error.message,
          }
        : {
            status: "success",
            message: result.data.message,
            result: result.data,
          },
    );
  }

  useEffect(() => {
    let isActive = true;

    if (!form.templateId) {
      return () => {
        isActive = false;
      };
    }

    void partnerApiClient.getTemplate(form.templateId).then((result) => {
      if (!isActive || result.error) {
        return;
      }

      setForm((current) => {
        if (current.templateId !== form.templateId) {
          return current;
        }

        const voice = getTemplateVoiceChoice(result.data, voices);

        return {
          ...current,
          voice: voice?.name || current.voice,
          voiceId: voice?.id || "",
        };
      });
    });

    return () => {
      isActive = false;
    };
  }, [form.templateId, voices]);

  async function ensureCompany(): Promise<Company | null> {
    if (form.companyMode === "existing") {
      return selectedCompany;
    }

    const input = formToCompanyInput(form.company);
    const result = await partnerApiClient.createCompany(input);

    if (result.error) {
      setFeedback({ tone: "error", text: result.error.message });
      return null;
    }

    const company = result.data;
    setSnapshot((current) =>
      current.status === "ready"
        ? { ...current, companies: [company, ...current.companies] }
        : current,
    );
    setForm((current) => ({
      ...current,
      companyId: company.id,
      companyMode: "existing",
      fallbackNumber: current.fallbackNumber || company.phoneNumber,
    }));

    return company;
  }

  async function checkRequirements() {
    if (!selectedTemplate) {
      setFeedback({ tone: "error", text: "Choose a template before checking requirements." });
      return;
    }

    const toolValidationMessage = getToolValidationMessage(form);

    if (toolValidationMessage) {
      setFeedback({ tone: "error", text: toolValidationMessage });
      return;
    }

    const templateVoiceId = form.voiceId.trim();
    const voiceName = selectedVoice?.name || form.voice || selectedTemplate.voice.name;
    const languageFields = getBuilderLanguageFields();
    const toolConfiguration = getSelectedToolConfiguration(form);

    setIsChecking(true);
    setFeedback(null);
    const company = await ensureCompany();

    if (!company) {
      setIsChecking(false);
      return;
    }

    const result = await partnerApiClient.createRequirements({
      companyId: company.id,
      templateId: selectedTemplate.id,
      intake: {
        method: "manual",
      },
      fields: {
        company: {
          name: company.name,
          description:
            company.description.trim() ||
            `${company.industry} company in ${company.city}. Contact: ${company.contactEmail}. Phone: ${company.phoneNumber}.`,
        },
        agent: {
          name: form.agentName.trim() || `${company.name} Agent`,
          role: "Receptionist",
          tasks: form.handoffInstructions,
          limitations: "Do not make commitments outside company policy.",
          workflows: getBuilderWorkflows(form),
          tone: "Swedish, friendly, concise",
          greetingMessage: form.greetingScript,
        },
        voice: {
          voiceId: templateVoiceId,
          voiceName,
          ...languageFields,
        },
        tools: toolConfiguration,
      },
    });

    setIsChecking(false);

    if (result.error) {
      setRequirements(null);
      setFeedback({ tone: "error", text: result.error.message });
      return;
    }

    setRequirements(result.data);
    const missingPreview = result.data.missingFields
      .filter((field) => field.trim().length)
      .slice(0, 5)
      .join(", ");

    setFeedback({
      tone: result.data.canCreate ? "success" : "error",
      text: result.data.canCreate
        ? "Requirements are sufficient for safe demo creation."
        : missingPreview
          ? `Requirements are incomplete. Missing: ${missingPreview}${result.data.missingFields.length > 5 ? ", ..." : ""}`
          : "Requirements are incomplete. Review the missing fields.",
    });
  }

  async function createAgent() {
    if (!selectedTemplate || !requirements || !canCreateAgent) {
      setFeedback({ tone: "error", text: "Run a successful requirements check before creating an agent." });
      return;
    }

    if (!form.voiceId.trim()) {
      setFeedback({ tone: "error", text: "Selected template is missing voiceId. Choose a template with a valid voiceId." });
      return;
    }

    const toolValidationMessage = getToolValidationMessage(form);

    if (toolValidationMessage) {
      setFeedback({ tone: "error", text: toolValidationMessage });
      return;
    }

    const templateVoiceId = form.voiceId.trim();
    const voiceName = selectedVoice?.name || form.voice || selectedTemplate.voice.name;
    const languageFields = getBuilderLanguageFields();
    const toolConfiguration = getSelectedToolConfiguration(form);
    const company = selectedCompany ?? (await ensureCompany());

    if (!company) {
      return;
    }

    setIsCreating(true);
    setFeedback(null);

    const result = await partnerApiClient.createAgent({
      companyId: company.id,
      templateId: selectedTemplate.id,
      intakeId: requirements.id,
      name: form.agentName.trim() || `${company.name} Agent`,
      voice: voiceName,
      requirementsId: requirements.id,
      fields: {
        agent: {
          greetingMessage: form.greetingScript,
          role: "Receptionist",
          tasks: form.handoffInstructions,
          limitations: "Do not make commitments outside company policy.",
          workflows: getBuilderWorkflows(form),
          tone: "Swedish, friendly, concise",
        },
        voice: {
          voiceId: templateVoiceId,
          voiceName,
          ...languageFields,
        },
      },
      access: { type: "none" },
      integrations: form.integrationIds,
      toolConfiguration,
    });

    setIsCreating(false);

    if (result.error) {
      setCreatedAgent(null);
      setFeedback({
        tone: "error",
        text: result.error.message.includes("voice_not_found") || result.error.message.includes("voice_id")
          ? `Selected voice was rejected by ElevenLabs. Voice: ${voiceName}. voiceId: ${templateVoiceId}. ${result.error.message}`
          : result.error.message,
      });
      return;
    }

    setCreatedAgent(result.data);
    setFeedback({ tone: "success", text: "Agent creation request submitted." });
  }

  return (
    <div className="agent-builder-shell">
      <section className="builder-steps" aria-label="Agent Builder steps">
        {steps.map((item, index) => (
          <button
            className={item === step ? "active" : ""}
            key={item}
            onClick={() => setStep(item)}
            type="button"
          >
            <span>{index + 1}</span>
            {item}
          </button>
        ))}
      </section>

      {snapshot.status === "loading" ? (
        <StateBlock state="loading" title="Loading Agent Builder" body="Fetching templates, companies, voices, languages, and integrations." />
      ) : (
        <div className="agent-builder-grid">
          <section className="builder-main-panel">
            {snapshot.errors.length ? (
              <StateBlock state="error" title="Builder request issue" body={snapshot.errors[0]?.message ?? "Tele2 data could not be loaded."} />
            ) : null}

            {step === "template" ? (
              <div className="builder-section">
                <div className="panel-head compact">
                  <h2>Template Selection</h2>
                  <Badge tone="info">{templates.length} available</Badge>
                </div>
                <div className="builder-card-list">
                  {templates.map((template) => (
                    <button
                      className={template.id === form.templateId ? "builder-card selected" : "builder-card"}
                      key={template.id}
                      onClick={() => selectBuilderTemplate(template)}
                      type="button"
                    >
                      <strong>{template.name}</strong>
                      <p>{template.description}</p>
                      <span>
                        <Badge tone={template.source === "partner" ? "info" : "neutral"}>{template.source}</Badge>
                        <Badge tone="neutral">{formatLocale(template.locale)}</Badge>
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            {step === "company" ? (
              <div className="builder-section">
                <div className="panel-head compact">
                  <h2>Company</h2>
                  <div className="builder-segmented">
                    <button className={form.companyMode === "existing" ? "active" : ""} onClick={() => updateBuilderField("companyMode", "existing")} type="button">Existing</button>
                    <button className={form.companyMode === "create" ? "active" : ""} onClick={() => updateBuilderField("companyMode", "create")} type="button">Create</button>
                  </div>
                </div>
                {form.companyMode === "existing" ? (
                  <div className="builder-card-list">
                    {companies.map((company) => (
                      <button
                        className={company.id === form.companyId ? "builder-card selected" : "builder-card"}
                        key={company.id}
                        onClick={() => {
                          updateBuilderField("companyId", company.id);
                          updateBuilderField("fallbackNumber", company.phoneNumber);
                        }}
                        type="button"
                      >
                        <strong>{company.name}</strong>
                        <p>{company.industry} - {company.city}</p>
                        <span>
                          <Badge tone={getCompanyStatusTone(company.status)}>{company.status}</Badge>
                          <small>{company.phoneNumber}</small>
                        </span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="builder-form-grid">
                    <BuilderInput label="Company name" value={form.company.name} onChange={(value) => updateBuilderCompany("name", value)} />
                    <BuilderInput label="Organization number" value={form.company.organizationNumber} onChange={(value) => updateBuilderCompany("organizationNumber", value)} />
                    <BuilderInput label="City" value={form.company.city} onChange={(value) => updateBuilderCompany("city", value)} />
                    <BuilderInput label="Industry" value={form.company.industry} onChange={(value) => updateBuilderCompany("industry", value)} />
                    <BuilderTextArea label="Description" value={form.company.description} onChange={(value) => updateBuilderCompany("description", value)} />
                    <BuilderInput label="Contact email" type="email" value={form.company.contactEmail} onChange={(value) => updateBuilderCompany("contactEmail", value)} />
                    <BuilderInput label="Phone number" value={form.company.phoneNumber} onChange={(value) => updateBuilderCompany("phoneNumber", value)} />
                  </div>
                )}
              </div>
            ) : null}

            {step === "requirements" ? (
              <div className="builder-section">
                <div className="panel-head compact">
                  <h2>Requirements</h2>
                  <Badge tone="neutral">{form.intakeSource}</Badge>
                </div>
                <div className="builder-form-grid">
                  <BuilderInput label="Agent name" value={form.agentName} onChange={(value) => updateBuilderField("agentName", value)} />
                  <BuilderSelect
                    disabled={!voiceOptions.length}
                    label="Voice"
                    onChange={selectBuilderVoice}
                    options={voiceOptions.map((voice) => ({
                      label: getVoiceLabel(voice),
                      value: voice.id,
                    }))}
                    value={form.voiceId}
                  />
                  <BuilderInput label="Voice ID" value={form.voiceId || "(no voice selected)"} onChange={() => undefined} />
                  <BuilderSelect
                    disabled={!languageOptions.length}
                    label="Main language"
                    onChange={selectBuilderMainLanguage}
                    options={languageOptions.map((language) => ({
                      label: getLanguageLabel(language),
                      value: language.id,
                    }))}
                    value={form.mainLanguageId}
                  />
                  <div className="builder-field builder-field-wide">
                    <span>Additional languages</span>
                    <div className="language-picker">
                      {additionalLanguageOptions.map((language) => (
                        <label key={language.id}>
                          <input
                            checked={form.additionalLanguageIds.includes(language.id)}
                            onChange={(event) =>
                              toggleBuilderAdditionalLanguage(
                                language.id,
                                event.target.checked,
                              )
                            }
                            type="checkbox"
                          />
                          {getLanguageLabel(language)}
                        </label>
                      ))}
                    </div>
                  </div>
                  <BuilderInput label="Business hours" value={form.businessHours} onChange={(value) => updateBuilderField("businessHours", value)} />
                  <BuilderInput label="Fallback number" value={form.fallbackNumber} onChange={(value) => updateBuilderField("fallbackNumber", value)} />
                  <BuilderTextArea label="Greeting script" value={form.greetingScript} onChange={(value) => updateBuilderField("greetingScript", value)} />
                  <BuilderTextArea label="Handoff instructions" value={form.handoffInstructions} onChange={(value) => updateBuilderField("handoffInstructions", value)} />
                </div>
                <CommitmentToolsSection
                  form={form}
                  emailTest={emailToolTest}
                  onAddEmailContact={addEmailContact}
                  onAddTransferContact={addTransferContact}
                  onRemoveEmailContact={removeEmailContact}
                  onRemoveTransferContact={removeTransferContact}
                  onTestEmail={testSendEmailTool}
                  onTestTransfer={testTransferCallTool}
                  onToggleTool={toggleBuilderTool}
                  onUpdateEmailContact={updateEmailContact}
                  onUpdateTransferContact={updateTransferContact}
                  transferTest={transferToolTest}
                />
                <div className="integration-picker">
                  {integrations.map((integration) => (
                    <label key={integration.id}>
                      <input
                        checked={form.integrationIds.includes(integration.id)}
                        onChange={(event) =>
                          updateBuilderField(
                            "integrationIds",
                            event.target.checked
                              ? [...form.integrationIds, integration.id]
                              : form.integrationIds.filter((id) => id !== integration.id),
                          )
                        }
                        type="checkbox"
                      />
                      {integration.provider}
                    </label>
                  ))}
                </div>
                <StateBlock
                  state="empty"
                  title="Document parsing not supported"
                  body="Use manual requirement fields; binary PDF and DOCX intake is outside the Tele2 demo surface."
                />
                <Button disabled={isChecking} onClick={() => void checkRequirements()} variant="primary">
                  <ShieldCheck size={16} aria-hidden="true" />
                  {isChecking ? "Checking" : "Check Requirements"}
                </Button>
              </div>
            ) : null}

            {step === "review" ? (
              <div className="builder-section">
                <div className="panel-head compact">
                  <h2>Review & Create</h2>
                  <Badge tone={canCreateAgent ? "success" : "warning"}>{canCreateAgent ? "Can create" : "Check required"}</Badge>
                </div>
                <dl className="review-grid">
                  <div><dt>Template</dt><dd>{selectedTemplate?.name ?? "Not selected"}</dd></div>
                  <div><dt>Company</dt><dd>{selectedCompany?.name ?? (form.company.name || "Not selected")}</dd></div>
                  <div><dt>Agent</dt><dd>{form.agentName}</dd></div>
                  <div><dt>Voice</dt><dd>{selectedVoice ? getVoiceLabel(selectedVoice) : form.voice || selectedTemplate?.voice.name || "Not set"}</dd></div>
                  <div><dt>Main language</dt><dd>{selectedMainLanguage ? getLanguageLabel(selectedMainLanguage) : form.mainLanguageId}</dd></div>
                  <div><dt>Additional languages</dt><dd>{selectedAdditionalLanguages.length ? selectedAdditionalLanguages.map(getLanguageLabel).join(", ") : "None"}</dd></div>
                  <div><dt>Access</dt><dd>none - no live SIP/BYOC or phone-number fulfillment</dd></div>
                  <div><dt>Integrations</dt><dd>{form.integrationIds.length || "None"}</dd></div>
                  <div>
                    <dt>Åtaganden/verktyg</dt>
                    <dd>
                      {[
                        hasEnabledTool(form, TOOL_IDS.transferCall)
                          ? `Överföra samtal (${form.transferContacts.length})`
                          : null,
                        hasEnabledTool(form, TOOL_IDS.sendEmail)
                          ? `Skicka mail (${form.emailContacts.length})`
                          : null,
                      ].filter(Boolean).join(", ") || "None"}
                    </dd>
                  </div>
                </dl>
                <Button disabled={!canCreateAgent || isCreating} onClick={() => void createAgent()} variant="primary">
                  <Bot size={16} aria-hidden="true" />
                  {isCreating ? "Creating" : "Create Agent"}
                </Button>
              </div>
            ) : null}

            {feedback ? (
              <div className={`company-feedback company-feedback-${feedback.tone}`}>
                {feedback.text}
              </div>
            ) : null}
          </section>

          <aside className="builder-summary-panel">
            <section>
              <h2>Sufficiency</h2>
              {requirements ? (
                <>
                  <div className="score-ring">{requirements.score}%</div>
                  <Badge tone={requirements.canCreate ? "success" : "warning"}>{requirements.sufficiency}</Badge>
                  <p>Can create: {requirements.canCreate ? "yes" : "no"}</p>
                  <div className="missing-fields">
                    {requirements.missingFields.length ? (
                      requirements.missingFields.map((field) => <span key={field}>{field}</span>)
                    ) : (
                      <span>None missing</span>
                    )}
                  </div>
                </>
              ) : (
                <StateBlock state="empty" title="No check yet" body="Run the requirements check before creating the agent." />
              )}
            </section>

            <section>
              <h2>Creation Result</h2>
              {createdAgent ? (
                <dl className="result-list">
                  <div><dt>Firestore agent ID</dt><dd>{createdAgent.id}</dd></div>
                  <div><dt>ElevenLabs agent ID</dt><dd>{createdAgent.elevenLabsAgentId ?? "Not returned"}</dd></div>
                  <div><dt>Status</dt><dd>{createdAgent.status}</dd></div>
                  <div><dt>Access</dt><dd>{createdAgent.access.type}</dd></div>
                </dl>
              ) : (
                <p>Successful create-agent responses appear here.</p>
              )}
            </section>
          </aside>
        </div>
      )}
    </div>
  );
}

function CommitmentToolsSection({
  emailTest,
  form,
  onAddEmailContact,
  onAddTransferContact,
  onRemoveEmailContact,
  onRemoveTransferContact,
  onTestEmail,
  onTestTransfer,
  onToggleTool,
  onUpdateEmailContact,
  onUpdateTransferContact,
  transferTest,
}: {
  emailTest: ToolTestFeedback | null;
  form: AgentBuilderForm;
  onAddEmailContact: () => void;
  onAddTransferContact: () => void;
  onRemoveEmailContact: (id: string) => void;
  onRemoveTransferContact: (id: string) => void;
  onTestEmail: () => void;
  onTestTransfer: () => void;
  onToggleTool: (toolId: AgentToolId) => void;
  onUpdateEmailContact: (id: string, field: keyof EmailContact, value: string) => void;
  onUpdateTransferContact: (id: string, field: keyof TransferContact, value: string) => void;
  transferTest: ToolTestFeedback | null;
}) {
  const transferEnabled = hasEnabledTool(form, TOOL_IDS.transferCall);
  const emailEnabled = hasEnabledTool(form, TOOL_IDS.sendEmail);

  return (
    <section className="commitment-tools">
      <div className="panel-head compact">
        <div>
          <h2>
            <Wrench size={18} aria-hidden="true" />
            Åtaganden/verktyg
          </h2>
          <p>Välj vilka verktyg agenten får använda och när de ska användas.</p>
        </div>
        <Badge tone={form.enabledToolIds.length ? "info" : "neutral"}>
          {form.enabledToolIds.length || "Inga"} valda
        </Badge>
      </div>

      <div className="tool-toggle-grid">
        <label className={transferEnabled ? "tool-toggle-card selected" : "tool-toggle-card"}>
          <input
            checked={transferEnabled}
            onChange={() => onToggleTool(TOOL_IDS.transferCall)}
            type="checkbox"
          />
          <span className="tool-toggle-icon">
            <Phone size={18} aria-hidden="true" />
          </span>
          <span>
            <strong>Överföra samtal</strong>
            <small>Skicka vidare samtal till rätt person i rätt scenario.</small>
          </span>
        </label>

        <label className={emailEnabled ? "tool-toggle-card selected" : "tool-toggle-card"}>
          <input
            checked={emailEnabled}
            onChange={() => onToggleTool(TOOL_IDS.sendEmail)}
            type="checkbox"
          />
          <span className="tool-toggle-icon">
            <Mail size={18} aria-hidden="true" />
          </span>
          <span>
            <strong>Skicka mail</strong>
            <small>Skicka ärenden eller sammanfattningar till valda mottagare.</small>
          </span>
        </label>
      </div>

      {transferEnabled ? (
        <div className="tool-config-panel">
          <div className="tool-config-head">
            <div>
              <h3>Överföra samtal</h3>
              <p>Namn, telefonnummer och scenario krävs för varje person.</p>
            </div>
            <div className="tool-config-actions">
              <Button
                disabled={transferTest?.status === "loading"}
                onClick={() => void onTestTransfer()}
              >
                <ShieldCheck size={16} aria-hidden="true" />
                {transferTest?.status === "loading" ? "Testar" : "Testa API"}
              </Button>
              <Button onClick={onAddTransferContact}>
                <Plus size={16} aria-hidden="true" />
                Lägg till person
              </Button>
            </div>
          </div>

          <ToolTestFeedbackBlock feedback={transferTest} />

          {form.transferContacts.length ? (
            <div className="tool-contact-list">
              {form.transferContacts.map((contact) => (
                <article className="tool-contact-card" key={contact.id}>
                  <div className="tool-contact-card-head">
                    <strong>{contact.name || "Ny person"}</strong>
                    <button
                      aria-label="Ta bort person"
                      className="icon-action danger"
                      onClick={() => onRemoveTransferContact(contact.id)}
                      type="button"
                    >
                      <Trash2 size={16} aria-hidden="true" />
                    </button>
                  </div>
                  <div className="tool-contact-grid">
                    <label className="tool-contact-field">
                      <span>Namn</span>
                      <input
                        aria-invalid={contact.name.trim().length > 0 && !isFilled(contact.name)}
                        onChange={(event) => onUpdateTransferContact(contact.id, "name", event.target.value)}
                        placeholder="t.ex. Supportchef"
                        value={contact.name}
                      />
                    </label>
                    <label className="tool-contact-field">
                      <span>Telefonnummer</span>
                      <input
                        aria-invalid={contact.phoneNumber.trim().length > 0 && !isValidTransferPhone(contact.phoneNumber)}
                        inputMode="tel"
                        onChange={(event) => onUpdateTransferContact(contact.id, "phoneNumber", event.target.value)}
                        placeholder="+467xxxxxxxx"
                        type="tel"
                        value={contact.phoneNumber}
                      />
                      {contact.phoneNumber.trim().length > 0 && !isValidTransferPhone(contact.phoneNumber) ? (
                        <small className="field-error">Använd formatet +467xxxxxxxx.</small>
                      ) : null}
                    </label>
                  </div>
                  <label className="tool-contact-field">
                    <span>Scenario</span>
                    <textarea
                      aria-invalid={contact.scenario.trim().length > 0 && !isFilled(contact.scenario)}
                      onChange={(event) => onUpdateTransferContact(contact.id, "scenario", event.target.value)}
                      placeholder="t.ex. Överför bara samtalet om kunden uttrycker att de vill prata med en chef"
                      rows={3}
                      value={contact.scenario}
                    />
                  </label>
                </article>
              ))}
            </div>
          ) : (
            <StateBlock
              state="empty"
              title="Inga personer tillagda"
              body="Lägg till minst en person som agenten kan överföra samtal till."
            />
          )}
        </div>
      ) : null}

      {emailEnabled ? (
        <div className="tool-config-panel">
          <div className="tool-config-head">
            <div>
              <h3>Skicka mail</h3>
              <p>Namn, e-postadress och scenario krävs för varje mottagare.</p>
            </div>
            <div className="tool-config-actions">
              <Button
                disabled={emailTest?.status === "loading"}
                onClick={() => void onTestEmail()}
              >
                <ShieldCheck size={16} aria-hidden="true" />
                {emailTest?.status === "loading" ? "Testar" : "Testa API"}
              </Button>
              <Button onClick={onAddEmailContact}>
                <Plus size={16} aria-hidden="true" />
                Lägg till mottagare
              </Button>
            </div>
          </div>

          <ToolTestFeedbackBlock feedback={emailTest} />

          {form.emailContacts.length ? (
            <div className="tool-contact-list">
              {form.emailContacts.map((contact) => (
                <article className="tool-contact-card" key={contact.id}>
                  <div className="tool-contact-card-head">
                    <strong>{contact.name || "Ny mottagare"}</strong>
                    <button
                      aria-label="Ta bort mottagare"
                      className="icon-action danger"
                      onClick={() => onRemoveEmailContact(contact.id)}
                      type="button"
                    >
                      <Trash2 size={16} aria-hidden="true" />
                    </button>
                  </div>
                  <div className="tool-contact-grid">
                    <label className="tool-contact-field">
                      <span>Namn</span>
                      <input
                        onChange={(event) => onUpdateEmailContact(contact.id, "name", event.target.value)}
                        placeholder="t.ex. Supportteam"
                        value={contact.name}
                      />
                    </label>
                    <label className="tool-contact-field">
                      <span>E-postadress</span>
                      <input
                        aria-invalid={contact.email.trim().length > 0 && !isValidEmailAddress(contact.email)}
                        autoComplete="email"
                        inputMode="email"
                        onChange={(event) => onUpdateEmailContact(contact.id, "email", event.target.value)}
                        placeholder="support@example.com"
                        value={contact.email}
                      />
                      {contact.email.trim().length > 0 && !isValidEmailAddress(contact.email) ? (
                        <small className="field-error">Ange en giltig e-postadress.</small>
                      ) : null}
                    </label>
                  </div>
                  <label className="tool-contact-field">
                    <span>Scenario</span>
                    <textarea
                      onChange={(event) => onUpdateEmailContact(contact.id, "scenario", event.target.value)}
                      placeholder="t.ex. Använd detta verktyg när du tagit emot ett supportärende"
                      rows={3}
                      value={contact.scenario}
                    />
                  </label>
                </article>
              ))}
            </div>
          ) : (
            <StateBlock
              state="empty"
              title="Inga mottagare tillagda"
              body="Lägg till minst en mottagare som agenten kan skicka mail till."
            />
          )}
        </div>
      ) : null}
    </section>
  );
}

function ToolTestFeedbackBlock({
  feedback,
}: {
  feedback: ToolTestFeedback | null;
}) {
  if (!feedback) {
    return null;
  }

  return (
    <div
      aria-live="polite"
      className={`tool-test-feedback tool-test-feedback-${feedback.status}`}
    >
      <strong>
        {feedback.status === "loading"
          ? "API-test pågår"
          : feedback.status === "success"
            ? "API-test lyckades"
            : "API-test misslyckades"}
      </strong>
      <p>{feedback.message}</p>
      {feedback.result ? (
        <small>
          {feedback.result.dryRun ? "Dry run" : "Live action"} -{" "}
          {formatDate(feedback.result.testedAt)}
        </small>
      ) : null}
    </div>
  );
}

function BuilderInput({
  label,
  value,
  onChange,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: "email" | "text";
}) {
  return (
    <label className="builder-field">
      <span>{label}</span>
      <input onChange={(event) => onChange(event.target.value)} type={type} value={value} />
    </label>
  );
}

function BuilderSelect({
  disabled = false,
  label,
  onChange,
  options,
  value,
}: {
  disabled?: boolean;
  label: string;
  onChange: (value: string) => void;
  options: Array<{ label: string; value: string }>;
  value: string;
}) {
  return (
    <label className="builder-field">
      <span>{label}</span>
      <select disabled={disabled} onChange={(event) => onChange(event.target.value)} value={value}>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function BuilderTextArea({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="builder-field builder-field-wide">
      <span>{label}</span>
      <textarea onChange={(event) => onChange(event.target.value)} rows={4} value={value} />
    </label>
  );
}

function ReusableSurface({ route }: { route: DashboardRoute }) {
  const Icon = route.icon;
  const demoOnlyActions = getDemoOnlyActions(route);

  return (
    <div className="dashboard-stack">
      <SplitPanel
        master={
          <>
            <div className="panel-head compact">
              <h2>{route.title} controls</h2>
              <Badge tone={route.status === "demo-only" ? "warning" : "info"}>
                {route.status}
              </Badge>
            </div>
            <TextInput label="Search" placeholder={`Search ${route.label.toLowerCase()}`} />
            <SelectField
              label="Dataset"
              options={["Fixture records", "Live Tele2"]}
              value={voculisConfig.mode === "live" ? "Live Tele2" : "Fixture records"}
            />
            <Toggle label="Show unsupported actions" checked={false} />
            <div className="unsupported-action-list">
              {demoOnlyActions.map((action) => (
                <Button key={action} demoOnly>
                  {action}
                </Button>
              ))}
            </div>
          </>
        }
        detail={
          <>
            <div className="detail-title">
              <Icon size={20} aria-hidden="true" />
              <div>
                <h2>{route.title} workspace</h2>
                <p>{route.description}</p>
              </div>
            </div>
            <StateBlock
              state="empty"
              title="Fixture-ready surface"
              body="This shared shell is ready for screen-specific fixture data and live-mode guards."
            />
            <StateBlock
              state="loading"
              title="Live checks are reusable"
              body="Loading states use the same primitives across dashboard pages."
            />
            <StateBlock
              state="error"
              title="Unsupported backend action"
              body="Disabled demo-only controls do not call live Tele2 endpoints."
            />
          </>
        }
      />
      <Drawer title="Reusable primitives">
        <p>Buttons, inputs, selects, toggles, badges, stat cards, tables, split panels, drawers, and loading/empty/error states are exported from `src/components/dashboard.tsx`.</p>
      </Drawer>
    </div>
  );
}
