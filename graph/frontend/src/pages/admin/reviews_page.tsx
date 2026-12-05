import { useState } from 'react';
import { Link } from 'react-router-dom';
import { MessageSquare, Trash2 } from 'lucide-react';
import { AdminHeader, TableSkeleton, Toolbar } from '../../components/admin/page_header';
import { SearchField } from '../../components/admin/search_field';
import { use_load } from '../../components/admin/use_load';
import { EmptyState, ErrorState } from '../../components/ui/feedback';
import { use_confirm } from '../../components/ui/modal';
import { Pagination } from '../../components/ui/pagination';
import { Select } from '../../components/ui/select';
import { Stars } from '../../components/ui/stars';
import { use_toast } from '../../context/toast_context';
import { error_message, http, query_string } from '../../lib/api';
import { format_date } from '../../lib/format';
import { use_debounced, use_document_title } from '../../lib/hooks';
import type { Paged } from '../../lib/types';

interface AdminReview {
  id: string;
  rating: number;
  comment: string | null;
  createdAt: string;
  storeId: string;
  storeName: string;
  userName: string;
  userEmail: string;
}

const RATING_OPTIONS = [
  { value: '5', label: 'All Ratings' },
  { value: '4', label: '4 stars or less' },
  { value: '3', label: '3 stars or less' },
  { value: '2', label: '2 stars or less' },
  { value: '1', label: '1 star' },
];

export default function ReviewsPage() {
  use_document_title('Reviews');
  const toast = use_toast();
  const confirm = use_confirm();
  const [search, set_search] = useState('');
  const [max_rating, set_max_rating] = useState('5');
  const [page, set_page] = useState(1);
  const [busy_id, set_busy_id] = useState<string | null>(null);
  const q = use_debounced(search);

  const { data, loading, error, reload } = use_load(
    signal => http.get<Paged<AdminReview>>(`/admin/reviews${query_string({ q, max_rating, page, page_size: 15 })}`, signal),
    [q, max_rating, page],
  );

  const remove = async (review: AdminReview) => {
    const ok = await confirm({ title: 'Delete Review', message: `Delete the review by ${review.userName} for ${review.storeName}? The store rating will be recalculated.`, confirm_label: 'Delete Review', danger: true });
    if (!ok) return;
    set_busy_id(review.id);
    try {
      await http.delete(`/admin/reviews/${review.id}`);
      toast.success('Review deleted');
      reload();
    } catch (err) {
      toast.error(error_message(err));
    } finally {
      set_busy_id(null);
    }
  };

  return (
    <>
      <AdminHeader title="Reviews" subtitle="Remove reviews that break the rules." />
      <Toolbar>
        <SearchField
          label="Search Reviews"
          value={search}
          on_change={value => {
            set_search(value);
            set_page(1);
          }}
        />
        <Select
          label="Rating"
          value={max_rating}
          options={RATING_OPTIONS}
          on_change={value => {
            set_max_rating(value);
            set_page(1);
          }}
        />
      </Toolbar>
      {error ? (
        <ErrorState message={error} on_retry={reload} />
      ) : loading && !data ? (
        <TableSkeleton cols={6} />
      ) : data && data.data.length === 0 ? (
        <EmptyState icon={<MessageSquare size={52} strokeWidth={1.5} />} title="No Reviews Found" message="Reviews will show here when buyers rate stores." />
      ) : (
        data && (
          <div className={loading ? 'is-refreshing' : ''}>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Store</th>
                    <th>Buyer</th>
                    <th>Rating</th>
                    <th>Comment</th>
                    <th>Date</th>
                    <th>
                      <span className="visually-hidden">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {data.data.map(review => (
                    <tr key={review.id}>
                      <td>
                        <Link to={`/admin/stores/${review.storeId}`} className="cell-truncate cell-link" title={review.storeName}>
                          {review.storeName}
                        </Link>
                      </td>
                      <td>
                        <span className="cell-truncate" title={review.userEmail}>
                          {review.userName}
                        </span>
                      </td>
                      <td>
                        <Stars value={review.rating} size={14} />
                      </td>
                      <td>
                        <span className="cell-truncate cell-wide" title={review.comment ?? ''}>
                          {review.comment || 'No comment'}
                        </span>
                      </td>
                      <td>{format_date(review.createdAt)}</td>
                      <td>
                        <div className="table-actions">
                          <button type="button" className="icon-btn" aria-label={`Delete review by ${review.userName}`} disabled={busy_id === review.id} onClick={() => remove(review)}>
                            <Trash2 size={18} aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={data.page} pages={data.pages} on_change={set_page} />
          </div>
        )
      )}
    </>
  );
}
