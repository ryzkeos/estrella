import { useState } from 'react';
import { CheckCircle2, FileJson, MapPinned } from 'lucide-react';
import { AdminHeader } from '../../components/admin/page_header';
import { use_load } from '../../components/admin/use_load';
import { Banner, ErrorState, Skeleton, Spinner } from '../../components/ui/feedback';
import { use_toast } from '../../context/toast_context';
import { error_message, http } from '../../lib/api';
import { format_number } from '../../lib/format';
import { use_document_title } from '../../lib/hooks';
import type { GraphStatus } from '../../lib/types';

interface ImportResult {
  summary: { nodes: number; segments: number; places: number };
  stores: { created: number; total: number };
  status: GraphStatus;
}

export default function MapDataPage() {
  use_document_title('Map data');
  const toast = use_toast();
  const { data, loading, error, reload, set_data } = use_load(signal => http.get<GraphStatus>('/admin/map-data', signal), []);
  const [importing, set_importing] = useState(false);

  const run_import = async () => {
    if (importing) return;
    set_importing(true);
    try {
      const result = await http.post<ImportResult>('/admin/map-data/import');
      set_data(result.status);
      toast.success(`Imported ${format_number(result.summary.nodes)} nodes and ${format_number(result.summary.segments)} road segments. ${result.stores.created} new stores, ${result.stores.total} in total.`);
    } catch (err) {
      toast.error(error_message(err));
    } finally {
      set_importing(false);
    }
  };

  return (
    <>
      <AdminHeader
        title="Map data"
        subtitle="The road network and shops behind every distance and route."
        actions={
          <button type="button" className="btn btn-primary" onClick={run_import} disabled={importing || (data !== null && data.folderFiles.length === 0)}>
            {importing ? <Spinner label="Importing" /> : <MapPinned size={18} aria-hidden="true" />}
            {importing ? 'Importing' : 'Import and sync stores'}
          </button>
        }
      />
      {error ? (
        <ErrorState message={error} on_retry={reload} />
      ) : (
        <div className="admin-grid">
          <section className="card card-pad">
            <h2 className="admin-section-title">Status</h2>
            {loading || !data ? (
              <Skeleton height="9rem" />
            ) : (
              <>
                <p>
                  <span className={`badge ${data.ready ? 'badge-success' : 'badge-error'}`}>{data.ready ? 'Road network ready' : 'No map data imported'}</span>
                </p>
                <dl className="facts">
                  <div>
                    <dt>Nodes</dt>
                    <dd>{format_number(data.nodes)}</dd>
                  </div>
                  <div>
                    <dt>Road segments</dt>
                    <dd>{format_number(data.segments)}</dd>
                  </div>
                  <div>
                    <dt>Food places</dt>
                    <dd>{format_number(data.places)}</dd>
                  </div>
                  <div className="facts-wide">
                    <dt>Coverage</dt>
                    <dd>{data.bbox ? `${data.bbox.south.toFixed(3)}, ${data.bbox.west.toFixed(3)} to ${data.bbox.north.toFixed(3)}, ${data.bbox.east.toFixed(3)}` : 'Not available'}</dd>
                  </div>
                </dl>
              </>
            )}
          </section>

          <section className="card card-pad">
            <h2 className="admin-section-title">How to add map data</h2>
            <ol className="steps">
              <li>Export roads and shops from Overpass as JSON.</li>
              <li>
                Put the <code>.json</code> files in <code>backend/osm</code>.
              </li>
              <li>
                Run <code>npm run seed:info</code> in the backend folder, or press the import button.
              </li>
            </ol>
            <p className="admin-muted">Stores that already exist are kept. Only new shops are added.</p>
          </section>

          <section className="card card-pad admin-span">
            <h2 className="admin-section-title">Files</h2>
            {loading || !data ? (
              <Skeleton height="4rem" />
            ) : (
              <>
                {data.pendingFiles.length > 0 && (
                  <Banner kind="warning">
                    {data.pendingFiles.length} file{data.pendingFiles.length === 1 ? ' is' : 's are'} new or changed and not imported yet: {data.pendingFiles.join(', ')}.
                  </Banner>
                )}
                {data.folderFiles.length === 0 && <Banner kind="info">No .json files found in the osm folder.</Banner>}
                {data.files.length > 0 && (
                  <ul className="plain-list plain-list-stack file-list">
                    {data.files.map(file => (
                      <li key={file.file}>
                        <span className="inline-meta">
                          <FileJson size={18} aria-hidden="true" />
                          <span className="cell-truncate" title={file.file}>
                            {file.file}
                          </span>
                        </span>
                        <span className="inline-meta admin-muted">
                          <CheckCircle2 size={16} aria-hidden="true" />
                          Imported {new Date(file.importedAt).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </>
            )}
          </section>
        </div>
      )}
    </>
  );
}
