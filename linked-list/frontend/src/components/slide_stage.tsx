import { format_money, format_shelf_life, format_temperature } from '../lib/format';
import type { Slide } from '../lib/types';
import { Icon } from './icons';

function lines_of(text: string): string[] {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
}

export function SlideStage({ slide, label }: { slide: Slide; label?: string }) {
  const lines = lines_of(slide.body);
  const facts = [
    slide.temperature_c === null ? null : { icon: 'temperature' as const, name: 'Storage', value: format_temperature(slide.temperature_c) },
    slide.shelf_life_days === null ? null : { icon: 'clock' as const, name: 'Shelf Life', value: format_shelf_life(slide.shelf_life_days) },
    slide.price_php === null ? null : { icon: 'tag' as const, name: 'Price', value: format_money(slide.price_php) },
  ].filter((fact) => fact !== null);

  return (
    <article className={`stage accent_${slide.accent} layout_${slide.layout}`} aria-label={label ?? slide.title}>
      <div className="stage_inner">
        {slide.layout === 'cover' ? (
          <span className="stage_flake" aria-hidden="true">
            <Icon name="snowflake" size={64} />
          </span>
        ) : null}
        <div className="stage_copy">
          <h2 className="stage_title">{slide.title}</h2>
          {slide.subtitle ? <p className="stage_subtitle">{slide.subtitle}</p> : null}
          {slide.layout === 'tips' ? (
            <ol className="stage_steps">
              {lines.map((line, index) => (
                <li key={`${index}_${line}`}>{line}</li>
              ))}
            </ol>
          ) : (
            lines.map((line, index) => (
              <p key={`${index}_${line}`} className="stage_body">
                {line}
              </p>
            ))
          )}
        </div>
        {slide.layout === 'product' && facts.length > 0 ? (
          <dl className="stage_facts">
            {facts.map((fact) => (
              <div key={fact.name} className="fact">
                <dt>
                  <Icon name={fact.icon} size={16} />
                  {fact.name}
                </dt>
                <dd>{fact.value}</dd>
              </div>
            ))}
          </dl>
        ) : null}
      </div>
    </article>
  );
}
