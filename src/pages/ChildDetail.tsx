import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { getChild, getTransactions, addTransaction, deleteTransaction, editTransaction, type Child, type Transaction } from '../lib/db';
import { useAuth } from '../context/AuthContext';

export default function ChildDetail() {
  const { user } = useAuth();
  const { id } = useParams<{ id: string }>();
  const [child, setChild] = useState<Child | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);

  const [showForm, setShowForm] = useState(false);
  const [transactionType, setTransactionType] = useState<'credit' | 'debit'>('credit');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [transactionDate, setTransactionDate] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);

  useEffect(() => {
    if (!id) return;

    let unsubTransactions: () => void;

    const unsubChild = getChild(id, (data) => {
      setChild(data);
      if (data) {
        unsubTransactions = getTransactions(id, (txs) => {
          setTransactions(txs);
          setLoading(false);
        });
      } else {
        setLoading(false);
      }
    });

    return () => {
      unsubChild();
      if (unsubTransactions) unsubTransactions();
    };
  }, [id]);

  // Initialize date to today in YYYY-MM-DD format for the input
  useEffect(() => {
    if (showForm && !transactionDate) {
      const today = new Date();
      setTransactionDate(today.toISOString().split('T')[0]);
    }
  }, [showForm, transactionDate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !amount || isNaN(Number(amount))) return;

    setIsSubmitting(true);
    try {
      const numAmount = Number(amount);
      const finalAmount = transactionType === 'credit' ? numAmount : -numAmount;
      
      let customDateObj = new Date();
      if (transactionDate) {
        // Parse the YYYY-MM-DD string as a local date
        const [year, month, day] = transactionDate.split('-').map(Number);
        customDateObj = new Date(year, month - 1, day);
      }

      if (editingTransaction) {
        await editTransaction(
          id,
          editingTransaction.id,
          finalAmount,
          description || (transactionType === 'credit' ? 'Added Funds' : 'Recorded Spend'),
          customDateObj
        );
      } else {
        await addTransaction(
          id, 
          finalAmount, 
          description || (transactionType === 'credit' ? 'Added Funds' : 'Recorded Spend'), 
          'one-off',
          customDateObj,
          user?.email || undefined
        );
      }
      setShowForm(false);
      setAmount('');
      setDescription('');
      setTransactionDate('');
      setEditingTransaction(null);
    } catch (error) {
      console.error("Error saving transaction", error);
      alert("Failed to save transaction");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEdit = (tx: Transaction) => {
    setEditingTransaction(tx);
    setTransactionType(tx.amount >= 0 ? 'credit' : 'debit');
    setAmount(Math.abs(tx.amount).toString());
    setDescription(tx.description);
    if (tx.date?.toDate) {
      const date = tx.date.toDate();
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      setTransactionDate(`${year}-${month}-${day}`);
    }
    setShowForm(true);
  };

  const handleDelete = async (tx: Transaction) => {
    if (!id) return;
    if (window.confirm('Are you sure you want to delete this transaction? This will update the balance.')) {
      try {
        await deleteTransaction(id, tx.id);
      } catch (error) {
        console.error("Error deleting transaction", error);
        alert("Failed to delete transaction");
      }
    }
  };

  if (loading) return <div className="p-4">Loading child details...</div>;
  if (!child) return <div className="p-4">Child not found. <Link to="/" className="text-blue-600 underline">Go back</Link></div>;

  return (
    <div className="p-4 max-w-lg mx-auto pb-20">
      <div className="mb-6 flex items-center">
        <Link to="/" className="text-blue-600 hover:text-blue-800 mr-4 flex items-center">
          <svg className="w-5 h-5 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
          Back
        </Link>
      </div>

      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 text-center mb-6">
        <h1 className="text-3xl font-bold capitalize text-gray-800 mb-2">{child.name}</h1>
        <div className={`text-5xl font-extrabold ${child.balance >= 0 ? 'text-green-600' : 'text-red-600'}`}>
          ${child.balance.toFixed(2)}
        </div>
      </div>

      <div className="flex gap-4 mb-8">
        <button 
          onClick={() => { setEditingTransaction(null); setTransactionType('credit'); setShowForm(true); setAmount(''); setDescription(''); setTransactionDate(''); }}
          className="flex-1 bg-green-600 text-white py-3 rounded-lg shadow font-semibold hover:bg-green-700"
        >
          Add Funds
        </button>
        <button 
          onClick={() => { setEditingTransaction(null); setTransactionType('debit'); setShowForm(true); setAmount(''); setDescription(''); setTransactionDate(''); }}
          className="flex-1 bg-red-600 text-white py-3 rounded-lg shadow font-semibold hover:bg-red-700"
        >
          Record Spend
        </button>
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl p-6 w-full max-w-sm">
            <h2 className="text-xl font-bold mb-4">
              {editingTransaction ? 'Edit Transaction' : (transactionType === 'credit' ? 'Add Funds' : 'Record Spend')}
            </h2>
            <form onSubmit={handleSubmit}>
              <div className="mb-4">
                <label className="block text-gray-700 text-sm font-bold mb-2">Amount ($)</label>
                <input 
                  type="number" 
                  step="0.01" 
                  min="0.01"
                  value={amount} 
                  onChange={(e) => setAmount(e.target.value)} 
                  className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
                  required
                />
              </div>
              <div className="mb-4">
                <label className="block text-gray-700 text-sm font-bold mb-2">Date</label>
                <input 
                  type="date" 
                  value={transactionDate} 
                  onChange={(e) => setTransactionDate(e.target.value)} 
                  className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline bg-white"
                  required
                />
              </div>
              <div className="mb-6">
                <label className="block text-gray-700 text-sm font-bold mb-2">Description</label>
                <input 
                  type="text" 
                  value={description} 
                  onChange={(e) => setDescription(e.target.value)} 
                  className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
                  placeholder={transactionType === 'credit' ? 'e.g. Birthday money' : 'e.g. Toys'}
                  required
                />
              </div>
              <div className="flex gap-3">
                <button 
                  type="button" 
                  onClick={() => setShowForm(false)}
                  className="flex-1 bg-gray-200 text-gray-800 py-2 rounded hover:bg-gray-300"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  disabled={isSubmitting}
                  className={`flex-1 text-white py-2 rounded ${transactionType === 'credit' ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700'}`}
                >
                  {isSubmitting ? 'Saving...' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div>
        <h2 className="text-xl font-bold mb-4 text-gray-800">Recent Transactions</h2>
        {transactions.length === 0 ? (
          <p className="text-gray-500 text-center py-4 bg-gray-50 rounded-lg">No transactions yet.</p>
        ) : (
          <div className="space-y-3">
            {transactions.map(tx => (
              <div key={tx.id} className="bg-white p-4 rounded-lg shadow-sm border border-gray-100 flex justify-between items-center">
                <div>
                  <p className="font-semibold text-gray-800">{tx.description}</p>
                  <p className="text-xs text-gray-500">
                    {tx.date?.toDate ? tx.date.toDate().toLocaleDateString() : 'Just now'} • {tx.type === 'recurring' ? 'Recurring' : 'One-off'}
                    {tx.type === 'recurring' ? ' • System' : tx.createdBy && ` • by ${tx.createdBy === 'drbobstone@gmail.com' ? 'bob' : tx.createdBy === 'erinmariestone@gmail.com' ? 'erin' : tx.createdBy.split('@')[0]}`}
                  </p>
                </div>
                <div className="flex flex-col items-end">
                  <div className={`font-bold ${tx.amount >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {tx.amount > 0 ? '+' : ''}{tx.amount.toFixed(2)}
                  </div>
                  <div className="flex gap-2 mt-1">
                    <button onClick={() => handleEdit(tx)} className="text-xs text-blue-600 hover:text-blue-800">Edit</button>
                    <button onClick={() => handleDelete(tx)} className="text-xs text-red-600 hover:text-red-800">Delete</button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
