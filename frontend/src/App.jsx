import { useEffect, useState, useCallback } from 'react';
import {
  Wallet,
  Plus,
  Users,
  Trash2,
  Pencil,
  CheckCircle2,
  ArrowRight,
  Receipt,
  X,
  TrendingUp,
  ArrowUpRight,
  ArrowDownLeft,
  Layers,
  Scale,
  LogOut,
} from 'lucide-react';
import {
  getGroups,
  createGroup,
  getGroupDetails,
  deleteGroup,
  addExpense,
  updateExpense,
  deleteExpense,
} from './services/api';
import AuthPage from './components/AuthPage';

const formatINR = (amount) => {
  const num = Number(amount) || 0;
  return `₹${Math.abs(num).toLocaleString('en-IN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
};

const avatarPalette = [
  'bg-teal-600 text-white',
  'bg-amber-500 text-white',
  'bg-cyan-700 text-white',
  'bg-rose-500 text-white',
  'bg-emerald-600 text-white',
  'bg-orange-500 text-white',
];

export default function App() {
  // Auth state
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('splitease_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [groups, setGroups] = useState([]);
  const [selectedGroupId, setSelectedGroupId] = useState(null);
  const [groupData, setGroupData] = useState(null);
  const [loadingGroups, setLoadingGroups] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'settle' | 'expenses'

  // Create Group form
  const [groupName, setGroupName] = useState('');
  const [membersInput, setMembersInput] = useState('');

  // Expense form (Add + Edit)
  const [editingExpenseId, setEditingExpenseId] = useState(null);
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [paidBy, setPaidBy] = useState('');
  const [splitBetween, setSplitBetween] = useState([]);

  const handleLogout = () => {
    localStorage.removeItem('splitease_token');
    localStorage.removeItem('splitease_user');
    setUser(null);
    setGroups([]);
    setSelectedGroupId(null);
    setGroupData(null);
  };

  const loadGroups = useCallback(async (preferredId = null) => {
    try {
      setError('');
      const { data } = await getGroups();
      setGroups(data);
      if (data.length > 0) {
        const nextId =
          preferredId && data.some((g) => g._id === preferredId)
            ? preferredId
            : data[0]._id;
        setSelectedGroupId((prev) => preferredId || prev || nextId);
      } else {
        setSelectedGroupId(null);
        setGroupData(null);
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Failed to load groups. Make sure the backend server is running.'
      );
    } finally {
      setLoadingGroups(false);
    }
  }, []);

  const loadGroupDetails = useCallback(async (id) => {
    if (!id) return;
    try {
      setError('');
      const { data } = await getGroupDetails(id);
      setGroupData(data);
      if (data?.group?.members?.length) {
        setPaidBy((prev) =>
          data.group.members.includes(prev) ? prev : data.group.members[0]
        );
        setSplitBetween((prev) => {
          const valid = prev.filter((m) => data.group.members.includes(m));
          return valid.length ? valid : data.group.members;
        });
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load group details.');
    }
  }, []);

  useEffect(() => {
    if (user) {
      loadGroups();
    }
  }, [user, loadGroups]);

  useEffect(() => {
    if (user && selectedGroupId) {
      setEditingExpenseId(null);
      setDescription('');
      setAmount('');
      loadGroupDetails(selectedGroupId);
    }
  }, [user, selectedGroupId, loadGroupDetails]);

  const resetExpenseForm = () => {
    setEditingExpenseId(null);
    setDescription('');
    setAmount('');
    if (groupData?.group?.members?.length) {
      setPaidBy(groupData.group.members[0]);
      setSplitBetween(groupData.group.members);
    }
  };

  const handleCreateGroup = async (e) => {
    e.preventDefault();
    const members = membersInput
      .split(',')
      .map((m) => m.trim())
      .filter(Boolean);

    if (!groupName.trim() || members.length < 2) {
      setError('Enter a group name and at least 2 comma-separated members.');
      return;
    }

    try {
      setError('');
      const { data } = await createGroup({ name: groupName.trim(), members });
      setGroupName('');
      setMembersInput('');
      await loadGroups(data._id);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not create group.');
    }
  };

  const handleDeleteGroup = async (e, id) => {
    e.stopPropagation();
    if (!window.confirm('Delete this group and all its expenses?')) return;
    try {
      setError('');
      await deleteGroup(id);
      const remaining = groups.filter((g) => g._id !== id);
      setGroups(remaining);
      if (selectedGroupId === id) {
        setSelectedGroupId(remaining[0]?._id || null);
        if (!remaining.length) setGroupData(null);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete group.');
    }
  };

  const toggleSplitMember = (member) => {
    setSplitBetween((prev) =>
      prev.includes(member) ? prev.filter((m) => m !== member) : [...prev, member]
    );
  };

  const handleEditClick = (exp) => {
    setEditingExpenseId(exp._id);
    setDescription(exp.description);
    setAmount(String(exp.amount));
    setPaidBy(exp.paidBy);
    setSplitBetween(exp.splitBetween);
    setActiveTab('overview');
  };

  const handleExpenseSubmit = async (e) => {
    e.preventDefault();
    const numAmount = Number(amount);
    if (
      !selectedGroupId ||
      !description.trim() ||
      !numAmount ||
      numAmount <= 0 ||
      splitBetween.length === 0
    ) {
      setError('Enter a description, a positive amount, and select at least 1 member.');
      return;
    }

    const payload = {
      description: description.trim(),
      amount: numAmount,
      paidBy,
      splitBetween,
    };

    try {
      setError('');
      if (editingExpenseId) {
        await updateExpense(selectedGroupId, editingExpenseId, payload);
      } else {
        await addExpense(selectedGroupId, payload);
      }
      resetExpenseForm();
      await loadGroupDetails(selectedGroupId);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not save expense.');
    }
  };

  const handleDeleteExpense = async (expenseId) => {
    try {
      setError('');
      await deleteExpense(selectedGroupId, expenseId);
      if (editingExpenseId === expenseId) resetExpenseForm();
      await loadGroupDetails(selectedGroupId);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not delete expense.');
    }
  };

  // Show Login / Signup page if not logged in
  if (!user) {
    return <AuthPage onAuthSuccess={(u) => setUser(u)} />;
  }

  const group = groupData?.group;
  const expenses = groupData?.expenses || [];
  const rawBalances = groupData?.balances;
  const balances = Array.isArray(rawBalances)
    ? rawBalances
    : rawBalances && typeof rawBalances === 'object'
    ? Object.entries(rawBalances).map(([member, balance]) => ({
        member,
        balance: Number(balance) || 0,
      }))
    : [];
  const settlements = groupData?.settlements || [];
  const totalSpent = groupData?.totalSpent || 0;

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#f6f9f8] via-[#fffdf9] to-[#eef6f5] text-stone-800 font-sans">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-teal-100 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-teal-600 to-emerald-500 text-white flex items-center justify-center shadow-sm shadow-teal-200">
              <Wallet size={20} strokeWidth={2.2} />
            </div>
            <div className="leading-tight">
              <h1 className="font-bold text-lg tracking-tight text-teal-950">SplitEase</h1>
              <p className="text-[11px] text-stone-500">
                Smart Group Expense &amp; Debt Simplifier
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            
            <span className="hidden sm:inline text-xs font-semibold text-teal-950">
              Hi, {user.name}
            </span>
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 px-3 py-1.5 rounded-full transition"
            >
              <LogOut size={13} /> Logout
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-5">
        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-700 px-4 py-3 rounded-xl text-sm flex items-center justify-between">
            <span>{error}</span>
            <button
              onClick={() => setError('')}
              className="p-1 rounded-md hover:bg-rose-100"
            >
              <X size={15} />
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT RAIL: Groups + Create */}
          <aside className="lg:col-span-3 space-y-4">
            {/* Groups List */}
            <div className="bg-white border border-teal-100/90 rounded-2xl p-4 shadow-sm space-y-3">
              <div className="flex items-center justify-between px-1">
                <h2 className="text-xs font-bold uppercase tracking-wider text-teal-800 flex items-center gap-1.5">
                  <Layers size={14} className="text-teal-600" /> Groups
                </h2>
                <span className="text-[11px] font-semibold bg-teal-50 text-teal-700 px-2 py-0.5 rounded-full">
                  {groups.length}
                </span>
              </div>

              {loadingGroups ? (
                <p className="text-xs text-stone-500 py-4 text-center">Loading...</p>
              ) : groups.length === 0 ? (
                <p className="text-xs text-stone-500 py-4 text-center">
                  No groups yet. Create one below.
                </p>
              ) : (
                <div className="space-y-1.5">
                  {groups.map((g) => {
                    const active = g._id === selectedGroupId;
                    return (
                      <div
                        key={g._id}
                        onClick={() => setSelectedGroupId(g._id)}
                        className={`cursor-pointer rounded-xl px-3 py-2.5 flex items-center justify-between gap-2 transition ${
                          active
                            ? 'bg-teal-600 text-white shadow-sm shadow-teal-200'
                            : 'hover:bg-teal-50 text-stone-800'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-sm truncate">{g.name}</p>
                          <p
                            className={`text-[11px] truncate ${
                              active ? 'text-teal-100' : 'text-stone-500'
                            }`}
                          >
                            {g.members.length} members • {g.members.join(', ')}
                          </p>
                        </div>
                        <button
                          onClick={(e) => handleDeleteGroup(e, g._id)}
                          className={`p-1.5 rounded-lg transition shrink-0 ${
                            active
                              ? 'text-teal-200 hover:text-white hover:bg-teal-500'
                              : 'text-stone-400 hover:text-rose-600 hover:bg-rose-50'
                          }`}
                          title="Delete group"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* New Group Form */}
            <form
              onSubmit={handleCreateGroup}
              className="bg-white border border-teal-100/90 rounded-2xl p-4 shadow-sm space-y-3"
            >
              <h2 className="text-xs font-bold uppercase tracking-wider text-teal-800 flex items-center gap-1.5 px-1">
                <Plus size={14} className="text-teal-600" /> New Group
              </h2>
              <input
                type="text"
                placeholder="Group name (e.g. Goa Trip)"
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
                className="w-full border border-stone-200 bg-stone-50/70 focus:bg-white rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 transition"
              />
              <input
                type="text"
                placeholder="Members (Princy, Amit, Neha)"
                value={membersInput}
                onChange={(e) => setMembersInput(e.target.value)}
                className="w-full border border-stone-200 bg-stone-50/70 focus:bg-white rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 transition"
              />
              <button
                type="submit"
                className="w-full bg-teal-600 hover:bg-teal-700 text-white font-semibold py-2 rounded-xl text-sm shadow-sm shadow-teal-200 transition"
              >
                Create Group
              </button>
            </form>
          </aside>

          {/* MAIN CONTENT */}
          <section className="lg:col-span-9 space-y-5">
            {!group ? (
              <div className="bg-white border border-dashed border-teal-200 rounded-2xl p-16 text-center">
                <Users size={38} className="mx-auto text-teal-300 mb-3" />
                <p className="font-semibold text-teal-950 text-lg">
                  Select or create a group
                </p>
                <p className="text-sm text-stone-500 mt-1">
                  Track expenses, view net balances, and get minimal settlements automatically.
                </p>
              </div>
            ) : (
              <>
                {/* Group Header + Stats Strip */}
                <div className="bg-white border border-teal-100/90 rounded-2xl p-5 sm:p-6 shadow-sm space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-teal-600">
                        Active Group
                      </p>
                      <h2 className="text-2xl font-bold text-teal-950 mt-0.5">
                        {group.name}
                      </h2>
                      <p className="text-xs text-stone-500 mt-1">
                        {group.members.join(' · ')}
                      </p>
                    </div>

                    <div className="flex items-center gap-3 flex-wrap">
                      <div className="bg-gradient-to-br from-teal-600 to-emerald-600 text-white px-5 py-3 rounded-xl min-w-[165px] shadow-sm shadow-teal-200">
                        <p className="text-[10px] uppercase tracking-wider text-teal-100 font-semibold flex items-center gap-1">
                          <TrendingUp size={12} className="text-amber-200" /> Total Spend
                        </p>
                        <p className="text-2xl font-bold mt-0.5">
                          {formatINR(totalSpent)}
                        </p>
                      </div>

                      <div className="bg-amber-50/80 border border-amber-200 px-5 py-3 rounded-xl min-w-[165px]">
                        <p className="text-[10px] uppercase tracking-wider text-amber-800 font-semibold">
                          Settlements
                        </p>
                        <p className="text-2xl font-bold text-amber-950 mt-0.5">
                          {settlements.length}{' '}
                          {settlements.length === 1 ? 'Transaction' : 'Transactions'}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Tabs */}
                  <div className="flex items-center gap-1.5 border-t border-teal-50 pt-4 flex-wrap">
                    {[
                      { id: 'overview', label: 'Overview & Add' },
                      { id: 'settle', label: `Settle Up (${settlements.length})` },
                      { id: 'expenses', label: `Expenses (${expenses.length})` },
                    ].map((tab) => (
                      <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`px-4 py-2 rounded-lg text-sm font-semibold transition ${
                          activeTab === tab.id
                            ? 'bg-teal-600 text-white shadow-sm shadow-teal-200'
                            : 'text-stone-600 hover:bg-teal-50 hover:text-teal-800'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* TAB 1: Overview (Balances + Add/Edit Expense) */}
                {activeTab === 'overview' && (
                  <div className="space-y-5">
                    {/* Member Balances */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                      {balances.map((b, idx) => {
                        const pos = b.balance > 0.01;
                        const neg = b.balance < -0.01;
                        return (
                          <div
                            key={b.member}
                            className="bg-white border border-teal-100 rounded-2xl p-4 shadow-sm flex flex-col justify-between gap-3"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <span
                                  className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                                    avatarPalette[idx % avatarPalette.length]
                                  }`}
                                >
                                  {b.member.charAt(0).toUpperCase()}
                                </span>
                                <span className="font-semibold text-sm text-stone-800 truncate">
                                  {b.member}
                                </span>
                              </div>
                              {pos ? (
                                <ArrowDownLeft size={16} className="text-emerald-600 shrink-0" />
                              ) : neg ? (
                                <ArrowUpRight size={16} className="text-rose-600 shrink-0" />
                              ) : null}
                            </div>

                            <div>
                              <p
                                className={`text-xl font-bold ${
                                  pos
                                    ? 'text-emerald-600'
                                    : neg
                                    ? 'text-rose-600'
                                    : 'text-teal-900'
                                }`}
                              >
                                {pos
                                  ? `+${formatINR(b.balance)}`
                                  : neg
                                  ? `-${formatINR(b.balance)}`
                                  : formatINR(0)}
                              </p>
                              <p className="text-[11px] font-medium text-stone-500 mt-0.5">
                                {pos ? 'Gets back' : neg ? 'Owes' : 'All settled'}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Add / Edit Expense Form */}
                    <form
                      onSubmit={handleExpenseSubmit}
                      className="bg-white border border-teal-100 rounded-2xl p-5 sm:p-6 shadow-sm space-y-4"
                    >
                      <div className="flex items-center justify-between">
                        <h3 className="font-bold text-teal-950 text-base">
                          {editingExpenseId ? 'Edit Expense' : 'Add New Expense'}
                        </h3>
                        {editingExpenseId && (
                          <button
                            type="button"
                            onClick={resetExpenseForm}
                            className="text-xs font-semibold text-teal-700 bg-teal-50 hover:bg-teal-100 px-3 py-1 rounded-lg inline-flex items-center gap-1"
                          >
                            <X size={13} /> Cancel Edit
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <input
                          type="text"
                          placeholder="What was it for? (e.g. Hotel)"
                          value={description}
                          onChange={(e) => setDescription(e.target.value)}
                          className="border border-stone-200 bg-stone-50/70 focus:bg-white rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 transition"
                        />
                        <input
                          type="number"
                          min="1"
                          step="0.01"
                          placeholder="Amount (₹)"
                          value={amount}
                          onChange={(e) => setAmount(e.target.value)}
                          className="border border-stone-200 bg-stone-50/70 focus:bg-white rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 transition"
                        />
                        <select
                          value={paidBy}
                          onChange={(e) => setPaidBy(e.target.value)}
                          className="border border-stone-200 bg-stone-50/70 focus:bg-white rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 transition"
                        >
                          {group.members.map((m) => (
                            <option key={m} value={m}>
                              Paid by {m}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-bold uppercase tracking-wider text-stone-400 mr-1">
                            Split:
                          </span>
                          {group.members.map((m) => (
                            <button
                              type="button"
                              key={m}
                              onClick={() => toggleSplitMember(m)}
                              className={`px-3 py-1 rounded-full text-xs font-semibold border transition ${
                                splitBetween.includes(m)
                                  ? 'bg-teal-600 text-white border-teal-600'
                                  : 'bg-white text-stone-600 border-stone-200 hover:border-teal-400'
                              }`}
                            >
                              {m}
                            </button>
                          ))}
                        </div>

                        <button
                          type="submit"
                          className="bg-teal-600 hover:bg-teal-700 text-white font-semibold px-6 py-2.5 rounded-xl text-sm shadow-sm shadow-teal-200 transition"
                        >
                          {editingExpenseId ? 'Update Expense' : 'Save Expense'}
                        </button>
                      </div>
                    </form>
                  </div>
                )}

                {/* TAB 2: Settle Up */}
                {activeTab === 'settle' && (
                  <div className="bg-white border border-teal-100 rounded-2xl p-6 shadow-sm space-y-4">
                    <h3 className="font-bold text-teal-950 text-base flex items-center gap-2">
                      <CheckCircle2 size={18} className="text-teal-600" /> Who Owes Whom
                    </h3>
                    {settlements.length === 0 ? (
                      <div className="bg-teal-50 border border-teal-200 rounded-xl p-8 text-center text-teal-800 font-medium">
                        Everyone is all settled up!
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        {settlements.map((s, idx) => (
                          <div
                            key={idx}
                            className="bg-stone-50/70 border border-teal-100 rounded-xl px-5 py-4 flex items-center justify-between text-sm"
                          >
                            <div className="flex items-center gap-3 font-semibold">
                              <span className="bg-rose-100 text-rose-800 px-3 py-1 rounded-lg">
                                {s.from}
                              </span>
                              <ArrowRight size={16} className="text-stone-400" />
                              <span className="bg-teal-100 text-teal-800 px-3 py-1 rounded-lg">
                                {s.to}
                              </span>
                            </div>
                            <span className="font-bold text-teal-950 text-lg">
                              {formatINR(s.amount)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* TAB 3: Expenses */}
                {activeTab === 'expenses' && (
                  <div className="bg-white border border-teal-100 rounded-2xl p-6 shadow-sm space-y-3">
                    <h3 className="font-bold text-teal-950 text-base flex items-center gap-2">
                      <Receipt size={18} className="text-teal-600" /> Expense History
                    </h3>
                    {expenses.length === 0 ? (
                      <p className="text-sm text-stone-500 py-8 text-center">
                        No expenses recorded yet.
                      </p>
                    ) : (
                      <ul className="divide-y divide-stone-100">
                        {expenses.map((exp) => (
                          <li
                            key={exp._id}
                            className="py-3.5 flex items-center justify-between gap-4 hover:bg-teal-50/50 px-2 -mx-2 rounded-xl transition"
                          >
                            <div>
                              <p className="font-semibold text-stone-900 text-sm">
                                {exp.description}
                              </p>
                              <p className="text-xs text-stone-500 mt-0.5">
                                Paid by{' '}
                                <span className="font-semibold text-teal-700">
                                  {exp.paidBy}
                                </span>{' '}
                                • Split: {exp.splitBetween.join(', ')}
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-teal-950 text-sm mr-2">
                                {formatINR(exp.amount)}
                              </span>
                              <button
                                onClick={() => handleEditClick(exp)}
                                className="text-stone-400 hover:text-teal-600 hover:bg-teal-50 p-1.5 rounded-lg transition"
                                title="Edit expense"
                              >
                                <Pencil size={15} />
                              </button>
                              <button
                                onClick={() => handleDeleteExpense(exp._id)}
                                className="text-stone-400 hover:text-rose-600 hover:bg-rose-50 p-1.5 rounded-lg transition"
                                title="Delete expense"
                              >
                                <Trash2 size={15} />
                              </button>
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}