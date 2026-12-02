import { Star } from 'lucide-react';

export function Stars({ value, size = 16 }: { value: number; size?: number }) {
  return (
    <span className="stars" role="img" aria-label={`${value.toFixed(1)} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map(n => (
        <Star key={n} size={size} aria-hidden="true" fill={value >= n - 0.25 ? 'currentColor' : 'none'} className={value >= n - 0.25 ? '' : 'stars-empty'} />
      ))}
    </span>
  );
}

export function StarInput({ value, on_change }: { value: number; on_change: (value: number) => void }) {
  return (
    <div className="star-input" role="radiogroup" aria-label="Your Rating">
      {[1, 2, 3, 4, 5].map(n => (
        <button key={n} type="button" role="radio" aria-checked={value === n} aria-label={`${n} star${n === 1 ? '' : 's'}`} data-on={value >= n} onClick={() => on_change(n)}>
          <Star size={24} aria-hidden="true" fill={value >= n ? 'currentColor' : 'none'} />
        </button>
      ))}
    </div>
  );
}
