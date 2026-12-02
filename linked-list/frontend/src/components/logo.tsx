import { Icon } from './icons';

export function Logo({ size = 'small' }: { size?: 'small' | 'large' }) {
  return (
    <span className={`logo logo_${size}`}>
      <span className="logo_mark">
        <Icon name="snowflake" size={size === 'large' ? 30 : 20} />
      </span>
      <span className="logo_name">Frostline Deck</span>
    </span>
  );
}
