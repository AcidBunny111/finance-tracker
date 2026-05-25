import React, { createContext, useContext, useState, useCallback } from 'react';
import axios from 'axios';

const FinanceContext = createContext();
export const useFinance = () => useContext(FinanceContext);

const INCOME_CATEGORIES  = ['Salary','Freelance','Business','Investment','Rental','Gift','Other'];
const EXPENSE_CATEGORIES = ['Food & Dining','Transport','Shopping','Entertainment','Healthcare','Education','Utilities','Rent','Travel','Other'];

export const FinanceProvider = ({ children }) => {
  const [incomes,  setIncomes]  = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [loading,  setLoading]  = useState(false);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [incRes, expRes] = await Promise.all([
        axios.get('/income'),
        axios.get('/expense'),
      ]);
      setIncomes(incRes.data);
      setExpenses(expRes.data);
    } catch (err) {
      console.error('Fetch error:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  const addIncome     = async (data) => { const r = await axios.post('/income', data);        setIncomes(p  => [r.data.income,   ...p]); };
  const updateIncome  = async (id, data) => { const r = await axios.put(`/income/${id}`, data);  setIncomes(p  => p.map(i => i._id === id ? r.data.income   : i)); };
  const deleteIncome  = async (id) => { await axios.delete(`/income/${id}`);                      setIncomes(p  => p.filter(i => i._id !== id)); };

  const addExpense    = async (data) => { const r = await axios.post('/expense', data);       setExpenses(p => [r.data.expense,  ...p]); };
  const updateExpense = async (id, data) => { const r = await axios.put(`/expense/${id}`, data); setExpenses(p => p.map(e => e._id === id ? r.data.expense  : e)); };
  const deleteExpense = async (id) => { await axios.delete(`/expense/${id}`);                     setExpenses(p => p.filter(e => e._id !== id)); };

  const totalIncome  = incomes.reduce((s, i) => s + i.amount, 0);
  const totalExpense = expenses.reduce((s, e) => s + e.amount, 0);
  const balance      = totalIncome - totalExpense;

  return (
    <FinanceContext.Provider value={{
      incomes, expenses, loading, fetchAll,
      addIncome, updateIncome, deleteIncome,
      addExpense, updateExpense, deleteExpense,
      totalIncome, totalExpense, balance,
      INCOME_CATEGORIES, EXPENSE_CATEGORIES,
    }}>
      {children}
    </FinanceContext.Provider>
  );
};
