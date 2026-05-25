import React, { useEffect, useState, useRef } from 'react';
import { useFinance } from '../context/FinanceContext';
import { useAuth } from '../context/AuthContext';
import {
  PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
} from 'recharts';
import { MdTrendingUp, MdTrendingDown, MdAccountBalance, MdSend } from 'react-icons/md';

const fmt = (v) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(v);
const fmtDate = (d) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

const PIE_COLORS = ['#9333ea','#a855f7','#c084fc','#d8b4fe','#e9d5ff','#f3e8ff','#7e22ce','#6b21a8'];
const BAR_COLORS = { income: '#10b981', expense: '#ef4444' };

export default function Dashboard() {
  const { incomes, expenses, totalIncome, totalExpense, balance, loading, fetchAll } = useFinance();
  const { user } = useAuth();

  // AI Insights state
  const [insights,      setInsights]      = useState(null);
  const [insightsLoading, setInsightsLoading] = useState(false);

  // Chatbot state
  const [chatOpen,   setChatOpen]   = useState(false);
  const [messages,   setMessages]   = useState([
    { role: 'ai', text: 'Hi! 👋 I\'m your AI financial advisor. Ask me anything about your finances!' }
  ]);
  const [chatInput,  setChatInput]  = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => { fetchAll(); }, [fetchAll]);
  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  // Generate AI insights when data loads
  useEffect(() => {
    if (incomes.length === 0 && expenses.length === 0) return;
    generateInsights();
  }, [incomes.length, expenses.length]);

  const generateInsights = async () => {
    setInsightsLoading(true);
    try {
      const summary = {
        totalIncome, totalExpense, balance,
        topExpenseCategory: getTopExpenseCategory(),
        savingsRate: totalIncome > 0 ? Math.round(((totalIncome - totalExpense) / totalIncome) * 100) : 0,
        expenseCount: expenses.length,
      };

      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'claude-sonnet-4-20250514',
          max_tokens: 300,
          messages: [{
            role: 'user',
            content: `You are a personal finance AI. Given this financial data: ${JSON.stringify(summary)}, provide exactly 3 short insights. Reply ONLY with valid JSON in this exact format:
{"insight1": "...", "status1": "positive|warning|negative", "insight2": "...", "status2": "positive|warning|negative", "insight3": "...", "status3": "positive|warning|negative"}`
          }]
        })
      });
      const data = await response.json();
      const text = data.content?.[0]?.text?.trim();
      const parsed = JSON.parse(text);
      setInsights(parsed);
    } catch (err) {
      setInsights({
        insight1: `Your savings rate is ${totalIncome > 0 ? Math.round(((totalIncome - totalExpense) / totalIncome) * 100) : 0}%`,
        status1: balance >= 0 ? 'positive' : 'negative',
        insight2: `You have ${expenses.length} expense records tracked`,
        status2: 'positive',
        insight3: `Top spending: ${getTopExpenseCategory() || 'No expenses yet'}`,
        status3: 'warning',
      });
    } finally {
      setInsightsLoading(false);
    }
  };

  const getTopExpenseCategory = () => {
    const cats = {};
    expenses.forEach(e => { cats[e.category] = (cats[e.category] || 0) + e.amount; });
    return Object.entries(cats).sort((a, b) => b[1] - a[1])[0]?.[0] || '';
  };

  // Chatbot send message
  const sendMessage = async () => {
    if (!chatInput.trim() || chatLoading) return;
    const userMsg = chatInput.trim();
    setChatInput('');
    setMessages(prev => [...prev, { role: 'user', text: userMsg }]);
    setChatLoading(true);

    try {
      const financeSummary = `User financial data: Total Income: ${fmt(totalIncome)}, Total Expenses: ${fmt(totalExpense)}, Balance: ${fmt(balance)}, Number of income records: ${incomes.length}, Number of expense records: ${expenses.length}, Top expense category: ${getTopExpenseCategory()}`;

      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'claude-sonnet-4-20250514',
          max_tokens: 200,
          system: `You are a friendly personal finance advisor inside a finance tracking app. ${financeSummary}. Give short, helpful, friendly advice. Max 2-3 sentences.`,
          messages: [{ role: 'user', content: userMsg }]
        })
      });
      const data = await response.json();
      const reply = data.content?.[0]?.text?.trim() || "I couldn't process that. Try asking something else!";
      setMessages(prev => [...prev, { role: 'ai', text: reply }]);
    } catch (err) {
      setMessages(prev => [...prev, { role: 'ai', text: 'Sorry, I had trouble connecting. Please try again!' }]);
    } finally {
      setChatLoading(false);
    }
  };

  // Build pie data
  const pieData = (() => {
    const cats = {};
    expenses.forEach(e => { cats[e.category] = (cats[e.category] || 0) + e.amount; });
    return Object.entries(cats).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value).slice(0, 8);
  })();

  // Build bar data (last 6 months)
  const barData = (() => {
    const months = {};
    for (let i = 5; i >= 0; i--) {
      const d = new Date(); d.setMonth(d.getMonth() - i);
      const key = d.toLocaleString('default', { month: 'short' });
      months[key] = { month: key, income: 0, expense: 0 };
    }
    incomes.forEach(inc => {
      const key = new Date(inc.date).toLocaleString('default', { month: 'short' });
      if (months[key]) months[key].income += inc.amount;
    });
    expenses.forEach(exp => {
      const key = new Date(exp.date).toLocaleString('default', { month: 'short' });
      if (months[key]) months[key].expense += exp.amount;
    });
    return Object.values(months);
  })();

  const recent = [...incomes.map(i => ({ ...i, type: 'income' })), ...expenses.map(e => ({ ...e, type: 'expense' }))]
    .sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 6);

  const CustomTooltip = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null;
    return (
      <div style={{ background: 'white', border: '1px solid var(--gray-200)', borderRadius: 8, padding: '10px 14px', fontSize: '0.82rem', boxShadow: 'var(--shadow-sm)' }}>
        <p style={{ color: 'var(--gray-500)', marginBottom: 4 }}>{label}</p>
        {payload.map((p, i) => <p key={i} style={{ color: p.fill, fontWeight: 600 }}>{p.name}: {fmt(p.value)}</p>)}
      </div>
    );
  };

  if (loading) return <div className="loading-screen"><div className="spinner"></div></div>;

  return (
    <div>
      {/* Header */}
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">Good to see you, {user?.name?.split(' ')[0]}! Here's your financial overview.</p>
      </div>

      {/* Summary Cards */}
      <div className="summary-grid">
        <div className="summary-card balance">
          <div className="summary-top">
            <span className="summary-label">Total Balance</span>
            <div className="summary-icon-box"><MdAccountBalance /></div>
          </div>
          <div className="summary-amount">{fmt(balance)}</div>
          <div className="summary-sub">{balance >= 0 ? '✅ You are in the green' : '⚠️ Expenses exceed income'}</div>
        </div>
        <div className="summary-card income">
          <div className="summary-top">
            <span className="summary-label">Total Income</span>
            <div className="summary-icon-box"><MdTrendingUp /></div>
          </div>
          <div className="summary-amount">{fmt(totalIncome)}</div>
          <div className="summary-sub">{incomes.length} income records</div>
        </div>
        <div className="summary-card expense">
          <div className="summary-top">
            <span className="summary-label">Total Expenses</span>
            <div className="summary-icon-box"><MdTrendingDown /></div>
          </div>
          <div className="summary-amount">{fmt(totalExpense)}</div>
          <div className="summary-sub">{expenses.length} expense records</div>
        </div>
      </div>

      {/* AI Insights */}
      <div className="ai-section">
        <div className="ai-header">
          <div className="ai-header-icon">🤖</div>
          <div>
            <div className="ai-header-title">AI Financial Insights</div>
            <div className="ai-header-sub">Powered by Claude AI — personalized analysis of your spending</div>
          </div>
        </div>
        {insightsLoading ? (
          <div className="ai-loading"><div className="spinner" style={{ width: 20, height: 20 }}></div> Analyzing your finances...</div>
        ) : insights ? (
          <div className="ai-insights-grid">
            {[1, 2, 3].map(n => (
              <div className="ai-insight-item" key={n}>
                <div className="ai-insight-label">💡 Insight {n}</div>
                <div className={`ai-insight-text ${insights[`status${n}`]}`}>{insights[`insight${n}`]}</div>
              </div>
            ))}
          </div>
        ) : (
          <div className="ai-loading">Add some transactions to get AI insights!</div>
        )}
      </div>

      {/* Charts */}
      <div className="charts-grid">
        {/* Bar Chart */}
        <div className="chart-card">
          <div className="chart-card-header">
            <span className="chart-card-title">📊 Income vs Expenses (6 Months)</span>
            <span className="chart-badge">Monthly</span>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={barData} barGap={4}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--gray-100)" />
              <XAxis dataKey="month" tick={{ fill: 'var(--gray-400)', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: 'var(--gray-400)', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={v => `$${v}`} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="income"  name="Income"  fill={BAR_COLORS.income}  radius={[4, 4, 0, 0]} />
              <Bar dataKey="expense" name="Expense" fill={BAR_COLORS.expense} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Pie Chart */}
        <div className="chart-card">
          <div className="chart-card-header">
            <span className="chart-card-title">🍩 Expenses by Category</span>
            <span className="chart-badge">Breakdown</span>
          </div>
          {pieData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={3} dataKey="value">
                  {pieData.map((entry, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                </Pie>
                <Tooltip formatter={v => fmt(v)} contentStyle={{ border: '1px solid var(--gray-200)', borderRadius: 8, fontSize: '0.82rem' }} />
                <Legend iconType="circle" iconSize={8} formatter={val => <span style={{ color: 'var(--gray-500)', fontSize: '0.78rem' }}>{val}</span>} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="empty-state" style={{ padding: '2rem' }}>
              <div className="empty-icon">📊</div><p>No expense data yet</p>
            </div>
          )}
        </div>
      </div>

      {/* AI Chatbot */}
      <div className="chatbot-section">
        <div className="chatbot-header" onClick={() => setChatOpen(!chatOpen)}>
          <div className="chatbot-header-icon">🤖</div>
          <div className="chatbot-header-info">
            <div className="chatbot-header-title">AI Financial Advisor</div>
            <div className="chatbot-header-sub">Ask anything about your finances</div>
          </div>
          <span className="chatbot-toggle">{chatOpen ? '▲' : '▼'}</span>
        </div>

        {chatOpen && (
          <>
            <div className="chatbot-messages">
              {messages.map((msg, i) => (
                <div key={i} className={`chat-msg ${msg.role}`}>
                  <div className="chat-avatar">{msg.role === 'ai' ? '🤖' : user?.name?.[0]?.toUpperCase()}</div>
                  <div className="chat-bubble">{msg.text}</div>
                </div>
              ))}
              {chatLoading && (
                <div className="chat-msg ai">
                  <div className="chat-avatar">🤖</div>
                  <div className="chat-bubble" style={{ color: 'var(--gray-400)' }}>Thinking...</div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
            <div className="chatbot-input-area">
              <input className="chatbot-input" placeholder="Ask e.g. 'Am I saving enough?' or 'Where am I spending most?'"
                value={chatInput} onChange={e => setChatInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && sendMessage()} />
              <button className="chatbot-send" onClick={sendMessage} disabled={chatLoading || !chatInput.trim()}>
                <MdSend />
              </button>
            </div>
          </>
        )}
      </div>

      {/* Recent Transactions */}
      <div className="section-card">
        <div className="section-header">
          <span className="section-title">Recent Transactions</span>
        </div>
        {recent.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">💳</div>
            <p>No transactions yet. Add your first income or expense!</p>
          </div>
        ) : recent.map(t => (
          <div key={t._id} className="transaction-item">
            <div className={`tx-icon ${t.type}`}>{t.type === 'income' ? <MdTrendingUp /> : <MdTrendingDown />}</div>
            <div className="tx-details">
              <div className="tx-title">{t.title}</div>
              <div className="tx-meta">{t.category} · {fmtDate(t.date)}</div>
            </div>
            <div className={`tx-amount ${t.type}`}>{t.type === 'income' ? '+' : '-'}{fmt(t.amount)}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
