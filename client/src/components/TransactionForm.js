import React, { useState, useEffect } from 'react';

export default function TransactionForm({ type, categories, onSubmit, onCancel, initial }) {
  const [title,       setTitle]       = useState('');
  const [amount,      setAmount]      = useState('');
  const [category,    setCategory]    = useState('');
  const [date,        setDate]        = useState(new Date().toISOString().split('T')[0]);
  const [description, setDescription] = useState('');
  const [loading,     setLoading]     = useState(false);
  const [error,       setError]       = useState('');
  const [aiSuggested, setAiSuggested] = useState(false);
  const [aiLoading,   setAiLoading]   = useState(false);

  useEffect(() => {
    if (initial) {
      setTitle(initial.title || '');
      setAmount(initial.amount || '');
      setCategory(initial.category || '');
      setDate(initial.date ? initial.date.split('T')[0] : new Date().toISOString().split('T')[0]);
      setDescription(initial.description || '');
    }
  }, [initial]);

  // AI auto-categorize when user stops typing title
  const handleTitleBlur = async () => {
    if (!title || title.length < 3 || category) return;
    setAiLoading(true);
    try {
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'claude-sonnet-4-20250514',
          max_tokens: 50,
          messages: [{
            role: 'user',
            content: `You are a finance categorizer. Given this ${type} transaction title: "${title}", pick the SINGLE best category from this list: ${categories.join(', ')}. Reply with ONLY the category name, nothing else.`
          }]
        })
      });
      const data = await response.json();
      const suggested = data.content?.[0]?.text?.trim();
      if (suggested && categories.includes(suggested)) {
        setCategory(suggested);
        setAiSuggested(true);
      }
    } catch (err) {
      // AI failed silently, user can pick manually
    } finally {
      setAiLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title || !amount || !category || !date) return setError('Please fill all required fields');
    if (isNaN(amount) || Number(amount) <= 0) return setError('Amount must be a positive number');
    setLoading(true);
    try {
      await onSubmit({ title, amount: Number(amount), category, date, description });
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  const accentColor = type === 'expense' ? 'var(--red)' : 'var(--purple-600)';

  return (
    <form onSubmit={handleSubmit}>
      {error && <div className="error-msg">{error}</div>}

      <div className="form-group">
        <label className="form-label">Title *</label>
        <input type="text" className="form-input"
          placeholder={type === 'income' ? 'e.g. Monthly Salary' : 'e.g. Grocery Shopping'}
          value={title} onChange={e => setTitle(e.target.value)}
          onBlur={handleTitleBlur} required />
        {aiLoading && <p style={{ fontSize: '0.75rem', color: 'var(--purple-500)', marginTop: '0.3rem' }}>🤖 AI is suggesting a category...</p>}
      </div>

      <div className="two-col">
        <div className="form-group">
          <label className="form-label">Amount (USD) *</label>
          <input type="number" className="form-input" placeholder="0.00"
            min="0.01" step="0.01"
            value={amount} onChange={e => setAmount(e.target.value)} required />
        </div>
        <div className="form-group">
          <label className="form-label">Date *</label>
          <input type="date" className="form-input"
            value={date} onChange={e => setDate(e.target.value)} required />
        </div>
      </div>

      <div className="form-group">
        <label className="form-label">
          Category *
          {aiSuggested && <span className="ai-badge">🤖 AI suggested</span>}
        </label>
        <select className="form-input" value={category} onChange={e => { setCategory(e.target.value); setAiSuggested(false); }} required>
          <option value="">Select a category</option>
          {categories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
        </select>
      </div>

      <div className="form-group">
        <label className="form-label">Note (optional)</label>
        <input type="text" className="form-input" placeholder="Add a note..."
          value={description} onChange={e => setDescription(e.target.value)} />
      </div>

      <div className="modal-actions">
        <button type="button" className="btn btn-secondary" onClick={onCancel}>Cancel</button>
        <button type="submit" className="btn btn-primary"
          style={{ background: `linear-gradient(135deg, ${accentColor}, ${accentColor})` }}
          disabled={loading}>
          {loading ? 'Saving...' : initial ? 'Update' : `Add ${type === 'income' ? 'Income' : 'Expense'}`}
        </button>
      </div>
    </form>
  );
}
