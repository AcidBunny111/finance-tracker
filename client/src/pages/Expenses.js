import React, { useEffect, useState } from 'react';
import { useFinance } from '../context/FinanceContext';
import TransactionForm from '../components/TransactionForm';
import { MdTrendingDown, MdEdit, MdDelete, MdAdd, MdClose } from 'react-icons/md';

const fmt = (v) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(v);
const fmtDate = (d) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

export default function Expenses() {
  const { expenses, EXPENSE_CATEGORIES, totalExpense, loading, fetchAll, addExpense, updateExpense, deleteExpense } = useFinance();
  const [showAdd,  setShowAdd]  = useState(false);
  const [editing,  setEditing]  = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [filter,   setFilter]   = useState('');

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const filtered = filter ? expenses.filter(e => e.category === filter) : expenses;

  if (loading) return <div className="loading-screen"><div className="spinner"></div></div>;

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <div>
          <h1 className="page-title">Expenses</h1>
          <p className="page-subtitle">Manage and track your spending</p>
        </div>
        <button className="btn btn-primary" style={{ width: 'auto', background: 'linear-gradient(135deg, var(--red), #f87171)' }} onClick={() => setShowAdd(true)}>
          <MdAdd /> Add Expense
        </button>
      </div>

      {/* Stats */}
      <div className="summary-grid">
        <div className="summary-card expense">
          <div className="summary-top"><span className="summary-label">Total Expenses</span><div className="summary-icon-box"><MdTrendingDown /></div></div>
          <div className="summary-amount">{fmt(totalExpense)}</div>
          <div className="summary-sub">{expenses.length} records</div>
        </div>
        <div className="summary-card" style={{ borderTop: '4px solid var(--purple-500)' }}>
          <div className="summary-top"><span className="summary-label">Average</span><div className="summary-icon-box" style={{ background: 'var(--purple-100)', color: 'var(--purple-600)' }}>📉</div></div>
          <div className="summary-amount" style={{ color: 'var(--purple-700)' }}>{expenses.length ? fmt(totalExpense / expenses.length) : '$0'}</div>
          <div className="summary-sub">per record</div>
        </div>
        <div className="summary-card" style={{ borderTop: '4px solid var(--yellow)' }}>
          <div className="summary-top"><span className="summary-label">Categories</span><div className="summary-icon-box" style={{ background: '#fef3c7', color: 'var(--yellow)' }}>🏷️</div></div>
          <div className="summary-amount" style={{ color: 'var(--yellow)' }}>{new Set(expenses.map(e => e.category)).size}</div>
          <div className="summary-sub">unique categories</div>
        </div>
      </div>

      {/* List */}
      <div className="section-card">
        <div className="section-header">
          <span className="section-title">All Expense Records</span>
          <select className="form-input" style={{ width: 'auto', padding: '0.35rem 0.75rem', fontSize: '0.82rem' }}
            value={filter} onChange={e => setFilter(e.target.value)}>
            <option value="">All Categories</option>
            {EXPENSE_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        {filtered.length === 0 ? (
          <div className="empty-state"><div className="empty-icon">🧾</div><p>{filter ? `No expenses in "${filter}"` : 'No expense records yet!'}</p></div>
        ) : filtered.map(exp => (
          <div key={exp._id} className="transaction-item">
            <div className="tx-icon expense"><MdTrendingDown /></div>
            <div className="tx-details">
              <div className="tx-title">{exp.title}</div>
              <div className="tx-meta">{exp.category} · {fmtDate(exp.date)}{exp.description && ` · ${exp.description}`}</div>
            </div>
            <div className="tx-amount expense">{fmt(exp.amount)}</div>
            <div className="tx-actions">
              <button className="btn-edit" onClick={() => setEditing(exp)}><MdEdit /></button>
              <button className="btn-danger" onClick={() => setDeleting(exp)}><MdDelete /></button>
            </div>
          </div>
        ))}
      </div>

      {showAdd && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowAdd(false)}>
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Add Expense</h2>
              <button className="modal-close" onClick={() => setShowAdd(false)}><MdClose /></button>
            </div>
            <TransactionForm type="expense" categories={EXPENSE_CATEGORIES}
              onSubmit={async (data) => { await addExpense(data); setShowAdd(false); }}
              onCancel={() => setShowAdd(false)} />
          </div>
        </div>
      )}

      {editing && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setEditing(null)}>
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Edit Expense</h2>
              <button className="modal-close" onClick={() => setEditing(null)}><MdClose /></button>
            </div>
            <TransactionForm type="expense" categories={EXPENSE_CATEGORIES} initial={editing}
              onSubmit={async (data) => { await updateExpense(editing._id, data); setEditing(null); }}
              onCancel={() => setEditing(null)} />
          </div>
        </div>
      )}

      {deleting && (
        <div className="modal-overlay">
          <div className="modal" style={{ maxWidth: 380 }}>
            <div className="modal-header"><h2 className="modal-title">Delete Expense?</h2></div>
            <p style={{ color: 'var(--gray-500)', fontSize: '0.9rem' }}>Are you sure you want to delete <strong style={{ color: 'var(--gray-900)' }}>{deleting.title}</strong>? This cannot be undone.</p>
            <div className="modal-actions">
              <button className="btn btn-secondary" onClick={() => setDeleting(null)}>Cancel</button>
              <button className="btn btn-primary" style={{ background: 'var(--red)' }} onClick={async () => { await deleteExpense(deleting._id); setDeleting(null); }}>Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
