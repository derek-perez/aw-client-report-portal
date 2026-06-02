/**
 * Sum numeric `balance` (or `zillowValue` for trust) across account items.
 * @param {Array<{ balance?: number, zillowValue?: number }>} items
 * @param {'balance' | 'zillowValue'} field
 */
function sumAccountValues(items, field = 'balance') {
  if (!Array.isArray(items)) return 0;
  return items.reduce((sum, item) => sum + (Number(item[field]) || 0), 0);
}

/**
 * SACS Excess = Inflow - Outflow
 */
function calculateSacsExcess(inflow, outflow) {
  return Number(inflow) - Number(outflow);
}

/**
 * Private Reserve Target = (6 × monthly expenses) + insurance deductibles
 */
function calculatePrivateReserveTarget(monthlyExpenses, insuranceDeductibles) {
  return 6 * Number(monthlyExpenses) + Number(insuranceDeductibles);
}

/**
 * Grand Total Net Worth = retirement + non-retirement + trust.
 * Liabilities are NOT subtracted.
 */
function calculateGrandTotalNetWorth(accountStructure) {
  const { retirement, nonRetirement, trust } = accountStructure;

  const retirementTotal =
    sumAccountValues(retirement?.client1) +
    sumAccountValues(retirement?.client2);

  const nonRetirementTotal = sumAccountValues(nonRetirement);
  const trustTotal = sumAccountValues(trust, 'zillowValue');

  return retirementTotal + nonRetirementTotal + trustTotal;
}

/**
 * Liabilities Total — reported separately, not netted against net worth.
 */
function calculateLiabilitiesTotal(liabilities) {
  return sumAccountValues(liabilities);
}

/**
 * Build full derived metrics for a client record.
 */
function buildClientMetrics(client) {
  const { staticProfile, accountStructure, sacs, reserves } = client;

  const monthlyExpenses = staticProfile.agreedExpenseBudget;

  return {
    sacsExcess: calculateSacsExcess(sacs.inflow, sacs.outflow),
    privateReserveTarget: calculatePrivateReserveTarget(
      monthlyExpenses,
      reserves.insuranceDeductibles
    ),
    grandTotalNetWorth: calculateGrandTotalNetWorth(accountStructure),
    liabilitiesTotal: calculateLiabilitiesTotal(accountStructure.liabilities),
  };
}

module.exports = {
  sumAccountValues,
  calculateSacsExcess,
  calculatePrivateReserveTarget,
  calculateGrandTotalNetWorth,
  calculateLiabilitiesTotal,
  buildClientMetrics,
};
