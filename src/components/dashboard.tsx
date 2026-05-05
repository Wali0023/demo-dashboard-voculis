import type { ReactNode } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  Loader2,
  XCircle,
} from "lucide-react";

type ButtonVariant = "primary" | "secondary" | "tertiary";

export function Button({
  children,
  variant = "secondary",
  demoOnly = false,
  disabled = false,
  onClick,
}: {
  children: ReactNode;
  variant?: ButtonVariant;
  demoOnly?: boolean;
  disabled?: boolean;
  onClick?: () => void;
}) {
  return (
    <button
      className={`ui-button ui-button-${variant}`}
      disabled={disabled || demoOnly}
      onClick={onClick}
      title={demoOnly ? "Demo-only action" : undefined}
      type="button"
    >
      {children}
      {demoOnly ? <span className="demo-chip">Demo only</span> : null}
    </button>
  );
}

export function TextInput({
  label,
  value,
  placeholder,
  disabled = false,
  error,
}: {
  label: string;
  value?: string;
  placeholder?: string;
  disabled?: boolean;
  error?: string;
}) {
  return (
    <label className="field">
      <span>{label}</span>
      <input
        aria-invalid={Boolean(error)}
        disabled={disabled}
        placeholder={placeholder}
        readOnly
        value={value ?? ""}
      />
      {error ? <small className="field-error">{error}</small> : null}
    </label>
  );
}

export function SelectField({
  label,
  value,
  options,
  disabled = false,
}: {
  label: string;
  value: string;
  options: string[];
  disabled?: boolean;
}) {
  return (
    <label className="field">
      <span>{label}</span>
      <select disabled={disabled} value={value} onChange={() => undefined}>
        {options.map((option) => (
          <option key={option}>{option}</option>
        ))}
      </select>
    </label>
  );
}

export function Toggle({
  label,
  checked,
  disabled = false,
}: {
  label: string;
  checked: boolean;
  disabled?: boolean;
}) {
  return (
    <label className="toggle">
      <input
        checked={checked}
        disabled={disabled}
        readOnly
        type="checkbox"
      />
      <span aria-hidden="true" />
      {label}
    </label>
  );
}

export function Badge({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: "success" | "warning" | "error" | "info" | "neutral";
}) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}

export function StatCard({
  label,
  value,
  delta,
  icon,
  featured = false,
  progress,
}: {
  label: string;
  value: string;
  delta?: ReactNode;
  icon?: ReactNode;
  featured?: boolean;
  progress?: number;
}) {
  return (
    <section className={`stat-card ${featured ? "stat-card-featured" : ""}`}>
      <div className="stat-head">
        <span>{label}</span>
        {icon}
      </div>
      <div className="stat-value">
        <strong>{value}</strong>
        {delta ? <span>{delta}</span> : null}
      </div>
      {typeof progress === "number" ? (
        <div className="progress" aria-label={`${progress}%`}>
          <span style={{ width: `${progress}%` }} />
        </div>
      ) : null}
    </section>
  );
}

export function DataTable({
  columns,
  rows,
}: {
  columns: string[];
  rows: Array<Array<ReactNode>>;
}) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column}>{column}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, rowIndex) => (
            <tr key={rowIndex}>
              {row.map((cell, cellIndex) => (
                <td key={cellIndex}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function SplitPanel({
  master,
  detail,
}: {
  master: ReactNode;
  detail: ReactNode;
}) {
  return (
    <section className="split-panel">
      <div>{master}</div>
      <div>{detail}</div>
    </section>
  );
}

export function Drawer({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <aside className="drawer" aria-label={title}>
      <div className="drawer-head">
        <h3>{title}</h3>
        <ChevronRight size={18} aria-hidden="true" />
      </div>
      {children}
    </aside>
  );
}

export function StateBlock({
  state,
  title,
  body,
}: {
  state: "loading" | "empty" | "error";
  title: string;
  body: string;
}) {
  const Icon =
    state === "loading" ? Loader2 : state === "empty" ? CheckCircle2 : XCircle;

  return (
    <section className={`state-block state-${state}`}>
      <Icon size={18} aria-hidden="true" />
      <div>
        <strong>{title}</strong>
        <p>{body}</p>
      </div>
      {state === "error" ? <AlertTriangle size={16} aria-hidden="true" /> : null}
    </section>
  );
}
