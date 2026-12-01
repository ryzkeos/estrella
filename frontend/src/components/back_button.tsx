import { Link } from 'react-router-dom';
import { ArrowLeftIcon } from './icons';

export function BackButton({ to = '/browse' }: { to?: string }) {
  return (
    <Link to={to} className="button">
      <ArrowLeftIcon />
      Back
    </Link>
  );
}
