import { useEffect, useState } from 'react';

interface AvatarProps {
  name: string;
  url?: string;
  size?: 'sm' | 'md' | 'xl';
}

function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '?';
  const first = words[0]!.charAt(0);
  const last = words.length > 1 ? words[words.length - 1]!.charAt(0) : '';
  return (first + last).toUpperCase();
}

export function Avatar({ name, url, size = 'md' }: AvatarProps) {
  const [has_error, set_has_error] = useState(false);

  useEffect(() => {
    set_has_error(false);
  }, [url]);

  return (
    <span className={`avatar avatar_${size}`} aria-hidden="true">
      {url && !has_error ? (
        <img src={url} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => set_has_error(true)} />
      ) : (
        <span className="avatar_initials">{initials(name)}</span>
      )}
    </span>
  );
}
