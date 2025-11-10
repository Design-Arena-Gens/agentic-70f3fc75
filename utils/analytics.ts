export interface OrderSummaryInput {
  status: string;
}

export interface ShipmentSummaryInput {
  trackingStatus: string;
}

export interface InventorySummaryInput {
  quantity: number;
  reorderPoint?: number;
}

export interface SummaryResult {
  totalOrders: number;
  activeOrders: number;
  delayedShipments: number;
  lowStock: number;
}

export function buildDashboardSummary(
  orders: OrderSummaryInput[] = [],
  shipments: ShipmentSummaryInput[] = [],
  inventory: InventorySummaryInput[] = []
): SummaryResult {
  const activeOrders = orders.filter((order) => order.status !== 'COMPLETED');
  const delayedShipments = shipments.filter((shipment) =>
    shipment.trackingStatus.toLowerCase().includes('delay')
  );
  const lowStock = inventory.filter((item) => {
    const threshold = item.reorderPoint ?? 0;
    return item.quantity <= threshold;
  });

  return {
    totalOrders: orders.length,
    activeOrders: activeOrders.length,
    delayedShipments: delayedShipments.length,
    lowStock: lowStock.length
  };
}
