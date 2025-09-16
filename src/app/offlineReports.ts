// Utility for IndexedDB operations for offline hazard reports
// Uses idb-keyval for simplicity
import { get, set } from 'idb-keyval';

const REPORTS_KEY = 'hazard_reports';

export type HazardReport = {
  hazard: string;
  location: { lat: number; lng: number };
  mediaName?: string;
  mediaDataUrl?: string;
  timestamp: number;
  description?: string;
};

export async function saveReportOffline(report: HazardReport) {
  const reports = (await get(REPORTS_KEY)) || [];
  reports.push(report);
  await set(REPORTS_KEY, reports);
}

export async function getOfflineReports() {
  return (await get(REPORTS_KEY)) || [];
}

export async function clearOfflineReports() {
  await set(REPORTS_KEY, []);
}
