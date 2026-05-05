import { voculisConfig } from "./config/voculisConfig";

export function App() {
  return (
    <main className="app-shell">
      <section className="panel">
        <p className="eyebrow">Voculis Partner API</p>
        <h1>Dashboard scaffold</h1>
        <p>
          The app is running in {voculisConfig.mode} mode. Live API settings are
          read from Vite environment variables when both required values exist.
        </p>
      </section>
    </main>
  );
}
