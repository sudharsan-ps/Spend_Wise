import { useCallback, useEffect, useState } from 'react';
import { api } from './api/client';
import ExpenseForm from './components/ExpenseForm';
import ExpenseList from './components/ExpenseList';
import Filters from './components/Filters';
import Summary from './components/Summary';

export default function App() {
  const [categories, setCategories] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [summary, setSummary] = useState(null);
  const [filters, setFilters] = useState({ q: '', category: '', from: '', to: '' });
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const [list, sum] = await Promise.all([api.list(filters), api.summary(filters)]);
      setExpenses(list);
      setSummary(sum);
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => { api.categories().then(setCategories).catch((e) => setError(e.message)); }, []);
  useEffect(() => { const t = setTimeout(load, 200); return () => clearTimeout(t); }, [load]); // debounce search typing

  const save = async (data) => {
    if (editing) await api.update(editing._id, data);
    else await api.create(data);
    setEditing(null);
    await load();
  };

  const remove = async (e) => {
    if (!window.confirm(`Delete "${e.title}"?`)) return;
    try { await api.remove(e._id); if (editing?._id === e._id) setEditing(null); await load(); }
    catch (err) { setError(err.message); }
  };

  return (
    <main>
      <header><h1>💸 SpendWise</h1><p className="muted">Track where your money goes.</p></header>
      {error && <div className="banner" role="alert">{error}</div>}
      <div className="grid">
        <aside>
          <ExpenseForm categories={categories} editing={editing} onSubmit={save} onCancel={() => setEditing(null)} />
          <Summary summary={summary} />
        </aside>
        <section>
          <Filters categories={categories} filters={filters} onChange={setFilters} />
          {loading ? <div className="card muted">Loading…</div> : <ExpenseList expenses={expenses} onEdit={setEditing} onDelete={remove} />}
        </section>
      </div>
    </main>
  );
}
