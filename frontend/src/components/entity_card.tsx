import { useState } from 'react';
import { Link } from 'react-router-dom';
import { EditIcon, TrashIcon } from './icons';
import { format_text } from '../lib/text_case';

interface EntityCardProps {
  to: string;
  title: string;
  subtitle?: string;
  text?: string;
  meta?: string;
  image_url?: string;
  with_media?: boolean;
  is_busy?: boolean;
  on_edit?: () => void;
  on_delete?: () => void;
}

export function EntityCard({
  to,
  title,
  subtitle,
  text,
  meta,
  image_url,
  with_media = false,
  is_busy = false,
  on_edit,
  on_delete,
}: EntityCardProps) {
  const [has_image_error, set_has_image_error] = useState(false);
  const show_image = Boolean(image_url) && !has_image_error;

  return (
    <article className="entity_card">
      {with_media && (
        <div className="card_media">
          {show_image ? (
            <img src={image_url} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => set_has_image_error(true)} />
          ) : (
            <span className="card_placeholder" aria-hidden="true">
              {title.charAt(0).toUpperCase()}
            </span>
          )}
        </div>
      )}
      <div className="card_body">
        <Link to={to} className="card_link" title={title}>
          {title}
        </Link>
        {subtitle && <p className="card_meta">{subtitle}</p>}
        {text && (
          <p className="card_text" title={format_text(text)}>
            {format_text(text)}
          </p>
        )}
        {meta && <p className="card_meta">{meta}</p>}
      </div>
      {(on_edit || on_delete) && (
        <div className="card_actions">
          {on_edit && (
            <button type="button" className="icon_button" onClick={on_edit} disabled={is_busy} aria-label={`Edit ${title}`}>
              <EditIcon />
            </button>
          )}
          {on_delete && (
            <button type="button" className="icon_button" onClick={on_delete} disabled={is_busy} aria-label={`Delete ${title}`}>
              <TrashIcon />
            </button>
          )}
        </div>
      )}
    </article>
  );
}
