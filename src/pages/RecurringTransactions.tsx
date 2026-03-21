import { useEffect, useState } from 'react';
import { 
  getChildren, 
  getRecurringTransactions, 
  addRecurringTransaction, 
  deleteRecurringTransaction,
  type Child,
  type RecurringTransaction 
} from '../lib/db';
import { useAuth } from '../context/AuthContext';

const DAYS_OF_WEEK = [
  'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'
];

export default function RecurringTransactions() {
  const { user } = useAuth();
  const [children, setChildren] = useState<Child[]>([]);
  const [transactions, setTransactions] = useState<RecurringTransaction[]>([]);
  const [loading, setLoading] = useState(true);

  const [childId, setChildId] = useState('');
  const [amount, setAmount] = useState('');
  const [amountType, setAmountType] = useState<'fixed' | 'age-based'>('fixed');
  const [birthDate, setBirthDate] = useState('');
  const [description, setDescription] = useState('Weekly Allowance');
  const [dayOfWeek, setDayOfWeek] = useState('6'); // Default to Saturday
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const unsubChildren = getChildren(setChildren);
    const unsubTransactions = getRecurringTransactions((txs) => {
      setTransactions(txs);
      setLoading(false);
    });

    return () => {
      unsubChildren();
      unsubTransactions();
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!childId) return;
    if (amountType === 'fixed' && (!amount || isNaN(Number(amount)))) return;
    if (amountType === 'age-based' && !birthDate) return;

    setIsSubmitting(true);
    try {
      await addRecurringTransaction(
        childId,
        amountType === 'fixed' ? Number(amount) : 0,
        description,
        Number(dayOfWeek),
        user?.email || undefined,
        amountType,
        amountType === 'age-based' ? birthDate : undefined
      );
      setAmount('');
      setBirthDate('');
      // Keep other fields as they are for convenience
    } catch (error) {
      console.error("Error adding recurring transaction", error);
      alert("Failed to add recurring transaction");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm("Are you sure you want to delete this recurring transaction?")) {
      await deleteRecurringTransaction(id);
    }
  };

  const getChildName = (id: string) => {
    const child = children.find(c => c.id === id);
    return child ? child.name : 'Unknown';
  };

  if (loading) return <div className="p-4">Loading recurring transactions...</div>;

  return (
    <div className="p-4 max-w-lg mx-auto pb-20">
      <h1 className="text-2xl font-bold mb-6">Recurring Transactions</h1>

      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 mb-8">
        <h2 className="text-lg font-semibold mb-4 text-gray-800">Add New Allowance</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-gray-700 text-sm font-bold mb-2">Child</label>
            <select 
              value={childId}
              onChange={(e) => setChildId(e.target.value)}
              className="shadow border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline bg-white capitalize"
              required
            >
              <option value="">Select Child</option>
              {children.map(child => (
                <option key={child.id} value={child.id}>{child.name}</option>
              ))}
            </select>
          </div>

          <div className="flex gap-4 mb-4">
            <div className="flex-1">
              <label className="block text-gray-700 text-sm font-bold mb-2">Type</label>
              <select 
                value={amountType}
                onChange={(e) => setAmountType(e.target.value as 'fixed' | 'age-based')}
                className="shadow border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline bg-white"
              >
                <option value="fixed">Fixed Amount</option>
                <option value="age-based">Calculated by Age ($1/yr)</option>
              </select>
            </div>
            <div className="flex-1">
              <label className="block text-gray-700 text-sm font-bold mb-2">Day of Week</label>
              <select 
                value={dayOfWeek}
                onChange={(e) => setDayOfWeek(e.target.value)}
                className="shadow border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline bg-white"
                required
              >
                {DAYS_OF_WEEK.map((day, index) => (
                  <option key={index} value={index}>{day}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex gap-4">
            {amountType === 'fixed' ? (
              <div className="flex-1">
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
            ) : (
              <div className="flex-1">
                <label className="block text-gray-700 text-sm font-bold mb-2">Child's Birth Date</label>
                <input 
                  type="date" 
                  value={birthDate} 
                  onChange={(e) => setBirthDate(e.target.value)} 
                  className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline bg-white"
                  required
                />
              </div>
            )}
          </div>

          <div>
            <label className="block text-gray-700 text-sm font-bold mb-2">Description</label>
            <input 
              type="text" 
              value={description} 
              onChange={(e) => setDescription(e.target.value)} 
              className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
              required
            />
          </div>

          <button 
            type="submit" 
            disabled={isSubmitting}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline mt-4"
          >
            {isSubmitting ? 'Saving...' : 'Save Allowance'}
          </button>
        </form>
      </div>

      <div>
        <h2 className="text-xl font-bold mb-4 text-gray-800">Current Allowances</h2>
        {transactions.length === 0 ? (
          <p className="text-gray-500 text-center py-4 bg-gray-50 rounded-lg">No recurring transactions configured.</p>
        ) : (
          <div className="space-y-3">
            {transactions.map(tx => (
              <div key={tx.id} className="bg-white p-4 rounded-lg shadow-sm border border-gray-100 flex justify-between items-center">
                <div>
                  <p className="font-semibold text-gray-800 capitalize">{getChildName(tx.childId)}: {tx.description}</p>
                  <p className="text-sm text-gray-500">
                    Every {DAYS_OF_WEEK[tx.dayOfWeek]}
                    {tx.amountType === 'age-based' && ' • $1/yr age'}
                    {tx.createdBy && ` • by ${tx.createdBy === 'drbobstone@gmail.com' ? 'bob' : tx.createdBy === 'erinmariestone@gmail.com' ? 'erin' : tx.createdBy.split('@')[0]}`}
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <div className="font-bold text-green-600">
                    {tx.amountType === 'age-based' ? 'Age' : `$${tx.amount.toFixed(2)}`}
                  </div>
                  <button 
                    onClick={() => handleDelete(tx.id)}
                    className="text-red-500 hover:text-red-700 p-1"
                    title="Delete"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
