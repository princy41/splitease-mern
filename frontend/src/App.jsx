import { useEffect, useState } from 'react';
import {
  Users,
  Plus,
  Trash2,
  ArrowRight,
  Wallet,
  CheckCircle2,
  Receipt,
  AlertCircle,
  Pencil,
} from 'lucide-react';
import {
  getGroups,
  createGroup,
  deleteGroup,
  getGroupDetails,
  addExpense,
  updateExpense,
  deleteExpense,
} from './services/api';

function App() {
  const [groups, setGroups] = useState([]);
  const [selectedGroupId, setSelectedGroupId] = useState(null);
  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Create Group form state
  const [groupName, setGroupName] = useState('');
  const [membersInput, setMembersInput] = useState('');

  // Add Expense form state
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [paidBy, setPaidBy] = useState('');
  const [splitBetween, setSplitBetween] = useState([]);
  
  // Add edit form state
  const [editingExpenseId, setEditingExpenseId] = useState(null);

  const loadGroups = async () => {
    try {
      const res = await getGroups();
      setGroups(res.data);
      if (res.data.length > 0 && !selectedGroupId) {
        setSelectedGroupId(res.data[0]._id);
      }
    } catch {
      setError('Failed to connect to backend. Make sure server is running on port 5000.');
    }
  };

  const loadGroupDetails = async (id) => {
    if (!id) return;
    setLoading(true);
    setError('');
    try {
      const res = await getGroupDetails(id);
      setDetails(res.data);
      setPaidBy(res.data.group.members[0] || '');
      setSplitBetween(res.data.group.members || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load group details');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let isMounted = true;
    const fetchInitialGroups = async () => {
      try {
        const res = await getGroups();
        if (!isMounted) return;
        setGroups(res.data);
        if (res.data.length > 0) {
          setSelectedGroupId(res.data[0]._id);
        }
      } catch {
        if (isMounted) {
          setError('Failed to connect to backend. Make sure server is running on port 5000.');
        }
      }
    };
    fetchInitialGroups();
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedGroupId) return;
    let isMounted = true;
    const fetchDetails = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await getGroupDetails(selectedGroupId);
        if (!isMounted) return;
        setDetails(res.data);
        setPaidBy(res.data.group.members[0] || '');
        setSplitBetween(res.data.group.members || []);
      } catch (err) {
        if (isMounted) {
          setError(err.response?.data?.message || 'Could not load group details');
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    fetchDetails();
    return () => {
      isMounted = false;
    };
  }, [selectedGroupId]);

  const handleCreateGroup = async (e) => {
    e.preventDefault();
    setError('');
    const members = membersInput
      .split(',')
      .map((m) => m.trim())
      .filter(Boolean);

    if (!groupName.trim() || members.length < 2) {
      setError('Enter a group name and at least 2 comma-separated members.');
      return;
    }

    try {
      const res = await createGroup({ name: groupName, members });
      setGroupName('');
      setMembersInput('');
      await loadGroups();
      setSelectedGroupId(res.data._id);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create group');
    }
  };

  const handleDeleteGroup = async (id) => {
    if (!window.confirm('Delete this group and all its expenses?')) return;
    try {
      await deleteGroup(id);
      const remaining = groups.filter((g) => g._id !== id);
      setGroups(remaining);
      if (selectedGroupId === id) {
        const nextId = remaining[0]?._id || null;
        setSelectedGroupId(nextId);
        if (!nextId) setDetails(null);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete group');
    }
  };

  const toggleSplitMember = (member) => {
    setSplitBetween((prev) =>
      prev.includes(member) ? prev.filter((m) => m !== member) : [...prev, member]
    );
  };

  const handleAddExpense = async (e) => {
    e.preventDefault();
    setError('');
    if (!description.trim() || !amount || Number(amount) <= 0 || splitBetween.length === 0) {
      setError('Fill description, a positive amount, and select at least 1 member.');
      return;
    }
    if (editingExpenseId) {
      // Update existing expense
      try {
        await updateExpense(selectedGroupId, editingExpenseId, {
          description,
          amount: Number(amount),
          paidBy,
          splitBetween,
        });
        setEditingExpenseId(null);
        setDescription('');
        setAmount('');
        setPaidBy('');
        setSplitBetween([]);
        await loadGroupDetails(selectedGroupId);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to update expense');
      }
    } else {
      // Add new expense
      try {
        await addExpense(selectedGroupId, {
          description,
          amount: Number(amount),
          paidBy,
          splitBetween,
        });
        setDescription('');
        setAmount('');
        await loadGroupDetails(selectedGroupId);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to add expense');
      }
    }
  };

  const handleDeleteExpense = async (expenseId) => {
    try {
      await deleteExpense(selectedGroupId, expenseId);
      await loadGroupDetails(selectedGroupId);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete expense');
    }
  };

  const startEditExpense = (expense) => {
    // Pre-fill the Add Expense form with the expense's current values
    setEditingExpenseId(expense._id);
    setDescription(expense.description);
    setAmount(String(expense.amount));
    setPaidBy(expense.paidBy || '');
    setSplitBetween([...expense.splitBetween]);
  };

  const cancelEdit = () => {
    setEditingExpenseId(null);
    setDescription('');
    setAmount('');
    setPaidBy('');
    setSplitBetween([]);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="bg-indigo-600 text-white p-2 rounded-lg">
              <Wallet className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-slate-900">SplitEase</h1>
              <p className="text-xs text-slate-500">Smart Group Expense & Debt Simplifier</p>
            </div>
          </div>
          <span className="text-xs font-medium bg-indigo-50 text-indigo-700 px-3 py-1 rounded-full">
            MERN Stack
          </span>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-6">
        {error && (
          <div className="mb-5 flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Sidebar: Groups */}
          <aside className="lg:col-span-4 space-y-5">
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
              <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2 mb-3">
                <Plus className="w-4 h-4 text-indigo-600" /> Create New Group
              </h2>
              <form onSubmit={handleCreateGroup} className="space-y-3">
                <input
                  type="text"
                  placeholder="Group Name (e.g. Goa Trip)"
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <input
                  type="text"
                  placeholder="Members (e.g. Princy, Amit, Neha)"
                  value={membersInput}
                  onChange={(e) => setMembersInput(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <button
                  type="submit"
                  className="w-full bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium py-2 rounded-lg transition"
                >
                  Create Group
                </button>
              </form>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
              <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2 mb-3">
                <Users className="w-4 h-4 text-indigo-600" /> Your Groups ({groups.length})
              </h2>
              {groups.length === 0 ? (
                <p className="text-sm text-slate-500">No groups yet. Create one above!</p>
              ) : (
                <ul className="space-y-2">
                  {groups.map((g) => (
                    <li
                      key={g._id}
                      onClick={() => setSelectedGroupId(g._id)}
                      className={`flex items-center justify-between p-3 rounded-lg cursor-pointer border transition ${
                        selectedGroupId === g._id
                          ? 'bg-indigo-50 border-indigo-300'
                          : 'bg-slate-50 border-transparent hover:bg-slate-100'
                      }`}
                    >
                      <div>
                        <p className="text-sm font-semibold text-slate-900">{g.name}</p>
                        <p className="text-xs text-slate-500">{g.members.join(', ')}</p>
                      </div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteGroup(g._id);
                        }}
                        className="text-slate-400 hover:text-red-600 p-1"
                        title="Delete group"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </aside>

          {/* Right Main Content: Group Details */}
          <section className="lg:col-span-8 space-y-6">
            {!details ? (
              <div className="bg-white rounded-xl border border-slate-200 p-12 text-center text-slate-500 shadow-sm">
                <Users className="w-10 h-10 mx-auto mb-3 text-slate-300" />
                <p className="text-sm">Select or create a group to track expenses and simplify debts.</p>
              </div>
            ) : loading ? (
              <div className="bg-white rounded-xl border border-slate-200 p-12 text-center text-slate-500">
                Loading group details...
              </div>
            ) : (
              <>
                {/* Summary Bar */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
                    <p className="text-xs font-medium text-slate-500 uppercase">Total Group Spend</p>
                    <p className="text-2xl font-bold text-slate-900 mt-1">
                      ₹{details.totalSpent.toLocaleString('en-IN')}
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      {details.expenses.length} recorded expense(s)
                    </p>
                  </div>
                  <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
                    <p className="text-xs font-medium text-slate-500 uppercase">
                      Simplified Settlements
                    </p>
                    <p className="text-2xl font-bold text-emerald-600 mt-1">
                      {details.settlements.length} Transaction(s)
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      Minimum transfers needed to settle all debts
                    </p>
                  </div>
                </div>

                {/* Member Net Balances */}
                <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
                  <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2 mb-3">
                    <Users className="w-4 h-4 text-indigo-600" /> Member Net Balances
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {Object.entries(details.balances || {}).map(([member, balance]) => {
                      const rounded = Math.round(balance * 100) / 100;
                      const isPositive = rounded > 0.01;
                      const isNegative = rounded < -0.01;

                      return (
                        <div
                          key={member}
                          className={`p-3 rounded-lg border text-center ${
                            isPositive
                              ? 'bg-emerald-50 border-emerald-200'
                              : isNegative
                              ? 'bg-rose-50 border-rose-200'
                              : 'bg-slate-50 border-slate-200'
                          }`}
                        >
                          <p className="text-sm font-semibold text-slate-900">{member}</p>
                          <p
                            className={`text-base font-bold mt-0.5 ${
                              isPositive
                                ? 'text-emerald-700'
                                : isNegative
                                ? 'text-rose-700'
                                : 'text-slate-600'
                            }`}
                          >
                            {isPositive
                              ? `+₹${rounded.toLocaleString('en-IN')}`
                              : isNegative
                              ? `-₹${Math.abs(rounded).toLocaleString('en-IN')}`
                              : '₹0 (Settled)'}
                          </p>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            {isPositive ? 'Gets back' : isNegative ? 'Owes' : 'All clear'}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Smart Settle-Up View */}
                <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
                  <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2 mb-3">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Who Owes Whom (Smart Settle-Up)
                  </h3>
                  {details.settlements.length === 0 ? (
                    <p className="text-sm text-emerald-700 bg-emerald-50 px-4 py-3 rounded-lg">
                      All settled up! Nobody owes anything in this group.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {details.settlements.map((s, idx) => (
                        <div
                          key={idx}
                          className="flex items-center justify-between bg-slate-50 border border-slate-200 px-4 py-3 rounded-lg"
                        >
                          <div className="flex items-center gap-2 text-sm">
                            <span className="font-semibold text-rose-600">{s.from}</span>
                            <ArrowRight className="w-4 h-4 text-slate-400" />
                            <span className="font-semibold text-emerald-600">{s.to}</span>
                          </div>
                          <span className="text-sm font-bold text-slate-900">
                            ₹{s.amount.toLocaleString('en-IN')}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Add Expense Form */}
                <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
                  <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2 mb-3">
                    <Receipt className="w-4 h-4 text-indigo-600" /> Add Expense to {details.group.name}
                  </h3>
                  <form onSubmit={handleAddExpense} className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <input
                        type="text"
                        placeholder="Description (e.g. Dinner)"
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        className="px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                      <input
                        type="number"
                        min="1"
                        placeholder="Amount (₹)"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        className="px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                      <select
                        value={paidBy}
                        onChange={(e) => setPaidBy(e.target.value)}
                        className="px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      >
                        {details.group.members.map((m) => (
                          <option key={m} value={m}>
                            Paid by: {m}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <p className="text-xs font-medium text-slate-600 mb-1.5">Split Equally Between:</p>
                      <div className="flex flex-wrap gap-2">
                        {details.group.members.map((m) => {
                          const active = splitBetween.includes(m);
                          return (
                            <button
                              type="button"
                              key={m}
                              onClick={() => toggleSplitMember(m)}
                              className={`text-xs px-3 py-1.5 rounded-full border font-medium transition ${
                                active
                                  ? 'bg-indigo-600 text-white border-indigo-600'
                                  : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
                              }`}
                            >
                              {m}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <button
                      type="submit"
                      className="bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium px-5 py-2 rounded-lg transition"
                    >
                      Add Expense
                    </button>
                  </form>
                </div>

                {/* Expenses List */}
                <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
                  <h3 className="text-sm font-semibold text-slate-900 mb-3">Expense History</h3>
                  {details.expenses.length === 0 ? (
                    <p className="text-sm text-slate-500">No expenses added yet.</p>
                  ) : (
                    <ul className="divide-y divide-slate-100">
                      {details.expenses.map((exp) => (
                        <li
                          key={exp._id}
                          className="py-3 flex items-center justify-between gap-4"
                        >
                          <div>
                            <p className="text-sm font-semibold text-slate-900">{exp.description}</p>
                            <p className="text-xs text-slate-500">
                              Paid by <span className="font-medium text-slate-700">{exp.paidBy}</span> • Split between {exp.splitBetween.join(', ')}
                            </p>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="text-sm font-bold text-slate-900">
                              ₹{exp.amount.toLocaleString('en-IN')}
                            </span>
                            <button
                              onClick={() => handleDeleteExpense(exp._id)}
                              className="text-slate-400 hover:text-red-600"
                              title="Delete expense"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => startEditExpense(exp)}
                              className="text-indigo-600 hover:text-indigo-800 p-1 rounded"
                              title="Edit expense"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}

export default App;