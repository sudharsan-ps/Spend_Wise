export default function Filters({ categories, filters, onChange }) {
  const set = (k) => (e) => onChange({ ...filters, [k]: e.target.value });
  return (
    <div className="card filters">
      <input placeholder="Search title…" value={filters.q} onChange={set('q')} />
      <select value={filters.category} onChange={set('category')}>
        <option value="">All categories</option>
        {categories.map((c) => <option key={c}>{c}</option>)}
      </select>
      <input type="date" value={filters.from} onChange={set('from')} aria-label="From" />
      <input type="date" value={filters.to} onChange={set('to')} aria-label="To" />
      <button className="ghost" onClick={() => onChange({ q: '', category: '', from: '', to: '' })}>Clear</button>
    </div>
  );
}
