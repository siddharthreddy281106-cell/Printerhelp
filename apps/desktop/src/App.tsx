import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  Order,
  PaymentStatus,
  Printer,
  PrintJob,
  ShopAuthSessionDTO,
  ShopSettings,
} from '@printerhelp/shared';
import {
  Bell,
  CheckCircle2,
  HelpCircle,
  Inbox,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Printer as PrinterIcon,
  QrCode,
  RefreshCw,
  Settings,
  WifiOff,
} from 'lucide-react';
import { desktopApi, DesktopApiError } from './lib/desktop-api';
import { desktopNativeBridge } from './lib/tauri-bridge';
import { AuthView } from './components/AuthView';
import { OrderDetailPanel } from './components/OrderDetailPanel';
import { QrCodeSection } from './components/QrCodeSection';
import { PrintersSection } from './components/PrintersSection';
import { SettingsSection } from './components/SettingsSection';
import { OrderStatusBadge, PrintJobStatusBadge } from './components/StatusBadge';

type NavSection =
  | 'dashboard'
  | 'new_orders'
  | 'printing_queue'
  | 'completed_orders'
  | 'qr_code'
  | 'printers'
  | 'settings'
  | 'help';

const NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'new_orders', label: 'New Orders', icon: Inbox },
  { id: 'printing_queue', label: 'Printing Queue', icon: ListChecks },
  { id: 'completed_orders', label: 'Completed Orders', icon: CheckCircle2 },
  { id: 'qr_code', label: 'QR Code', icon: QrCode },
  { id: 'printers', label: 'Printers', icon: PrinterIcon },
  { id: 'settings', label: 'Settings', icon: Settings },
  { id: 'help', label: 'Help & Support', icon: HelpCircle },
];

function playNotificationBeep() {
  try {
    const AudioCtx = window.AudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = 660;
    gain.gain.value = 0.08;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.16);
  } catch {
    // Ignore audio context restrictions
  }
}

export function App() {
  const [session, setSession] = useState<ShopAuthSessionDTO | null>(null);
  const [activeNav, setActiveNav] = useState<NavSection>('dashboard');
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);

  const [orders, setOrders] = useState<Order[]>([]);
  const [printJobs, setPrintJobs] = useState<PrintJob[]>([]);
  const [printers, setPrinters] = useState<Printer[]>([]);
  const [printerBridgeNotice, setPrinterBridgeNotice] = useState<string | null>(null);

  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );
  const [syncError, setSyncError] = useState<string | null>(null);
  const [busyOrderAction, setBusyOrderAction] = useState(false);
  const [bannerMessage, setBannerMessage] = useState<string | null>(null);

  const seenOrderIdsRef = useRef<Set<string>>(new Set());
  const inFlightApprovalsRef = useRef<Set<string>>(new Set());

  const refreshPrinters = useCallback(async () => {
    if (!session) return;
    const detected = await desktopNativeBridge.listPrinters();
    setPrinterBridgeNotice(detected.error);
    if (detected.printers.length > 0) {
      const mapped: Printer[] = detected.printers.map((p, idx) => ({
        id: `local-${p.systemName}`,
        shopId: session.shop.id,
        systemName: p.systemName,
        displayName: p.displayName,
        isDefault: p.isDefault || idx === 0,
        isOnline: p.isOnline,
        isAvailable: p.isAvailable,
        capabilities: p.capabilities,
        lastCheckedAt: new Date().toISOString(),
      }));
      setPrinters(mapped);
      try {
        await desktopApi.syncPrinters(session.accessToken, {
          printers: detected.printers,
        });
      } catch {
        // Non-blocking sync failure
      }
    }
  }, [session]);

  const syncOrdersAndJobs = useCallback(async () => {
    if (!session) return;
    try {
      const [ordersRes, jobsRes] = await Promise.all([
        desktopApi.listOrders(session.accessToken),
        desktopApi.listPrintJobs(session.accessToken),
      ]);
      setOrders(ordersRes.orders);
      setPrintJobs(jobsRes.printJobs);
      setSyncError(null);
      setIsOnline(true);

      // Deduplicated notifications for newly arrived submitted orders
      for (const order of ordersRes.orders) {
        if (order.status === 'submitted' && !seenOrderIdsRef.current.has(order.id)) {
          seenOrderIdsRef.current.add(order.id);
          setBannerMessage(`New print order received: ${order.orderCode}`);
          if (session.settings.soundNotificationsEnabled) {
            playNotificationBeep();
          }
          if (
            session.settings.desktopNotificationsEnabled &&
            typeof Notification !== 'undefined' &&
            Notification.permission === 'granted'
          ) {
            new Notification('New Print Request', {
              body: `Order ${order.orderCode} (${order.totalFiles} file(s))`,
            });
          }
        }
      }
    } catch (err) {
      if (err instanceof DesktopApiError && err.status === 401) {
        setSession(null);
        return;
      }
      setSyncError(
        err instanceof DesktopApiError
          ? err.message
          : 'No internet connection. Reconnecting…',
      );
      setIsOnline(false);
    }
  }, [session]);

  useEffect(() => {
    const onOnline = () => {
      setIsOnline(true);
      void syncOrdersAndJobs();
    };
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [syncOrdersAndJobs]);

  useEffect(() => {
    if (!session) return;
    void refreshPrinters();
    void syncOrdersAndJobs();
    const timer = setInterval(() => {
      void syncOrdersAndJobs();
    }, 5000);
    return () => clearInterval(timer);
  }, [session, refreshPrinters, syncOrdersAndJobs]);

  const stats = useMemo(() => {
    const todayKey = new Date().toDateString();
    return {
      newOrders: orders.filter((o) => o.status === 'submitted').length,
      pendingApproval: orders.filter(
        (o) => o.status === 'submitted' || o.status === 'under_review',
      ).length,
      currentlyPrinting: orders.filter(
        (o) => o.status === 'approved' || o.status === 'printing',
      ).length,
      completedToday: orders.filter(
        (o) =>
          o.status === 'completed' &&
          o.completedAt &&
          new Date(o.completedAt).toDateString() === todayKey,
      ).length,
    };
  }, [orders]);

  const selectedOrder = useMemo(
    () => orders.find((o) => o.id === selectedOrderId) ?? null,
    [orders, selectedOrderId],
  );

  const visibleOrders = useMemo(() => {
    if (activeNav === 'new_orders') {
      return orders.filter(
        (o) => o.status === 'submitted' || o.status === 'under_review',
      );
    }
    if (activeNav === 'completed_orders') {
      return orders.filter(
        (o) => o.status === 'completed' || o.status === 'declined',
      );
    }
    return orders;
  }, [orders, activeNav]);

  const handleApproveAndPrint = async (order: Order, printer: Printer) => {
    if (!session || inFlightApprovalsRef.current.has(order.id)) return;
    inFlightApprovalsRef.current.add(order.id);
    setBusyOrderAction(true);
    setBannerMessage(null);

    try {
      const idempotencyKey = `${order.id}-${Date.now()}`;
      const approved = await desktopApi.approveAndPrint(session.accessToken, {
        orderId: order.id,
        printerId: printer.id,
        idempotencyKey,
      });

      for (const fileTarget of approved.signedFileUrls) {
        const orderItem = order.items.find((i) => i.fileId === fileTarget.fileId);
        if (!orderItem) continue;

        const printResult = await desktopNativeBridge.dispatchPrintJob({
          jobId: approved.printJob.id,
          printerName: printer.systemName,
          signedDownloadUrl: fileTarget.signedDownloadUrl,
          sanitizedFilename: fileTarget.sanitizedFilename,
          preferences: orderItem.preferences,
        });

        await desktopApi.updatePrintJobStatus(session.accessToken, {
          printJobId: approved.printJob.id,
          status: 'completed',
          windowsJobId: printResult.windowsJobId,
        });
      }

      setBannerMessage(`Order ${order.orderCode} sent to ${printer.displayName}.`);
      await syncOrdersAndJobs();
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Print job could not be completed.';
      setBannerMessage(msg);
      await syncOrdersAndJobs();
    } finally {
      inFlightApprovalsRef.current.delete(order.id);
      setBusyOrderAction(false);
    }
  };

  const handleDeclineOrder = async (order: Order, reason?: string) => {
    if (!session) return;
    setBusyOrderAction(true);
    try {
      await desktopApi.declineOrder(session.accessToken, {
        orderId: order.id,
        reason,
      });
      setBannerMessage(`Order ${order.orderCode} declined.`);
      setSelectedOrderId(null);
      await syncOrdersAndJobs();
    } catch (err) {
      setBannerMessage(
        err instanceof DesktopApiError ? err.message : 'Could not decline order.',
      );
    } finally {
      setBusyOrderAction(false);
    }
  };

  const handleTogglePayment = async (order: Order, nextStatus: PaymentStatus) => {
    if (!session) return;
    setBusyOrderAction(true);
    try {
      await desktopApi.updatePaymentStatus(session.accessToken, order.id, nextStatus);
      await syncOrdersAndJobs();
    } finally {
      setBusyOrderAction(false);
    }
  };

  const handleSaveSettings = async (nextSettings: ShopSettings) => {
    if (!session) return;
    const res = await desktopApi.updateSettings(session.accessToken, nextSettings);
    setSession((prev) => (prev ? { ...prev, settings: res.settings } : null));
  };

  const handleRegenerateQr = async () => {
    if (!session) return;
    const res = await desktopApi.regenerateQr(session.accessToken);
    setSession((prev) =>
      prev
        ? {
            ...prev,
            shop: { ...prev.shop, shopCode: res.shopCode, qrVersion: res.qrVersion },
          }
        : null,
    );
    setBannerMessage('New shop QR code generated.');
  };

  if (!session) {
    return <AuthView onAuthenticated={setSession} />;
  }

  return (
    <div className="flex min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Main Sidebar (8 fixed sections) */}
      <aside className="flex w-64 shrink-0 flex-col border-r border-slate-200 bg-white">
        <div className="border-b border-slate-200 p-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white">
              <PrinterIcon className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-slate-900">
                {session.shop.name}
              </p>
              <p className="text-xs text-slate-500">{session.shop.shopCode}</p>
            </div>
          </div>
        </div>

        <nav aria-label="Shop Navigation" className="flex-1 space-y-1 p-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => {
                  setActiveNav(item.id);
                  setSelectedOrderId(null);
                }}
                className={`flex min-h-11 w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-blue-50 font-semibold text-blue-700'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
                {item.id === 'new_orders' && stats.pendingApproval > 0 ? (
                  <span className="ml-auto rounded-full bg-orange-100 px-2 py-0.5 text-xs font-bold text-orange-800">
                    {stats.pendingApproval}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-200 p-3">
          <button
            type="button"
            onClick={() => {
              void desktopApi.logoutShop(session.accessToken).catch(() => {});
              setSession(null);
            }}
            className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-6 py-4">
          <h1 className="text-xl font-bold text-slate-900">
            {NAV_ITEMS.find((i) => i.id === activeNav)?.label}
          </h1>

          <div className="flex items-center gap-3">
            {!isOnline || syncError ? (
              <span
                role="status"
                className="inline-flex items-center gap-1.5 rounded-full border border-red-300 bg-red-50 px-3 py-1 text-xs font-semibold text-red-800"
              >
                <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
                <span>OFFLINE — Reconnecting…</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-green-300 bg-green-50 px-3 py-1 text-xs font-semibold text-green-800">
                <span>Online</span>
              </span>
            )}

            <button
              type="button"
              onClick={() => void syncOrdersAndJobs()}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sync Now</span>
            </button>
          </div>
        </header>

        <main className="flex-1 space-y-6 p-6">
          {bannerMessage ? (
            <div
              role="status"
              className="flex items-center justify-between gap-3 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm font-medium text-blue-900"
            >
              <span className="flex items-center gap-2">
                <Bell className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{bannerMessage}</span>
              </span>
              <button
                type="button"
                onClick={() => setBannerMessage(null)}
                className="text-xs font-semibold underline"
              >
                Dismiss
              </button>
            </div>
          ) : null}

          {selectedOrder ? (
            <OrderDetailPanel
              order={selectedOrder}
              accessToken={session.accessToken}
              printers={printers}
              defaultPrinterId={session.settings.defaultPrinterId}
              busyAction={busyOrderAction}
              onBack={() => setSelectedOrderId(null)}
              onApproveAndPrint={handleApproveAndPrint}
              onDeclineOrder={handleDeclineOrder}
              onTogglePayment={handleTogglePayment}
            />
          ) : activeNav === 'qr_code' ? (
            <QrCodeSection shop={session.shop} onRegenerateQr={handleRegenerateQr} />
          ) : activeNav === 'printers' ? (
            <PrintersSection
              printers={printers}
              defaultPrinterId={session.settings.defaultPrinterId}
              bridgeStatusMessage={printerBridgeNotice}
              onRefreshPrinters={refreshPrinters}
              onSelectDefaultPrinter={async (printerId) => {
                await handleSaveSettings({
                  ...session.settings,
                  defaultPrinterId: printerId,
                });
              }}
            />
          ) : activeNav === 'settings' ? (
            <SettingsSection
              shop={session.shop}
              settings={session.settings}
              printers={printers}
              isOnline={isOnline}
              onSaveSettings={handleSaveSettings}
            />
          ) : activeNav === 'printing_queue' ? (
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-bold text-slate-900">Active Print Queue</h2>
              {printJobs.length === 0 ? (
                <p className="mt-4 text-sm text-slate-600">
                  No print jobs in the queue. Approve an incoming order to start printing.
                </p>
              ) : (
                <div tabIndex={0} role="region" aria-label="Print queue" className="mt-4 overflow-x-auto">
                  <table className="w-full border-collapse text-left text-sm">
                    <caption className="visually-hidden">Active Windows print jobs</caption>
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-600">
                        <th scope="col" className="py-3 pr-4">Order ID</th>
                        <th scope="col" className="py-3 pr-4">Printer</th>
                        <th scope="col" className="py-3 pr-4">Submitted</th>
                        <th scope="col" className="py-3 pr-4">Status</th>
                        <th scope="col" className="py-3">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {printJobs.map((job) => (
                        <tr key={job.id}>
                          <th scope="row" className="py-3 pr-4 font-semibold text-slate-900">
                            {job.orderCode}
                          </th>
                          <td className="py-3 pr-4 text-slate-700">{job.printerName}</td>
                          <td className="py-3 pr-4 text-slate-600">
                            {new Date(job.createdAt).toLocaleTimeString()}
                          </td>
                          <td className="py-3 pr-4">
                            <PrintJobStatusBadge status={job.status} />
                          </td>
                          <td className="py-3">
                            {job.windowsJobId &&
                            (job.status === 'spooled' || job.status === 'printing') ? (
                              <button
                                type="button"
                                onClick={() =>
                                  void desktopNativeBridge.cancelPrintJob(
                                    job.printerName,
                                    job.windowsJobId!,
                                  )
                                }
                                className="min-h-9 rounded-lg border border-red-300 px-3 py-1 text-xs font-semibold text-red-700 hover:bg-red-50"
                              >
                                Cancel
                              </button>
                            ) : (
                              <span className="text-xs text-slate-500">—</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          ) : activeNav === 'help' ? (
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-bold text-slate-900">Help &amp; Troubleshooting</h2>
              <ul className="mt-4 list-disc space-y-2 pl-5 text-sm text-slate-700">
                <li>
                  <strong>Printer not showing up:</strong> Ensure the printer is turned on and
                  visible in Windows Printers &amp; scanners, then click <em>Detect Printers</em>.
                </li>
                <li>
                  <strong>Offline banner:</strong> Orders remain preserved while offline. When
                  internet returns, click <em>Sync Now</em> or wait 5 seconds for automatic sync.
                </li>
                <li>
                  <strong>Preventing duplicate prints:</strong> Never press print twice while a
                  job is spooling; use <em>Printing Queue</em> to inspect job status first.
                </li>
              </ul>
            </section>
          ) : (
            <>
              {activeNav === 'dashboard' ? (
                <section aria-label="Order Summary Cards" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <p className="text-sm font-medium text-slate-600">New Orders</p>
                    <p className="mt-1 text-3xl font-bold text-orange-700">{stats.newOrders}</p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <p className="text-sm font-medium text-slate-600">Pending Approval</p>
                    <p className="mt-1 text-3xl font-bold text-slate-900">
                      {stats.pendingApproval}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <p className="text-sm font-medium text-slate-600">Currently Printing</p>
                    <p className="mt-1 text-3xl font-bold text-purple-700">
                      {stats.currentlyPrinting}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <p className="text-sm font-medium text-slate-600">Completed Today</p>
                    <p className="mt-1 text-3xl font-bold text-green-700">
                      {stats.completedToday}
                    </p>
                  </div>
                </section>
              ) : null}

              <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="text-lg font-bold text-slate-900">
                  {activeNav === 'completed_orders' ? 'Completed & Declined Orders' : 'Incoming Order Queue'}
                </h2>

                {visibleOrders.length === 0 ? (
                  <p className="mt-4 text-sm text-slate-600">
                    No orders in this view yet. Ask customers to scan your shop QR code to submit
                    documents.
                  </p>
                ) : (
                  <div tabIndex={0} role="region" aria-label="Incoming orders table" className="mt-4 overflow-x-auto">
                    <table className="w-full border-collapse text-left text-sm">
                      <caption className="visually-hidden">Shop incoming orders</caption>
                      <thead>
                        <tr className="border-b border-slate-200 text-slate-600">
                          <th scope="col" className="py-3 pr-4">Order ID</th>
                          <th scope="col" className="py-3 pr-4">Customer</th>
                          <th scope="col" className="py-3 pr-4">Files</th>
                          <th scope="col" className="py-3 pr-4">Copies</th>
                          <th scope="col" className="py-3 pr-4">Submitted Time</th>
                          <th scope="col" className="py-3 pr-4">Status</th>
                          <th scope="col" className="py-3">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {visibleOrders.map((order) => (
                          <tr key={order.id} className="hover:bg-slate-50">
                            <th scope="row" className="py-3 pr-4 font-bold text-slate-900">
                              {order.orderCode}
                            </th>
                            <td className="py-3 pr-4 text-slate-700">
                              {order.customerLabel || 'Walk-in'}
                            </td>
                            <td className="py-3 pr-4 text-slate-700">{order.totalFiles}</td>
                            <td className="py-3 pr-4 text-slate-700">{order.totalCopies}</td>
                            <td className="py-3 pr-4 text-slate-600">
                              {new Date(order.createdAt).toLocaleTimeString()}
                            </td>
                            <td className="py-3 pr-4">
                              <OrderStatusBadge status={order.status} />
                            </td>
                            <td className="py-3">
                              <button
                                type="button"
                                onClick={() => setSelectedOrderId(order.id)}
                                className="min-h-10 rounded-xl bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                              >
                                Inspect &amp; Print
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </>
          )}
        </main>
      </div>
    </div>
  );
}
export default App;
