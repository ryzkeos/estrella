import { createContext, useCallback, useContext, useEffect, useMemo, useState, type AnchorHTMLAttributes, type MouseEvent, type ReactNode } from 'react';

interface RouterValue {
  path: string;
  navigate: (to: string, replace?: boolean) => void;
}

const RouterContext = createContext<RouterValue | null>(null);

export function RouterProvider({ children }: { children: ReactNode }) {
  const [path, set_path] = useState(() => window.location.pathname);

  useEffect(() => {
    const on_pop = () => set_path(window.location.pathname);
    window.addEventListener('popstate', on_pop);
    return () => window.removeEventListener('popstate', on_pop);
  }, []);

  const navigate = useCallback((to: string, replace = false) => {
    if (to === window.location.pathname) return;
    if (replace) window.history.replaceState(null, '', to);
    else window.history.pushState(null, '', to);
    set_path(window.location.pathname);
    window.scrollTo(0, 0);
  }, []);

  const value = useMemo(() => ({ path, navigate }), [path, navigate]);
  return <RouterContext.Provider value={value}>{children}</RouterContext.Provider>;
}

export function use_router(): RouterValue {
  const value = useContext(RouterContext);
  if (!value) throw new Error('use_router needs a RouterProvider');
  return value;
}

interface LinkProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
  to: string;
  exact?: boolean;
  active_class?: string;
}

export function Link({ to, exact = true, active_class = 'is_active', className, onClick, children, ...rest }: LinkProps) {
  const { path, navigate } = use_router();
  const active = exact ? path === to : path === to || path.startsWith(`${to}/`);
  const handle = (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event);
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    navigate(to);
  };
  return (
    <a {...rest} href={to} onClick={handle} className={[className, active ? active_class : ''].filter(Boolean).join(' ')} aria-current={active ? 'page' : undefined}>
      {children}
    </a>
  );
}

export function match_deck_route(path: string): { deck_id: number | null; view: 'editor' | 'memory' | 'present' | 'guide' | 'none' } {
  if (path === '/guide') return { deck_id: null, view: 'guide' };
  const found = /^\/decks\/(\d+)(?:\/(memory|present))?\/?$/.exec(path);
  if (!found) return { deck_id: null, view: 'none' };
  const view = found[2] === 'memory' ? 'memory' : found[2] === 'present' ? 'present' : 'editor';
  return { deck_id: Number(found[1]), view };
}
