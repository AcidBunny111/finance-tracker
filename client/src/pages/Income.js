import React, { useEffect, useState } from 'react';
import { useFinance } from '../context/FinanceContext';
import TransactionForm from '../components/TransactionForm';
import { MdTrendingUp, MdEdit, MdDelete, MdAdd, MdClose } from 'react-icons/md';

const fmt = (v) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(v);
const fmtDate = (d) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

export default function Income() {
  const { incomes, INCOME_CATEGORIES, totalIncome, loading, fetchAll, addIncome, updateIncome, deleteIncome } = useFinance();
  const [showAdd,     setShowAdd]     = useState(false);
  const [editing,     setEditing]     = useState(null);
  const [deleting,    setDeleting]    = useState(null);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  if (loading) return <div className="loading-screen"><div className="spinner"></div></div>;

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <div>
          <h1 className="page-title">Income</h1>
          <p className="page-subtitle">Track all your income sources</p>
        </div>
        <button className="btn btn-primary" style={{ width: 'auto' }} onClick={() => setShowAdd(true)}>
          <MdAdd /> Add Income
        </button>
      </div>

      {/* Stats */}
      <div className="summary-grid">
        <div className="summary-card income">
          <div className="summary-top"><span className="summary-label">Total Income</span><div className="summary-icon-box"><MdTrendingUp /></div></div>
          <div className="summary-amount">{fmt(totalIncome)}</div>
          <div className="summary-sub">{incomes.length} records</div>
        </div>
        <div className="summary-card" style={{ borderTop: '4px solid var(--purple-500)' }}>
          <div className="summary-top"><span className="summary-label">Average</span><div className="summary-icon-box" style={{ background: 'var(--purple-100)', color: 'var(--purple-600)' }}>📈</div></div>
          <div className="summary-amount" style={{ color: 'var(--purple-700)' }}>{incomes.length ? fmt(totalIncome / incomes.length) : '$0'}</div>
          <div className="summary-sub">per record</div>
        </div>
        <div className="summary-card" style={{ borderTop: '4px solid var(--yellow)' }}>
          <div className="summary-top"><span className="summary-label">Records</span><div className="summary-icon-box" style={{ background: '#fef3c7', color: 'var(--yellow)' }}>📋</div></div>
          <div className="summary-amount" style={{ color: 'var(--yellow)' }}>{incomes.length}</div>
          <div className="summary-sub">total entries</div>
        </div>
      </div>

      {/* List */}
      <div className="section-card">
        <div className="section-header"><span className="section-title">All Income Records</span></div>
        {incomes.length === 0 ? (
          <div className="empty-state"><div className="empty-icon">💰</div><p>No income records yet. Add your first one!</p></div>
        ) : incomes.map(inc => (
          <div key={inc._id} className="transaction-item">
            <div className="tx-icon income"><MdTrendingUp /></div>
            <div className="tx-details">
              <div className="tx-title">{inc.title}</div>
              <div className="tx-meta">{inc.category} · {fmtDate(inc.date)}{inc.description && ` · ${inc.description}`}</div>
            </div>
            <div className="tx-amount income">{fmt(inc.amount)}</div>
            <div className="tx-actions">
              <button className="btn-edit" onClick={() => setEditing(inc)}><MdEdit /></button>
              <button className="btn-danger" onClick={() => setDeleting(inc)}><MdDelete /></button>
            </div>
          </div>
        ))}
      </div>

      {/* Add Modal */}
      {showAdd && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowAdd(false)}>
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Add Income</h2>
              <button className="modal-close" onClick={() => setShowAdd(false)}><MdClose /></button>
            </div>
            <TransactionForm type="income" categories={INCOME_CATEGORIES}
              onSubmit={async (data) => { await addIncome(data); setShowAdd(false); }}
              onCancel={() => setShowAdd(false)} />
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {editing && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setEditing(null)}>
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Edit Income</h2>
              <button className="modal-close" onClick={() => setEditing(null)}><MdClose /></button>
            </div>
            <TransactionForm type="income" categories={INCOME_CATEGORIES} initial={editing}
              onSubmit={async (data) => { await updateIncome(editing._id, data); setEditing(null); }}
              onCancel={() => setEditing(null)} />
          </div>
        </div>
      )}

      {/* Delete Confirm */}
      {deleting && (
        <div className="modal-overlay">
          <div className="modal" style={{ maxWidth: 380 }}>
            <div className="modal-header"><h2 className="modal-title">Delete Income?</h2></div>
            <p style={{ color: 'var(--gray-500)', fontSize: '0.9rem' }}>Are you sure you want to delete <strong style={{ color: 'var(--gray-900)' }}>{deleting.title}</strong>? This cannot be undone.</p>
            <div className="modal-actions">
              <button className="btn btn-secondary" onClick={() => setDeleting(null)}>Cancel</button>
              <button className="btn btn-primary" style={{ background: 'var(--red)' }} onClick={async () => { await deleteIncome(deleting._id); setDeleting(null); }}>Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
