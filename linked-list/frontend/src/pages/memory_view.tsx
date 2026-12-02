import { Button } from '../components/button';
import { Icon } from '../components/icons';
import { ChainSkeleton, Skeleton, StatePanel } from '../components/state_panel';
import { use_workspace } from '../context/workspace_context';
import { address, plural } from '../lib/format';
import { layout_options } from '../lib/slide_form';

export function MemoryView() {
  const { deck, reload_deck } = use_workspace();
  if (deck.status === 'loading') {
    return (
      <section className="panel" aria-busy="true">
        <Skeleton height="2.2rem" width="40%" />
        <ChainSkeleton />
      </section>
    );
  }
  if (deck.status === 'error') {
    return (
      <section className="panel">
        <StatePanel kind="error" title="Could Not Load This Presentation" message={deck.message} action={<Button variant="primary" onClick={() => void reload_deck()}>Try Again</Button>} />
      </section>
    );
  }

  const { deck: info, slides, integrity } = deck.data;
  const by_address = [...slides].sort((a, b) => a.id - b.id);
  const walk = slides.map((slide) => address(slide.id));

  return (
    <section className="panel" aria-labelledby="memory_title">
      <header className="panel_head">
        <div className="panel_heading">
          <h1 id="memory_title" className="panel_title">
            Memory View
          </h1>
          <p className="panel_sub">{info.title}: Every Slide Is A Node With An Address And A Next Pointer</p>
        </div>
      </header>

      <div className="memory_summary">
        <div className="summary_card">
          <span className="summary_label">Head Pointer</span>
          <strong className="summary_value">{address(info.head_id)}</strong>
        </div>
        <div className="summary_card">
          <span className="summary_label">Nodes</span>
          <strong className="summary_value">{info.length}</strong>
        </div>
        <div className={`summary_card summary_${integrity.ok ? 'good' : 'bad'}`}>
          <span className="summary_label">Integrity</span>
          <strong className="summary_value">
            <Icon name={integrity.ok ? 'check' : 'alert'} size={18} />
            {integrity.ok ? 'Healthy' : 'Broken'}
          </strong>
        </div>
      </div>

      {!integrity.ok ? (
        <ul className="problem_list" role="alert">
          {integrity.problems.map((problem) => (
            <li key={problem}>{problem}</li>
          ))}
        </ul>
      ) : null}

      <h2 className="section_title">Nodes By Address</h2>
      {slides.length === 0 ? (
        <StatePanel kind="empty" title="Nothing In Memory" message="The head points to NULL, so there are no nodes yet." />
      ) : (
        <div className="table_wrap">
          <table className="data_table">
            <thead>
              <tr>
                <th className="align_center">Address</th>
                <th>Slide Title</th>
                <th className="align_center">Layout</th>
                <th className="align_center">Next</th>
                <th className="align_center">Position</th>
                <th className="align_center">Role</th>
              </tr>
            </thead>
            <tbody>
              {by_address.map((slide) => {
                const is_head = slide.id === info.head_id;
                const is_tail = slide.next_id === null;
                return (
                  <tr key={slide.id} className={is_head ? 'row_head' : undefined}>
                    <td className="align_center mono">{address(slide.id)}</td>
                    <td className="cell_truncate" title={slide.title}>
                      {slide.title}
                    </td>
                    <td className="align_center">{layout_options.find((option) => option.value === slide.layout)?.label}</td>
                    <td className="align_center mono">{address(slide.next_id)}</td>
                    <td className="align_center">{slide.position + 1}</td>
                    <td className="align_center">
                      <span className={`role_tag role_${is_head ? 'head' : is_tail ? 'tail' : 'link'}`}>
                        <Icon name={is_head ? 'star' : is_tail ? 'check' : 'link'} size={14} />
                        {is_head && is_tail ? 'Head And Tail' : is_head ? 'Head' : is_tail ? 'Tail' : 'Linked'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <h2 className="section_title">Walk From The Head</h2>
      <ol className="walk" aria-label="Walk From The Head">
        <li className="walk_pointer">head</li>
        {walk.map((item, index) => (
          <li key={`${item}_${index}`} className="walk_node">
            <Icon name="arrow_right" size={16} />
            <span>{item}</span>
          </li>
        ))}
        <li className="walk_node walk_end">
          <Icon name="arrow_right" size={16} />
          <span>NULL</span>
        </li>
      </ol>
      <p className="panel_note">Reaching slide {Math.max(slides.length, 1)} takes {plural(Math.max(slides.length - 1, 0), 'hop')} because the list can only follow next pointers. Addresses are not positions: moving a slide changes pointers, never its address.</p>
    </section>
  );
}
