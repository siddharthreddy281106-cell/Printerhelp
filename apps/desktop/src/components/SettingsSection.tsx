import { useState, type FormEvent } from 'react';
import type { Printer, Shop, ShopSettings } from '@printerhelp/shared';
import { Save } from 'lucide-react';

interface SettingsSectionProps {
  shop: Shop;
  settings: ShopSettings;
  printers: Printer[];
  isOnline: boolean;
  onSaveSettings: (nextSettings: ShopSettings) => Promise<void>;
}

export function SettingsSection({
  shop,
  settings,
  printers,
  isOnline,
  onSaveSettings,
}: SettingsSectionProps) {
  const [draft, setDraft] = useState<ShopSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setSavedNotice(null);
    try {
      await onSaveSettings(draft);
      setSavedNotice('Settings saved.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-bold text-slate-900">General Shop Profile</h2>
        <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-slate-500">Shop Name</dt>
            <dd className="font-semibold text-slate-900">{shop.name}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Owner</dt>
            <dd className="font-semibold text-slate-900">{shop.ownerName}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Contact Email</dt>
            <dd className="font-semibold text-slate-900">{shop.contactEmail}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Phone</dt>
            <dd className="font-semibold text-slate-900">{shop.contactPhone}</dd>
          </div>
        </dl>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-bold text-slate-900">Printer &amp; Order Defaults</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="default-printer" className="block text-sm font-medium text-slate-800">
              Default Printer
            </label>
            <select
              id="default-printer"
              value={draft.defaultPrinterId ?? ''}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  defaultPrinterId: e.target.value || null,
                }))
              }
              className="mt-1 min-h-11 w-full rounded-xl border border-slate-400 bg-white px-3 py-2 text-sm text-slate-900"
            >
              <option value="">Auto-select Windows Default</option>
              {printers.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.displayName}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="retention-hours" className="block text-sm font-medium text-slate-800">
              Auto-Delete Files After (Hours)
            </label>
            <input
              id="retention-hours"
              type="number"
              min={1}
              max={168}
              value={draft.fileRetentionHours}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  fileRetentionHours: Math.max(1, Number(e.target.value) || 24),
                }))
              }
              className="mt-1 min-h-11 w-full rounded-xl border border-slate-400 px-3 py-2 text-sm text-slate-900"
            />
          </div>

          <div>
            <label htmlFor="max-upload-mb" className="block text-sm font-medium text-slate-800">
              Max File Size (MB)
            </label>
            <input
              id="max-upload-mb"
              type="number"
              min={1}
              max={100}
              value={draft.maxFileSizeMb}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  maxFileSizeMb: Math.max(1, Number(e.target.value) || 25),
                }))
              }
              className="mt-1 min-h-11 w-full rounded-xl border border-slate-400 px-3 py-2 text-sm text-slate-900"
            />
          </div>

          <div>
            <label htmlFor="default-paper" className="block text-sm font-medium text-slate-800">
              Default Paper Size
            </label>
            <select
              id="default-paper"
              value={draft.defaultPaperSize}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  defaultPaperSize: e.target.value,
                }))
              }
              className="mt-1 min-h-11 w-full rounded-xl border border-slate-400 bg-white px-3 py-2 text-sm text-slate-900"
            >
              {draft.availablePaperSizes.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-bold text-slate-900">Notifications &amp; Application</h2>
        <div className="mt-4 space-y-3 text-sm">
          <label className="flex min-h-10 cursor-pointer items-center gap-3">
            <input
              type="checkbox"
              checked={draft.soundNotificationsEnabled}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  soundNotificationsEnabled: e.target.checked,
                }))
              }
            />
            <span>Play sound when a new print order arrives</span>
          </label>

          <label className="flex min-h-10 cursor-pointer items-center gap-3">
            <input
              type="checkbox"
              checked={draft.desktopNotificationsEnabled}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  desktopNotificationsEnabled: e.target.checked,
                }))
              }
            />
            <span>Show Windows desktop notifications for new orders</span>
          </label>

          <label className="flex min-h-10 cursor-pointer items-center gap-3">
            <input
              type="checkbox"
              checked={draft.launchOnStartup}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, launchOnStartup: e.target.checked }))
              }
            />
            <span>Launch Printerhelp automatically when Windows starts</span>
          </label>

          <label className="flex min-h-10 cursor-pointer items-center gap-3">
            <input
              type="checkbox"
              checked={draft.autoUpdatesEnabled}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, autoUpdatesEnabled: e.target.checked }))
              }
            />
            <span>Install signed application updates automatically</span>
          </label>
        </div>

        <dl className="mt-5 flex flex-wrap gap-6 border-t border-slate-100 pt-4 text-xs text-slate-600">
          <div>
            <dt className="inline">App Version: </dt>
            <dd className="inline font-semibold text-slate-900">
              {import.meta.env.VITE_APP_VERSION ?? '0.1.0'}
            </dd>
          </div>
          <div>
            <dt className="inline">Connection: </dt>
            <dd className="inline font-semibold text-slate-900">
              {isOnline ? 'Connected' : 'Offline — Reconnecting…'}
            </dd>
          </div>
        </dl>
      </section>

      <div className="flex items-center gap-4">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-bold text-white hover:bg-blue-700 disabled:bg-slate-400"
        >
          <Save className="h-4 w-4" aria-hidden="true" />
          <span>{saving ? 'Saving…' : 'SAVE SETTINGS'}</span>
        </button>

        {savedNotice ? (
          <p role="status" className="text-sm font-semibold text-green-700">
            {savedNotice}
          </p>
        ) : null}
      </div>
    </form>
  );
}
