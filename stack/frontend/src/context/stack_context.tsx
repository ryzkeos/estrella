import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

export interface StackLevel {
  label: string;
  to?: string;
}

export interface StackEntry {
  label: string;
  to: string;
}

interface StackState {
  entries: StackEntry[];
  forward: StackEntry[];
}

interface StackValue {
  entries: StackEntry[];
  forward_entry: StackEntry | undefined;
  back_entry: StackEntry | undefined;
  visit: (levels: StackLevel[], pathname: string) => void;
  is_active: boolean;
}

const empty_state: StackState = { entries: [], forward: [] };

const StackContext = createContext<StackValue>({
  entries: [],
  forward_entry: undefined,
  back_entry: undefined,
  visit: () => undefined,
  is_active: false,
});

function apply_visit(previous: StackState, levels: StackLevel[], pathname: string): StackState {
  if (levels.length === 0) return previous;
  const current: StackEntry = { label: levels[levels.length - 1].label, to: pathname };

  if (previous.entries.length === 0) {
    const parents = levels.slice(0, -1).filter((level): level is StackEntry => Boolean(level.to));
    return { entries: [...parents, current], forward: [] };
  }

  const index = previous.entries.findIndex((entry) => entry.to === pathname);
  if (index >= 0) {
    const popped = previous.entries.slice(index + 1);
    if (popped.length === 0 && previous.entries[index].label === current.label) return previous;
    const entries = previous.entries.slice(0, index + 1);
    entries[index] = current;
    const forward = popped.length > 0 ? [...previous.forward, ...popped.reverse()] : previous.forward;
    return { entries, forward };
  }

  const next = previous.forward[previous.forward.length - 1];
  const forward = next && next.to === pathname ? previous.forward.slice(0, -1) : [];
  return { entries: [...previous.entries, current], forward };
}

export function StackProvider({ is_active, children }: { is_active: boolean; children: ReactNode }) {
  const [state, set_state] = useState<StackState>(empty_state);

  const visit = useCallback((levels: StackLevel[], pathname: string) => {
    set_state((previous) => apply_visit(previous, levels, pathname));
  }, []);

  const value = useMemo<StackValue>(
    () => ({
      entries: state.entries,
      forward_entry: state.forward[state.forward.length - 1],
      back_entry: state.entries.length > 1 ? state.entries[state.entries.length - 2] : undefined,
      visit,
      is_active,
    }),
    [state, visit, is_active],
  );

  return <StackContext.Provider value={value}>{children}</StackContext.Provider>;
}

export function use_stack(): StackValue {
  return useContext(StackContext);
}
