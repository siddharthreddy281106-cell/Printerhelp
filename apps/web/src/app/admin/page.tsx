'use client';

import { useCallback, useMemo, useState, type FormEvent } from 'react';
import Link from 'next/link';
import type { AdminDashboardDTO } from '@printerhelp/shared';
import { ArrowLeft, LogOut, RefreshCw, Shield, Store } from 'lucide-react';
import { ApiClientError, webApi } from '@/lib/api-client';
import { ConfirmDialog } from '@/components/ConfirmDialog';

export default function AdminPortalPage() {
  const [adminToken, setAdminToken] = useState('');
  const [authenticatedToken, setAuthenticatedToken] = useState<string | null>(null);
  const [dashboard, setDashboard] = useState<AdminDashboardDTO | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [pendingToggleShop, setPendingToggleShop] = useState<{
    shopId: string;
    shopName: string;
    nextActive: boolean;
  } | null>(null);

  const loadDashboard = useCallback(async (token: string) => {
    setLoading(true);
    setError(null);
    try {
      const data = await webApi.getAdminDashboard(token);
      setDashboard(data);
      setAuthenticatedToken(token);
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'Failed to load platform administration data.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const handleLogin = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const token = adminToken.trim();
    if (!token) {
      setError('Enter your administrator access token.');
      return;
    }
    void loadDashboard(token);
  };

  const filteredShops = useMemo(() => {
    if (!dashboard) return [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return dashboard.shops;
    return dashboard.shops.filter(
      ({ shop }) =>
        shop.name.toLowerCase().includes(q) ||
        shop.shopCode.toLowerCase().includes(q) ||
        shop.ownerName.toLowerCase().includes(q),
    );
  }, [dashboard, searchQuery]);

  const confirmShopStatusChange = async () => {
    if (!pendingToggleShop || !authenticatedToken) return;
    const { shopId, nextActive } = pendingToggleShop;
    setPendingToggleShop(null);
    try {
      await webApi.setShopActiveStatus(authenticatedToken, shopId, nextActive);
      await loadDashboard(authenticatedToken);
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'Unable to update shop status.',
      );
    }
  };

  if (!authenticatedToken || !dashboard) {
    return (
      <main id="main-content" className="mx-auto max-w-md px-4 py-12">
        <Link
          href="/"
          className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-blue-700 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Home</span>
        </Link>

        <section className="mt-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-2.5">
            <Shield className="h-6 w-6 text-blue-600" aria-hidden="true" />
            <h1 className="text-xl font-bold text-slate-900">Platform Admin Portal</h1>
          </div>
          <p className="mt-2 text-sm text-slate-600">
            Restricted access for platform operators. Customer documents are never browsable
            from this portal.
          </p>

          <form onSubmit={handleLogin} className="mt-5 space-y-4">
            <div>
              <label htmlFor="admin-token" className="block text-sm font-medium text-slate-800">
                Administrator Session Token
              </label>
              <input
                id="admin-token"
                name="adminToken"
                type="password"
                required
                autoComplete="current-password"
                value={adminToken}
                onChange={(e) => setAdminToken(e.target.value)}
                className="mt-1.5 min-h-12 w-full rounded-xl border border-slate-400 bg-white px-3.5 py-2.5 text-base text-slate-900"
              />
            </div>

            {error ? (
              <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm font-medium text-red-800">
                Error: {error}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={loading}
              className="min-h-12 w-full rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:bg-slate-400"
            >
              {loading ? 'Verifying…' : 'Sign In to Admin Portal'}
            </button>
          </form>
        </section>
      </main>
    );
  }

  return (
    <main id="main-content" className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Platform Administration</h1>
          <p className="text-sm text-slate-600">
            Registered shops, subscription plans, and security audit feed
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => void loadDashboard(authenticatedToken)}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setAuthenticatedToken(null);
              setDashboard(null);
              setAdminToken('');
            }}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>
      </header>

      {/* Usage Statistics */}
      <section aria-label="Platform Statistics" className="mt-6 grid gap-4 sm:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-600">Total Shops</p>
          <p className="mt-1 text-3xl font-bold text-slate-900">{dashboard.stats.totalShops}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-600">Active Shops</p>
          <p className="mt-1 text-3xl font-bold text-green-700">{dashboard.stats.activeShops}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-600">Orders Today</p>
          <p className="mt-1 text-3xl font-bold text-blue-700">{dashboard.stats.ordersToday}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-600">Active Subscriptions</p>
          <p className="mt-1 text-3xl font-bold text-slate-900">
            {dashboard.stats.activeSubscriptions}
          </p>
        </div>
      </section>

      {/* Shops Table */}
      <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
            <Store className="h-5 w-5 text-blue-600" aria-hidden="true" />
            <span>Registered Printing Shops</span>
          </h2>
          <search>
            <label htmlFor="shop-search" className="visually-hidden">
              Search shops
            </label>
            <input
              id="shop-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name, code, or owner"
              className="min-h-11 w-64 rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900"
            />
          </search>
        </div>

        <div tabIndex={0} role="region" aria-label="Registered shops table" className="mt-4 overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <caption className="visually-hidden">Registered printing shops</caption>
            <thead>
              <tr className="border-b border-slate-200 text-slate-600">
                <th scope="col" className="py-3 pr-4 font-semibold">Shop</th>
                <th scope="col" className="py-3 pr-4 font-semibold">Code</th>
                <th scope="col" className="py-3 pr-4 font-semibold">Owner</th>
                <th scope="col" className="py-3 pr-4 font-semibold">Plan</th>
                <th scope="col" className="py-3 pr-4 font-semibold">Status</th>
                <th scope="col" className="py-3 font-semibold">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredShops.map(({ shop, subscription }) => (
                <tr key={shop.id}>
                  <th scope="row" className="py-3 pr-4 font-medium text-slate-900">
                    {shop.name}
                  </th>
                  <td className="py-3 pr-4 font-mono text-xs text-slate-600">{shop.shopCode}</td>
                  <td className="py-3 pr-4 text-slate-700">{shop.ownerName}</td>
                  <td className="py-3 pr-4 text-slate-700">
                    {subscription ? `${subscription.planTier} (${subscription.status})` : 'None'}
                  </td>
                  <td className="py-3 pr-4">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        shop.isActive
                          ? 'bg-green-50 text-green-800'
                          : 'bg-red-50 text-red-800'
                      }`}
                    >
                      {shop.isActive ? 'Active' : 'Suspended'}
                    </span>
                  </td>
                  <td className="py-3">
                    <button
                      type="button"
                      onClick={() =>
                        setPendingToggleShop({
                          shopId: shop.id,
                          shopName: shop.name,
                          nextActive: !shop.isActive,
                        })
                      }
                      className="min-h-10 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                    >
                      {shop.isActive ? 'Suspend' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <ConfirmDialog
        open={pendingToggleShop !== null}
        title={
          pendingToggleShop?.nextActive
            ? `Activate ${pendingToggleShop.shopName}?`
            : `Suspend ${pendingToggleShop?.shopName}?`
        }
        description={
          pendingToggleShop?.nextActive
            ? 'This shop will immediately be able to accept new QR print orders.'
            : 'Customers scanning this shop QR code will see a paused notice. Existing history is preserved.'
        }
        confirmLabel={pendingToggleShop?.nextActive ? 'Activate Shop' : 'Suspend Shop'}
        destructive={!pendingToggleShop?.nextActive}
        onConfirm={() => void confirmShopStatusChange()}
        onCancel={() => setPendingToggleShop(null)}
      />
    </main>
  );
}
