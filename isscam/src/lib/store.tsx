import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { AnalysisResult, CheckKind } from './analyzer';

export interface ScamReport {
  id: string;
  kind: CheckKind;
  content: string;
  channel: string;
  notes: string;
  lostMoney: boolean;
  createdAt: number;
}

interface StoreValue {
  history: AnalysisResult[];
  reports: ScamReport[];
  ready: boolean;
  addResult: (r: AnalysisResult) => void;
  getResult: (id: string) => AnalysisResult | undefined;
  removeResult: (id: string) => void;
  clearHistory: () => void;
  addReport: (r: Omit<ScamReport, 'id' | 'createdAt'>) => ScamReport;
}

const HISTORY_KEY = 'isscam.history.v1';
const REPORTS_KEY = 'isscam.reports.v1';
const MAX_HISTORY = 200;

const StoreContext = createContext<StoreValue | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [history, setHistory] = useState<AnalysisResult[]>([]);
  const [reports, setReports] = useState<ScamReport[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const [h, r] = await Promise.all([AsyncStorage.getItem(HISTORY_KEY), AsyncStorage.getItem(REPORTS_KEY)]);
        if (h) setHistory(JSON.parse(h));
        if (r) setReports(JSON.parse(r));
      } catch {
        // corrupted storage: start fresh
      } finally {
        setReady(true);
      }
    })();
  }, []);

  useEffect(() => {
    if (ready) AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(history)).catch(() => {});
  }, [history, ready]);

  useEffect(() => {
    if (ready) AsyncStorage.setItem(REPORTS_KEY, JSON.stringify(reports)).catch(() => {});
  }, [reports, ready]);

  const addResult = useCallback((r: AnalysisResult) => setHistory((prev) => [r, ...prev].slice(0, MAX_HISTORY)), []);
  const removeResult = useCallback((id: string) => setHistory((prev) => prev.filter((x) => x.id !== id)), []);
  const clearHistory = useCallback(() => setHistory([]), []);
  const getResult = useCallback((id: string) => history.find((x) => x.id === id), [history]);
  const addReport = useCallback((r: Omit<ScamReport, 'id' | 'createdAt'>) => {
    const report: ScamReport = { ...r, id: `${Date.now().toString(36)}`, createdAt: Date.now() };
    setReports((prev) => [report, ...prev]);
    return report;
  }, []);

  const value = useMemo(
    () => ({ history, reports, ready, addResult, getResult, removeResult, clearHistory, addReport }),
    [history, reports, ready, addResult, getResult, removeResult, clearHistory, addReport],
  );
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}

export function timeAgo(ts: number): string {
  const s = Math.floor((Date.now() - ts) / 1000);
  if (s < 60) return 'Just now';
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d}d ago`;
  return new Date(ts).toLocaleDateString();
}
