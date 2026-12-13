import { useState, useEffect } from 'react';

const today = () => new Date().toISOString().slice(0, 10);
const empty = { title: '', amount: '', category: 'Other', date: today(), note: '' };

export default function ExpenseForm({ categories, editing, onSubmit, onCancel }) {
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setErrors({});
    setForm(editing ? { ...editing, date: editing.date.slice(0, 10) } : { ...empty, date: today() });
  }, [editing]);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const validate = () => {
    const e = {};
    if (form.title.trim().length < 2) e.title = 'Title must be at least 2 characters';
    if (!(Number(form.amount) > 0)) e.amount = 'Amount must be greater than 0';
    if (!form.date) e.date = 'Date is required';
    return e;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    const local = validate();
    setErrors(local);
    if (Object.keys(local).length) return;
    setBusy(true);
    try {
      await onSubmit({ ...form, amount: Number(form.amount) });
      if (!editing) setForm({ ...empty, date: today() });
    } catch (err) {
      setErrors(err.details || { form: err.message }); // server-side errors, per field
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="card form" onSubmit={submit} noValidate>
      <h2>{editing ? 'Edit expense' : 'Add expense'}</h2>
      {errors.form && <p className="error">{errors.form}</p>}
      <label>Title<input value={form.title} onChange={set('title')} maxLength={80} />
        {errors.title && <span className="error">{errors.title}</span>}</label>
      <div className="row">
        <label>Amount<input type="number" step="0.01" value={form.amount} onChange={set('amount')} />
          {errors.amount && <span className="error">{errors.amount}</span>}</label>
        <label>Date<input type="date" value={form.date} onChange={set('date')} />
          {errors.date && <span className="error">{errors.date}</span>}</label>
      </div>
      <label>Category
        <select value={form.category} onChange={set('category')}>
          {categories.map((c) => <option key={c}>{c}</option>)}
        </select></label>
      <label>Note<input value={form.note} onChange={set('note')} maxLength={200} />
        {errors.note && <span className="error">{errors.note}</span>}</label>
      <div className="row">
        <button disabled={busy}>{busy ? 'Saving…' : editing ? 'Save changes' : 'Add'}</button>
        {editing && <button type="button" className="ghost" onClick={onCancel}>Cancel</button>}
      </div>
    </form>
  );
}
