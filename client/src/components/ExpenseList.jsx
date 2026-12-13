const fmt = (n) => n.toLocaleString(undefined, { style: 'currency', currency: 'USD' });

export default function ExpenseList({ expenses, onEdit, onDelete }) {
  if (!expenses.length) return <div className="card muted">No expenses found. Add one to get started.</div>;
  return (
    <div className="card">
      <table>
        <thead><tr><th>Date</th><th>Title</th><th>Category</th><th className="num">Amount</th><th /></tr></thead>
        <tbody>
          {expenses.map((e) => (
            <tr key={e._id}>
              <td>{new Date(e.date).toISOString().slice(0, 10)}</td>
              <td>{e.title}{e.note && <div className="muted">{e.note}</div>}</td>
              <td><span className="tag">{e.category}</span></td>
              <td className="num">{fmt(e.amount)}</td>
              <td className="actions">
                <button className="ghost" onClick={() => onEdit(e)}>Edit</button>
                <button className="danger" onClick={() => onDelete(e)}>Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
