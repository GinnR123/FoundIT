/* global __ENV */
import http from "k6/http";
import { check, sleep } from "k6";

const BASE_URL = __ENV.BASE_URL || "http://localhost:5000";
const VUS = Number(__ENV.VUS || 1);
const DURATION = __ENV.DURATION || "60s";
const THINK_TIME = Number(__ENV.THINK_TIME || 1);

if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(BASE_URL)) {
  throw new Error("For this guide, BASE_URL must be a local FoundIt server.");
}
if (!Number.isInteger(VUS) || VUS < 1 || VUS > 20) {
  throw new Error(
    "VUS must be between 1 and 20, or lower if your teacher set a lower limit.",
  );
}

export const options = {
  vus: VUS,
  duration: DURATION,
  maxRedirects: 0,
  thresholds: {
    http_req_duration: ["p(95)<1500"],
    http_req_failed: [
      "rate<0.01",
      { threshold: "rate<0.10", abortOnFail: true, delayAbortEval: "15s" },
    ],
    checks: ["rate>0.99"],
  },
  summaryTrendStats: ["avg", "min", "med", "max", "p(90)", "p(95)", "p(99)"],
};

export default function () {
  const reports = http.get(`${BASE_URL}/api/items`, { timeout: "10s" });
  let rows = [];
  try {
    rows = reports.json();
  } catch {
    // Failed checks below identify invalid/non-JSON responses.
  }

  check(reports, {
    "reports request returns HTTP 200": (r) => r.status === 200,
    "reports response is a JSON array": () => Array.isArray(rows),
  });

  const openReport = Array.isArray(rows)
    ? rows.find((item) => item.status === "OPEN" && item.id != null)
    : null;
  check(openReport, {
    "test data contains an open report for match lookup": (item) =>
      Boolean(item),
  });

  if (openReport) {
    const matches = http.get(
      `${BASE_URL}/api/items/${openReport.id}/matches?algo=v2`,
      { timeout: "10s" },
    );
    let matchRows = null;
    try {
      matchRows = matches.json();
    } catch {
      // Failed checks below identify invalid/non-JSON responses.
    }
    check(matches, {
      "matches request returns HTTP 200": (r) => r.status === 200,
      "matches response is a JSON array": () => Array.isArray(matchRows),
    });
  }

  sleep(THINK_TIME);
}
