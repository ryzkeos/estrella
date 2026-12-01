import { useState, type ReactNode } from 'react';
import { format_text } from '../lib/text_case';

interface PageHeadProps {
  title: string;
  subtitle?: string;
  image_url?: string;
  actions?: ReactNode;
}

export function PageHead({ title, subtitle, image_url, actions }: PageHeadProps) {
  const [has_image_error, set_has_image_error] = useState(false);
  const show_image = Boolean(image_url) && !has_image_error;

  return (
    <div className="page_head">
      <div className="page_head_main">
        {image_url !== undefined && (
          <div className="page_head_media">
            {show_image ? (
              <img src={image_url} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => set_has_image_error(true)} />
            ) : (
              <span className="card_placeholder" aria-hidden="true">
                {title.charAt(0).toUpperCase()}
              </span>
            )}
          </div>
        )}
        <div className="page_head_text">
          <h1>{title}</h1>
          {subtitle && (
            <p className="page_subtitle" title={format_text(subtitle)}>
              {format_text(subtitle)}
            </p>
          )}
        </div>
      </div>
      {actions && <div className="page_actions">{actions}</div>}
    </div>
  );
}
