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
  Plus,
  Plug,
  Radio,
  Settings,
  ShieldCheck,
  User,
  Wrench,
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
import type { Agent, ApiError, BillingSummary, Company, Integration, ReceptionistTemplate } from "./api";
import { voculisConfig } from "./config/voculisConfig";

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
    description: "Template catalog browsing and backend-supported template actions.",
    status: "fixture-first",
    icon: FileText,
  },
  {
    path: "/companies",
    label: "Companies",
    title: "Companies",
    description: "Company records, partner account mapping, and supported lookups.",
    status: "fixture-first",
    icon: Building2,
  },
  {
    path: "/agent-builder",
    label: "Agent Builder",
    title: "Agent Builder",
    description: "Agent configuration flow; unsupported mutations stay demo-only.",
    status: "demo-only",
    icon: Wrench,
  },
  {
    path: "/agents",
    label: "Agents",
    title: "Agents",
    description: "Agent inventory, status visibility, and supported management actions.",
    status: "fixture-first",
    icon: Bot,
  },
  {
    path: "/integrations",
    label: "Integrations",
    title: "Integrations",
    description: "Integration connection state and supported provider setup flows.",
    status: "fixture-first",
    icon: Plug,
  },
  {
    path: "/billing-settings",
    label: "Billing",
    title: "Billing & Settings",
    description: "Billing visibility, API credentials, and workspace configuration.",
    status: "configuration",
    icon: CreditCard,
  },
  {
    path: "/settings",
    label: "Settings",
    title: "Settings",
    description: "Workspace defaults, user roles, and API demo guardrails.",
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
            <strong>Voculis</strong>
            <span>Partner API</span>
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
            <span>admin@voculis.com</span>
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

  return (
    <>
      <PageHeader route={route} />
      {isOverview ? <OverviewContent /> : <ReusableSurface route={route} />}
    </>
  );
}

function PageHeader({ route }: { route: DashboardRoute }) {
  const isOverview = route.path === "/overview";

  return (
    <section className="page-header">
      <div>
        <h1>{route.title}</h1>
        <p>{route.description}</p>
      </div>
      <div className="header-actions">
        {isOverview ? null : (
          <Button demoOnly>
            <Download size={16} aria-hidden="true" />
            Export Report
          </Button>
        )}
        <Button variant="primary" demoOnly={route.status === "demo-only" || isOverview}>
          <Plus size={16} aria-hidden="true" />
          New Agent
        </Button>
      </div>
    </section>
  );
}

function OverviewContent() {
  const [snapshot, setSnapshot] = useState<OverviewSnapshot>({
    status: "loading",
  });

  useEffect(() => {
    let isActive = true;

    loadOverviewSnapshot().then((nextSnapshot) => {
      if (isActive) {
        setSnapshot(nextSnapshot);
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
  const usagePercent = snapshot.billing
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
      title: "Checking Partner API data",
      body: "Loading templates, companies, agents, billing, and integrations.",
      badge: "Checking",
      badgeTone: "info",
      endpoint: "Partner API client",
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
      body: snapshot.errors[0]?.message ?? "Partner API data could not be loaded.",
      badge: "Live error",
      badgeTone: "error",
      endpoint: voculisConfig.apiBaseUrl ?? "Partner API",
    };
  }

  return {
    state: "empty",
    title: "Live Partner API connected",
    body: "Overview metrics are loaded from supported Partner API endpoints.",
    badge: "Live connected",
    badgeTone: "success",
    endpoint: voculisConfig.apiBaseUrl ?? "Partner API",
  };
}

function getRecentActivity(snapshot: OverviewSnapshot): Array<Array<ReactNode>> {
  if (snapshot.status === "loading") {
    return [["Loading Partner API events", "Overview", <Badge tone="info">Loading</Badge>, "Now"]];
  }

  if (snapshot.errors.length) {
    return [
      [
        "Partner API request failed",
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

function ReusableSurface({ route }: { route: DashboardRoute }) {
  const Icon = route.icon;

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
              options={["Fixture records", "Live Partner API"]}
              value={voculisConfig.mode === "live" ? "Live Partner API" : "Fixture records"}
            />
            <Toggle label="Show unsupported actions" checked={false} />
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
              body="Controls remain disabled or explicitly labeled when Partner API support is missing."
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
