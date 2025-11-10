import { describe, expect, it } from 'vitest';
import { buildDashboardSummary } from '@/utils/analytics';

describe('buildDashboardSummary', () => {
  it('computes summary metrics correctly', () => {
    const orders = [
      { status: 'CONFIRMED' },
      { status: 'COMPLETED' },
      { status: 'IN_TRANSIT' }
    ];
    const shipments = [
      { trackingStatus: 'On-Time' },
      { trackingStatus: 'Delayed at hub' },
      { trackingStatus: 'Delivered' }
    ];
    const inventory = [
      { quantity: 30, reorderPoint: 50 },
      { quantity: 120, reorderPoint: 90 },
      { quantity: 10, reorderPoint: 10 }
    ];

    const summary = buildDashboardSummary(orders, shipments, inventory);

    expect(summary.totalOrders).toBe(3);
    expect(summary.activeOrders).toBe(2);
    expect(summary.delayedShipments).toBe(1);
    expect(summary.lowStock).toBe(2);
  });

  it('returns zeroes when data is empty', () => {
    const summary = buildDashboardSummary();
    expect(summary).toEqual({
      totalOrders: 0,
      activeOrders: 0,
      delayedShipments: 0,
      lowStock: 0
    });
  });
});
