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

function DashboardShell({ children }: { children: React.ReactNode }) {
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
  return (
    <section className="page-header">
      <div>
        <h1>{route.title}</h1>
        <p>{route.description}</p>
      </div>
      <div className="header-actions">
        <Button>
          <Download size={16} aria-hidden="true" />
          Export Report
        </Button>
        <Button variant="primary" demoOnly={route.status === "demo-only"}>
          <Plus size={16} aria-hidden="true" />
          New Agent
        </Button>
      </div>
    </section>
  );
}

function OverviewContent() {
  return (
    <div className="dashboard-stack">
      <section className="stats-grid">
        <StatCard label="Templates" value="12" delta="+2 this week" icon={<FileText size={18} />} />
        <StatCard label="Companies" value="48" delta="+5 this week" icon={<Building2 size={18} />} />
        <StatCard label="Agents" value="156" delta="Active" icon={<Bot size={18} />} featured />
        <StatCard label="Integrations" value="3" delta="Connected" icon={<Plug size={18} />} />
        <StatCard label="API Usage" value="84%" delta="of limit" icon={<CreditCard size={18} />} progress={84} />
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
          <Button variant="tertiary">View All Logs</Button>
        </div>
        <DataTable
          columns={["Event", "Resource", "Status", "Timestamp"]}
          rows={[
            ["Agent 'Linnea' created", "Nordic Dental", <Badge tone="success">Success</Badge>, "Just now"],
            ["API key rotation", "Production Env", <Badge tone="success">Success</Badge>, "10m ago"],
            ["Usage threshold reached", "Billing Acct #8821", <Badge tone="warning">Warning</Badge>, "1h ago"],
            ["Template sync completed", "Global Config", <Badge tone="success">Success</Badge>, "2h ago"],
          ]}
        />
      </section>
    </div>
  );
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
