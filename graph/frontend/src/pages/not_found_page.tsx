import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { use_document_title } from '../lib/hooks';
import { EmptyState } from '../components/ui/feedback';

export function NotFoundPage() {
  use_document_title('Page not found');
  return (
    <div className="container page">
      <EmptyState icon={<Compass size={52} strokeWidth={1.5} />} title="This road leads nowhere" message="The page you opened does not exist." action={<Link to="/" className="btn btn-primary">Find stores</Link>} />
    </div>
  );
}
