import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { use_document_title } from '../lib/hooks';
import { EmptyState } from '../components/ui/feedback';

export function NotFoundPage() {
  use_document_title('Page Not Found');
  return (
    <div className="container page">
      <EmptyState icon={<Compass size={52} strokeWidth={1.5} />} title="This Road Leads Nowhere" message="The page you opened does not exist." action={<Link to="/" className="btn btn-primary">Find Stores</Link>} />
    </div>
  );
}
