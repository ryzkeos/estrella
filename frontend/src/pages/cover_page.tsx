import { useNavigate } from 'react-router-dom';
import { CoverCanvas } from '../components/cover_canvas';
import { use_document_title } from '../hooks/use_document_title';
import { format_text } from '../lib/text_case';

export function CoverPage() {
  const navigate = useNavigate();
  use_document_title(null);

  return (
    <main className="cover_page">
      <CoverCanvas />
      <div className="cover_content">
        <h1 className="cover_title">Frost Aisle</h1>
        <p className="cover_tagline">{format_text('Browse frozen foods, check what is in stock and see what expires soon.')}</p>
        <button type="button" className="button button_primary button_large" onClick={() => navigate('/browse')}>
          Start
        </button>
      </div>
    </main>
  );
}
