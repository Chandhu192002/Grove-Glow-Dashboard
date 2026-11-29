// Metric definitions follow DATA_DICTIONARY.md: only Completed rows count.

export function calculateMetrics(transactions) {
  let grossSales = 0;
  let completedOrders = 0;
  let unitsSold = 0;

  for (const t of transactions) {
    if (t.status !== 'Completed') continue;
    grossSales += t.total_inr;
    completedOrders += 1;
    unitsSold += t.quantity;
  }

  return {
    grossSales,
    completedOrders,
    averageOrderValue: completedOrders ? grossSales / completedOrders : 0,
    unitsSold,
  };
}

// Compares calculated metrics with summary_reference.json (AOV to 2 decimals).
export function matchesReference(metrics, reference) {
  if (!reference) return null;
  return {
    grossSales: metrics.grossSales === reference.gross_sales_inr,
    completedOrders: metrics.completedOrders === reference.completed_orders,
    averageOrderValue:
      Math.round(metrics.averageOrderValue * 100) / 100 === reference.average_order_value_inr,
    unitsSold: metrics.unitsSold === reference.units_sold,
  };
}
