function simplifyDebts(members, expenses) {
  const balances = {};

  // हर मेंबर का बैलेंस 0 से शुरू करें
  members.forEach((member) => {
    balances[member] = 0;
  });

  // हर खर्च का हिसाब जोड़ें
  expenses.forEach(({ amount, paidBy, splitBetween }) => {
    const share = amount / splitBetween.length;
    balances[paidBy] = (balances[paidBy] || 0) + amount;

    splitBetween.forEach((person) => {
      balances[person] = (balances[person] || 0) - share;
    });
  });

  const debtors = [];   // जिन्हें पैसे देने हैं (negative balance)
  const creditors = []; // जिन्हें पैसे लेने हैं (positive balance)

  Object.entries(balances).forEach(([person, net]) => {
    const rounded = Math.round(net * 100) / 100;
    if (rounded < -0.01) debtors.push({ person, amount: Math.abs(rounded) });
    else if (rounded > 0.01) creditors.push({ person, amount: rounded });
  });

  // बड़े अमाउंट पहले सॉर्ट करें (greedy optimization)
  debtors.sort((a, b) => b.amount - a.amount);
  creditors.sort((a, b) => b.amount - a.amount);

  const transactions = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const settleAmount = Math.min(debtors[i].amount, creditors[j].amount);
    const roundedSettle = Math.round(settleAmount * 100) / 100;

    if (roundedSettle > 0) {
      transactions.push({
        from: debtors[i].person,
        to: creditors[j].person,
        amount: roundedSettle,
      });
    }

    debtors[i].amount -= settleAmount;
    creditors[j].amount -= settleAmount;

    if (debtors[i].amount < 0.01) i++;
    if (creditors[j].amount < 0.01) j++;
  }

  return { balances, transactions };
}

module.exports = simplifyDebts;