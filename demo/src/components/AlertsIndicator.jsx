import { useEffect, useRef, useState } from "react";
import { serviceAlertsUrl } from "../dataUrls";

const REFRESH_MS = 60_000;

/*
 * Small formatting helpers for the alert pill. The component keeps the alert
 * data shape out of the JSX and maps disruption count to visual severity.
 */
function minutesAgo(isoString) {
  if (!isoString) return null;
  const diff = Math.floor((Date.now() - new Date(isoString).getTime()) / 60_000);
  if (diff < 1) return "just now";
  if (diff === 1) return "1 min ago";
  return `${diff} min ago`;
}

function alertColor(count) {
  if (count === 0) return { pill: "alerts-pill--clear", dot: "#86efac" };
  if (count <= 2) return { pill: "alerts-pill--warn", dot: "#fcd34d" };
  return { pill: "alerts-pill--danger", dot: "#fca5a5" };
}

export default function AlertsIndicator() {
  const [data, setData] = useState(null);
  const [open, setOpen] = useState(false);
  const intervalRef = useRef(null);

  /*
   * Service alerts are loaded from the public data URL and refreshed on a
   * lightweight interval. Failures are intentionally quiet because alerts are
   * helpful context, not a blocker for the core map experience.
   */
  async function loadAlerts() {
    try {
      const resp = await fetch(serviceAlertsUrl);
      if (!resp.ok) return;
      setData(await resp.json());
    } catch {
      // silently ignore — non-critical feature
    }
  }

  /*
   * Start one immediate fetch and then keep the badge fresh while the component
   * is mounted. The cleanup prevents orphaned timers after navigation.
   */
  useEffect(() => {
    const initialLoadId = setTimeout(loadAlerts, 0);
    intervalRef.current = setInterval(loadAlerts, REFRESH_MS);
    return () => {
      clearTimeout(initialLoadId);
      clearInterval(intervalRef.current);
    };
  }, []);

  if (!data) return null;

  const count = data.alert_count ?? 0;
  const { pill, dot } = alertColor(count);
  const updated = minutesAgo(data.fetched_at);

  /*
   * The collapsed state is a quick health badge. Opening it reveals route-level
   * details when the alerts payload contains active disruptions.
   */
  return (
    <div className="alerts-indicator">
      <button
        className={`alerts-pill ${pill}`}
        onClick={() => setOpen((o) => !o)}
        type="button"
        aria-expanded={open}
      >
        <span className="alerts-dot" style={{ backgroundColor: dot }} />
        {count === 0 ? "All clear" : `${count} service alert${count > 1 ? "s" : ""}`}
        <span className="alerts-chevron">{open ? "▲" : "▼"}</span>
      </button>

      {open && (
        <div className="alerts-panel">
          <p className="alerts-updated">Updated {updated}</p>

          {count === 0 ? (
            <p className="alerts-empty">No active service disruptions.</p>
          ) : (
            <ul className="alerts-list">
              {data.alerts.map((alert) => (
                <li key={alert.id} className="alerts-item">
                  <p className="alerts-header">
                    {alert.header || "Service disruption"}
                  </p>
                  {alert.affected_routes?.length > 0 && (
                    <div className="alerts-routes">
                      {alert.affected_routes.map((r) => (
                        <span key={r} className="alerts-route-badge">{r}</span>
                      ))}
                    </div>
                  )}
                  {alert.description ? (
                    <p className="alerts-desc">{alert.description}</p>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
