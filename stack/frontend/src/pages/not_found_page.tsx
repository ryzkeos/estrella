import { Link } from 'react-router-dom';
import { EmptyState } from '../components/empty_state';
import { use_document_title } from '../hooks/use_document_title';

export function NotFoundPage() {
  use_document_title('Page Not Found');

  return (
    <EmptyState
      title="Page Not Found"
      message="This page does not exist or was moved."
      action={
        <Link to="/browse" className="button button_primary">
          Go to Genres
        </Link>
      }
    />
  );
}
