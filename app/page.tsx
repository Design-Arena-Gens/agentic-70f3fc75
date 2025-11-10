'use client';

import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { format, formatDistanceToNow } from 'date-fns';
import {
  fetchOrders,
  fetchShipments,
  fetchCarriers,
  fetchInventory,
  fetchTrackingEvents,
  login,
  logout,
  requestOptimization
} from '@/utils/api';
import { useSessionStore } from '@/store/useSessionStore';
import type { SessionUser } from '@/store/useSessionStore';
import { clsx } from 'clsx';
import { buildDashboardSummary } from '@/utils/analytics';

interface ApiOrder {
  id: string;
  orderNumber: string;
  customerRef?: string;
  pickupDate?: string;
  deliveryDate?: string;
  amount?: number;
  status: string;
  priority: string;
  shipments: ApiShipment[];
  createdAt: string;
}

interface ApiShipment {
  id: string;
  shipmentNumber: string;
  origin: string;
  destination: string;
  trackingStatus: string;
  mode: string;
  carrier?: {
    name: string;
  };
  eta?: string;
  actualDelivery?: string;
  createdAt: string;
}

interface ApiCarrier {
  id: string;
  name: string;
  modes: string[];
  shipments: ApiShipment[];
}

interface InventoryItem {
  id: string;
  sku: string;
  warehouse: string;
  quantity: number;
  safetyStock: number;
  reorderPoint: number;
  updatedAt: string;
}

interface TrackingEvent {
  _id: string;
  shipmentId: string;
  status: string;
  location?: string;
  happenedAt: string;
}

function SummaryCard({
  title,
  value,
  delta,
  accent = 'bg-ocean-500'
}: {
  title: string;
  value: string;
  delta?: string;
  accent?: string;
}) {
  return (
    <div className="card p-6 space-y-4">
      <span className="text-sm uppercase tracking-wide text-slate-400">{title}</span>
      <div className="flex items-baseline gap-2">
        <span className="text-3xl font-semibold text-white">{value}</span>
        {delta ? <span className="text-xs text-emerald-400">▲ {delta}</span> : null}
      </div>
      <div className={clsx('h-1 rounded-full', accent)} />
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-white">{title}</h2>
      </div>
      <div className="card p-4">{children}</div>
    </section>
  );
}

function ShipmentsTable({ shipments }: { shipments: ApiShipment[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="min-w-full text-left text-sm">
        <thead className="text-slate-400">
          <tr>
            <th className="px-4 py-2 font-medium">Shipment</th>
            <th className="px-4 py-2 font-medium">Route</th>
            <th className="px-4 py-2 font-medium">Carrier</th>
            <th className="px-4 py-2 font-medium">Mode</th>
            <th className="px-4 py-2 font-medium">Status</th>
            <th className="px-4 py-2 font-medium">ETA</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800 text-slate-200">
          {shipments.map((shipment) => (
            <tr key={shipment.id} className="hover:bg-slate-900/60 transition-colors">
              <td className="px-4 py-3 font-medium">{shipment.shipmentNumber}</td>
              <td className="px-4 py-3">
                <div className="flex flex-col">
                  <span>{shipment.origin}</span>
                  <span className="text-xs text-slate-400">→ {shipment.destination}</span>
                </div>
              </td>
              <td className="px-4 py-3">{shipment?.carrier?.name ?? '—'}</td>
              <td className="px-4 py-3">
                <span className="rounded-full bg-slate-800 px-3 py-1 text-xs uppercase tracking-wide">
                  {shipment.mode}
                </span>
              </td>
              <td className="px-4 py-3">
                <span
                  className={clsx(
                    'rounded-full px-3 py-1 text-xs font-medium uppercase',
                    shipment.trackingStatus === 'Delivered'
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : shipment.trackingStatus === 'Delayed'
                        ? 'bg-amber-500/20 text-amber-300'
                        : 'bg-ocean-500/20 text-ocean-200'
                  )}
                >
                  {shipment.trackingStatus}
                </span>
              </td>
              <td className="px-4 py-3">
                {shipment.eta ? format(new Date(shipment.eta), 'MMM dd, yyyy HH:mm') : '—'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function OrdersTable({ orders }: { orders: ApiOrder[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="min-w-full text-left text-sm">
        <thead className="text-slate-400">
          <tr>
            <th className="px-4 py-2 font-medium">Order</th>
            <th className="px-4 py-2 font-medium">Customer Ref</th>
            <th className="px-4 py-2 font-medium">Status</th>
            <th className="px-4 py-2 font-medium">Priority</th>
            <th className="px-4 py-2 font-medium">Amount</th>
            <th className="px-4 py-2 font-medium">Shipments</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800 text-slate-200">
          {orders.map((order) => (
            <tr key={order.id} className="hover:bg-slate-900/60 transition-colors">
              <td className="px-4 py-3 font-medium">{order.orderNumber}</td>
              <td className="px-4 py-3">{order.customerRef ?? '—'}</td>
              <td className="px-4 py-3 uppercase text-xs">
                <span className="rounded-full bg-slate-800 px-3 py-1">{order.status}</span>
              </td>
              <td className="px-4 py-3 uppercase text-xs">
                <span
                  className={clsx(
                    'rounded-full px-3 py-1',
                    order.priority === 'CRITICAL'
                      ? 'bg-rose-500/20 text-rose-300'
                      : order.priority === 'HIGH'
                        ? 'bg-amber-500/20 text-amber-300'
                        : 'bg-slate-800 text-slate-200'
                  )}
                >
                  {order.priority}
                </span>
              </td>
              <td className="px-4 py-3">{order.amount ? `$${order.amount.toFixed(2)}` : '—'}</td>
              <td className="px-4 py-3">{order.shipments.length}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function TrackingTimeline({ events }: { events: TrackingEvent[] }) {
  if (!events.length) {
    return <p className="text-sm text-slate-400">No tracking events found.</p>;
  }
  return (
    <ol className="space-y-3 text-sm text-slate-200">
      {events.map((event) => (
        <li key={event._id} className="flex items-start gap-3">
          <span className="mt-1 flex h-2 w-2 rounded-full bg-ocean-400" />
          <div className="flex-1">
            <p className="font-medium text-white">{event.status}</p>
            <p className="text-xs text-slate-400">
              {event.location ? `${event.location} • ` : ''}
              {formatDistanceToNow(new Date(event.happenedAt), { addSuffix: true })}
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
}

function CarriersGrid({ carriers }: { carriers: ApiCarrier[] }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {carriers.map((carrier) => {
        const onTimeRatio =
          carrier.shipments.length === 0
            ? 1
            : carrier.shipments.filter((s) => s.trackingStatus === 'Delivered').length /
              carrier.shipments.length;
        return (
          <div key={carrier.id} className="card p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-white">{carrier.name}</h3>
              <span className="text-xs text-slate-400">{carrier.shipments.length} shipments</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {carrier.modes.map((mode) => (
                <span key={mode} className="rounded-full bg-slate-800 px-3 py-1 text-xs uppercase">
                  {mode}
                </span>
              ))}
            </div>
            <div>
              <p className="text-xs text-slate-400 uppercase">On-time delivery</p>
              <div className="mt-2 h-2 w-full rounded-full bg-slate-800">
                <div
                  className="h-2 rounded-full bg-emerald-400 transition-all"
                  style={{ width: `${Math.round(onTimeRatio * 100)}%` }}
                />
              </div>
              <p className="mt-1 text-xs text-slate-300">{Math.round(onTimeRatio * 100)}%</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function InventoryTable({ items }: { items: InventoryItem[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="min-w-full text-left text-sm">
        <thead className="text-slate-400">
          <tr>
            <th className="px-4 py-2 font-medium">SKU</th>
            <th className="px-4 py-2 font-medium">Warehouse</th>
            <th className="px-4 py-2 font-medium">Quantity</th>
            <th className="px-4 py-2 font-medium">Reorder Point</th>
            <th className="px-4 py-2 font-medium">Updated</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800 text-slate-200">
          {items.map((item) => (
            <tr key={item.id} className="hover:bg-slate-900/60 transition-colors">
              <td className="px-4 py-3 font-medium">{item.sku}</td>
              <td className="px-4 py-3">{item.warehouse}</td>
              <td className="px-4 py-3">{item.quantity}</td>
              <td className="px-4 py-3">
                {item.reorderPoint}{' '}
                {item.quantity <= item.reorderPoint ? (
                  <span className="ml-2 rounded-full bg-rose-500/20 px-2 py-1 text-xs text-rose-300">
                    Restock
                  </span>
                ) : null}
              </td>
              <td className="px-4 py-3 text-xs text-slate-400">
                {formatDistanceToNow(new Date(item.updatedAt), { addSuffix: true })}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function DashboardPage() {
  const queryClient = useQueryClient();
  const { token, user, setSession, clearSession } = useSessionStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [selectedShipmentId, setSelectedShipmentId] = useState<string | null>(null);

  useEffect(() => {
    const storedToken = window.localStorage.getItem('tms_token');
    const storedUser = window.localStorage.getItem('tms_user');
    if (storedToken && storedUser) {
      try {
        const parsedUser = JSON.parse(storedUser) as SessionUser;
        setSession(storedToken, parsedUser);
      } catch (error) {
        console.error('Failed to restore session', error);
      }
    }
  }, [setSession]);

  const { data: orders } = useQuery({
    queryKey: ['orders'],
    queryFn: fetchOrders,
    enabled: Boolean(token)
  });

  const { data: shipments } = useQuery({
    queryKey: ['shipments'],
    queryFn: fetchShipments,
    enabled: Boolean(token)
  });

  const { data: carriers } = useQuery({
    queryKey: ['carriers'],
    queryFn: fetchCarriers,
    enabled: Boolean(token)
  });

  const { data: inventory } = useQuery({
    queryKey: ['inventory'],
    queryFn: fetchInventory,
    enabled: Boolean(token)
  });

  const { data: trackingEvents } = useQuery({
    queryKey: ['tracking-events', selectedShipmentId],
    queryFn: () => fetchTrackingEvents(selectedShipmentId ?? undefined),
    enabled: Boolean(token)
  });

  const loginMutation = useMutation({
    mutationFn: login,
    onSuccess: (data) => {
      setSession(data.token, data.user);
      queryClient.invalidateQueries();
    }
  });

  const optimizationMutation = useMutation({
    mutationFn: requestOptimization
  });

  const summary = useMemo(
    () =>
      buildDashboardSummary(
        orders ?? [],
        shipments ?? [],
        inventory?.map((item: InventoryItem) => ({
          quantity: item.quantity,
          reorderPoint: item.reorderPoint
        })) ?? []
      ),
    [orders, shipments, inventory]
  );

  const handleLogout = () => {
    logout();
    clearSession();
    queryClient.clear();
  };

  if (!token) {
    return (
      <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-6 px-6">
        <div className="card space-y-6 p-8">
          <div>
            <h1 className="text-2xl font-semibold text-white">TransitFlow Control Tower</h1>
            <p className="text-sm text-slate-400">
              Sign in with your enterprise credentials to orchestrate multimodal logistics.
            </p>
          </div>
          <form
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              loginMutation.mutate({ email, password });
            }}
          >
            <div className="space-y-2">
              <label className="text-xs text-slate-400 uppercase tracking-wide">Email</label>
              <input value={email} onChange={(event) => setEmail(event.target.value)} type="email" required />
            </div>
            <div className="space-y-2">
              <label className="text-xs text-slate-400 uppercase tracking-wide">Password</label>
              <input
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                type="password"
                required
              />
            </div>
            <button
              type="submit"
              className="w-full rounded-lg bg-ocean-500 py-3 text-sm font-semibold text-white hover:bg-ocean-400 transition"
              disabled={loginMutation.isPending}
            >
              {loginMutation.isPending ? 'Securing access…' : 'Enter Control Tower'}
            </button>
            {loginMutation.isError ? (
              <p className="text-xs text-rose-300">
                {(loginMutation.error as Error).message ?? 'Unable to authenticate'}
              </p>
            ) : null}
          </form>
        </div>
      </main>
    );
  }

  const activeShipments =
    shipments?.filter((shipment: ApiShipment) => shipment.trackingStatus.toLowerCase() !== 'delivered') ?? [];

  return (
    <main className="mx-auto flex min-h-screen max-w-7xl flex-col gap-8 px-6 py-10">
      <header className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-semibold text-white">Mission Control</h1>
          <p className="text-sm text-slate-400">
            Coordinating air, sea, rail, and road operations in real time.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-right">
            <p className="text-sm font-medium text-white">
              {user?.name ?? user?.email ?? 'Operations Lead'}
            </p>
            <p className="text-xs text-slate-400 uppercase">{user?.role}</p>
          </div>
          <button
            onClick={handleLogout}
            className="rounded-lg border border-slate-700 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-slate-300 hover:bg-slate-900 transition"
          >
            Sign out
          </button>
        </div>
      </header>

      <section className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <SummaryCard title="Total Orders" value={summary.totalOrders.toString()} delta="+8% WoW" />
        <SummaryCard
          title="Active Orders"
          value={summary.activeOrders.toString()}
          delta="62 in SLA"
          accent="bg-emerald-500"
        />
        <SummaryCard
          title="Delayed Shipments"
          value={summary.delayedShipments.toString()}
          delta="3 resolved"
          accent="bg-rose-500"
        />
        <SummaryCard
          title="Low Stock Alerts"
          value={summary.lowStock.toString()}
          delta="Autoreplenish enabled"
          accent="bg-amber-500"
        />
      </section>

      <Section title="Live Shipments">
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <p className="text-sm text-slate-400">
              Monitoring {shipments?.length ?? 0} lanes with multimodal coverage.
            </p>
            <div className="flex flex-wrap gap-3">
              <button
                onClick={() => {
                  if (!activeShipments.length) return;
                  optimizationMutation.mutate({
                    shipmentIds: activeShipments.map((shipment: ApiShipment) => shipment.id),
                    strategy: 'TIME'
                  });
                }}
                className="rounded-lg bg-ocean-500 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-white hover:bg-ocean-400 transition disabled:cursor-not-allowed disabled:bg-slate-700"
                disabled={!activeShipments.length || optimizationMutation.isPending}
              >
                {optimizationMutation.isPending ? 'Optimizing…' : 'Optimize Active Network'}
              </button>
              <select
                className="bg-slate-900 text-xs uppercase"
                value={selectedShipmentId ?? ''}
                onChange={(event) => setSelectedShipmentId(event.target.value || null)}
              >
                <option value="">All Shipments</option>
                {shipments?.map((shipment: ApiShipment) => (
                  <option key={shipment.id} value={shipment.id}>
                    {shipment.shipmentNumber}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <ShipmentsTable shipments={shipments ?? []} />
        </div>
      </Section>

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <Section title="Orders Pipeline">
            <OrdersTable orders={orders ?? []} />
          </Section>
          <Section title="Inventory Position">
            <InventoryTable items={inventory ?? []} />
          </Section>
        </div>
        <div className="space-y-6">
          <Section title="Tracking Timeline">
            <TrackingTimeline events={trackingEvents ?? []} />
          </Section>
          <Section title="Carrier Performance">
            <CarriersGrid carriers={carriers ?? []} />
          </Section>
        </div>
      </div>
    </main>
  );
}
