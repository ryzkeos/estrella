import { Icon } from '../components/icons';

const operations = [
  { name: 'Insert At The Head', linked: 'O(1)', array: 'O(n)', note: 'Two pointer writes. An array shifts every item.' },
  { name: 'Insert At The Tail', linked: 'O(n)', array: 'O(1)', note: 'There is no tail pointer, so the list walks to the last node first.' },
  { name: 'Insert After A Node', linked: 'O(1)', array: 'O(n)', note: 'Once the node is known, two pointers change.' },
  { name: 'Delete A Node', linked: 'O(n)', array: 'O(n)', note: 'Finding the previous node needs a walk from the head.' },
  { name: 'Reach Position K', linked: 'O(k)', array: 'O(1)', note: 'Nodes have no index. The list follows next pointers k times.' },
  { name: 'Reverse', linked: 'O(n)', array: 'O(n)', note: 'Every next pointer is flipped in one pass.' },
];

export function GuideView() {
  return (
    <section className="panel guide" aria-labelledby="guide_title">
      <header className="panel_head">
        <div className="panel_heading">
          <h1 id="guide_title" className="panel_title">
            Linked List Guide
          </h1>
          <p className="panel_sub">How A Presentation Is Stored In This App</p>
        </div>
      </header>

      <div className="guide_block">
        <h2 className="section_title">What Is A Linked List</h2>
        <p>
          A linked list is a chain of nodes. Each node holds its own data and one pointer called next that tells where the following node is. The list itself only remembers one thing: the head, which points to the first node. The last node points to NULL, which means the chain ends there.
        </p>
        <div className="guide_diagram" aria-label="Diagram Of Three Linked Nodes">
          <span className="walk_pointer">head</span>
          {['Cover', 'Product', 'Tips'].map((name, index) => (
            <span key={name} className="guide_node_group">
              <Icon name="arrow_right" size={18} />
              <span className="guide_node">
                <span className="guide_data">{name}</span>
                <span className="guide_next">{index < 2 ? 'next' : 'NULL'}</span>
              </span>
            </span>
          ))}
          <span className="guide_node_group">
            <Icon name="arrow_right" size={18} />
            <span className="guide_null">NULL</span>
          </span>
        </div>
      </div>

      <div className="guide_block">
        <h2 className="section_title">How This App Uses It</h2>
        <ul className="guide_list">
          <li>Every slide is a node. Its address is the number shown as #12, and it never changes.</li>
          <li>Each presentation stores only a head pointer and each slide stores only a next pointer. There is no order column, so the order is the chain itself.</li>
          <li>Add, Delete, Move and Reverse rewrite pointers. The Pointer Log under the editor lists exactly which pointers changed.</li>
          <li>The Memory tab shows nodes sorted by address, so you can see that the order of the chain does not match the order in memory.</li>
          <li>Present follows next pointers from the head. Back replays the slides already visited, because a node cannot look backward.</li>
          <li>An integrity check walks every list and reports loops, unreachable slides and a wrong length.</li>
        </ul>
      </div>

      <div className="guide_block">
        <h2 className="section_title">Linked List Compared With An Array</h2>
        <div className="table_wrap">
          <table className="data_table">
            <thead>
              <tr>
                <th>Operation</th>
                <th className="align_center">Linked List</th>
                <th className="align_center">Array</th>
                <th>Why</th>
              </tr>
            </thead>
            <tbody>
              {operations.map((operation) => (
                <tr key={operation.name}>
                  <td>{operation.name}</td>
                  <td className="align_center mono">{operation.linked}</td>
                  <td className="align_center mono">{operation.array}</td>
                  <td className="cell_wide">{operation.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="panel_note">A linked list wins when slides are added or removed often in the middle of a presentation. An array wins when you need to jump straight to slide number k.</p>
      </div>
    </section>
  );
}
