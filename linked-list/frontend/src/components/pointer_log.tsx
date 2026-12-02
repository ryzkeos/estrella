import { Icon } from './icons';

export function PointerLog({ trace, label }: { trace: string[]; label: string }) {
  return (
    <section className="pointer_log" aria-label="Pointer Log">
      <header className="pointer_head">
        <Icon name="link" size={18} />
        <h3>Pointer Log</h3>
        {label ? <span className="pointer_label">{label}</span> : null}
      </header>
      {trace.length === 0 ? (
        <p className="pointer_empty">Run An Action To See Which Pointers Change.</p>
      ) : (
        <ol className="pointer_steps" aria-live="polite">
          {trace.map((line, index) => (
            <li key={`${index}_${line}`}>
              <code>{line}</code>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
