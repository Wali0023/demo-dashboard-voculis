import {
  Bot,
  Building2,
  CreditCard,
  FileText,
  Gauge,
  Plug,
  Radio,
  Wrench,
} from "lucide-react";
import {
  Navigate,
  NavLink,
  Route,
  BrowserRouter as Router,
  Routes,
} from "react-router-dom";
import { voculisConfig } from "./config/voculisConfig";

export function App() {
  return (
    <Router>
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
                  <Icon size={18} aria-hidden="true" />
                  <span>{route.label}</span>
                </NavLink>
              );
            })}
          </nav>

          <div className="mode-panel">
            <span className="mode-label">Mode</span>
            <strong>{voculisConfig.mode}</strong>
          </div>
        </aside>

        <main className="content">
          <Routes>
            <Route path="/" element={<Navigate to="/overview" replace />} />
            {routes.map((route) => (
              <Route
                key={route.path}
                path={route.path}
                element={<PlaceholderPage route={route} />}
              />
            ))}
            <Route path="*" element={<Navigate to="/overview" replace />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

type DashboardRoute = {
  path: string;
  label: string;
  title: string;
  apiScope: string;
  status: "fixture-first" | "demo-only" | "configuration";
  icon: typeof Gauge;
};

const routes: DashboardRoute[] = [
  {
    path: "/overview",
    label: "Overview",
    title: "Overview",
    apiScope: "Partner API account health, usage totals, and recent activity.",
    status: "fixture-first",
    icon: Gauge,
  },
  {
    path: "/templates",
    label: "Templates",
    title: "Templates",
    apiScope: "Template catalog browsing and backend-supported template actions.",
    status: "fixture-first",
    icon: FileText,
  },
  {
    path: "/companies",
    label: "Companies",
    title: "Companies",
    apiScope: "Company records, partner account mapping, and supported lookups.",
    status: "fixture-first",
    icon: Building2,
  },
  {
    path: "/agent-builder",
    label: "Agent Builder",
    title: "Agent Builder",
    apiScope: "Agent configuration flow; unsupported mutations stay demo-only.",
    status: "demo-only",
    icon: Wrench,
  },
  {
    path: "/agents",
    label: "Agents",
    title: "Agents",
    apiScope: "Agent inventory, status visibility, and supported management actions.",
    status: "fixture-first",
    icon: Bot,
  },
  {
    path: "/integrations",
    label: "Integrations",
    title: "Integrations",
    apiScope: "Integration connection state and supported provider setup flows.",
    status: "fixture-first",
    icon: Plug,
  },
  {
    path: "/billing-settings",
    label: "Billing/Settings",
    title: "Billing/Settings",
    apiScope: "Billing visibility, API credentials, and workspace configuration.",
    status: "configuration",
    icon: CreditCard,
  },
];

function PlaceholderPage({ route }: { route: DashboardRoute }) {
  const Icon = route.icon;

  return (
    <section className="page-panel" aria-labelledby="page-title">
      <div className="page-heading">
        <div className="page-icon">
          <Icon size={22} aria-hidden="true" />
        </div>
        <div>
          <p className="eyebrow">Dashboard screen</p>
          <h1 id="page-title">{route.title}</h1>
        </div>
      </div>

      <div className="scope-grid">
        <div>
          <span className="field-label">Expected API scope</span>
          <p>{route.apiScope}</p>
        </div>
        <div>
          <span className="field-label">Implementation stance</span>
          <p>
            <StatusBadge status={route.status} /> Backend support determines
            whether actions are enabled.
          </p>
        </div>
      </div>
    </section>
  );
}

function StatusBadge({ status }: { status: DashboardRoute["status"] }) {
  return <span className={`status-badge status-${status}`}>{status}</span>;
}
