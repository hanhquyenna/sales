import { useLayoutEffect, useRef, useState } from "react";
import type { SearchKind, SearchResult } from "@/lib/search/types";
import { findErrorMessage, isCurrentSearch } from "./live-search";

type LiveSearchState = SearchResult & {
  requestKey: string | null;
  attempt: number;
  error: string | null;
};

const INITIAL_STATE: LiveSearchState = {
  requestKey: null,
  attempt: 0,
  total: null,
  records: [],
  sample: false,
  error: null,
};

export function useLiveSearch(kind: SearchKind, filters: Record<string, unknown>) {
  const requestKey = JSON.stringify({ kind, filters, phase: "preview" });
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState(INITIAL_STATE);
  const latestId = useRef(0);

  // Cancel the previous query as soon as the new filters commit.
  useLayoutEffect(() => {
    const requestId = ++latestId.current;
    const controller = new AbortController();
    const { signal } = controller;
    const isCurrent = () => isCurrentSearch(requestId, latestId.current, signal);

    const timer = setTimeout(async () => {
      let nextState: LiveSearchState = { ...INITIAL_STATE, requestKey, attempt };
      try {
        const res = await fetch("/api/find/search", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: requestKey,
          signal,
        });
        if (res.ok) {
          const { total, records, sample }: SearchResult = await res.json();
          nextState = { ...nextState, total, records, sample };
        } else {
          const body = await res.json().catch(() => null);
          nextState.error = findErrorMessage(body, "Search failed.");
        }
      } catch {
        nextState.error = "Search failed.";
      }
      if (isCurrent()) setState(nextState);
    }, 450);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [requestKey, attempt]);

  const loading = state.requestKey !== requestKey || state.attempt !== attempt;
  return {
    total: state.total,
    records: state.records,
    loading,
    error: loading ? null : state.error,
    sample: state.sample,
    retry: () => setAttempt((previous) => previous + 1),
  };
}
