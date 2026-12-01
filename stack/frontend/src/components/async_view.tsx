import type { ReactNode } from 'react';
import type { AsyncState } from '../hooks/use_async';
import { format_text } from '../lib/text_case';

interface AsyncViewProps<T> {
  state: AsyncState<T>;
  skeleton: ReactNode;
  children: (data: T) => ReactNode;
}

function ErrorBox({ message, on_retry }: { message: string; on_retry: () => void }) {
  return (
    <div className="state_box state_box_error" role="alert">
      <h2 className="state_title">Could Not Load This Page</h2>
      <p className="state_text">{format_text(message)}</p>
      <button type="button" className="button" onClick={on_retry}>
        Try Again
      </button>
    </div>
  );
}

export function AsyncView<T>({ state, skeleton, children }: AsyncViewProps<T>) {
  if (state.data !== null) {
    return (
      <>
        {state.error && <ErrorBox message={state.error} on_retry={state.reload} />}
        {children(state.data)}
      </>
    );
  }
  if (state.error) return <ErrorBox message={state.error} on_retry={state.reload} />;
  return <>{skeleton}</>;
}
