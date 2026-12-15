import { useState } from 'react';
import type { Printer } from '@printerhelp/shared';
import { AlertCircle, CheckCircle2, Printer as PrinterIcon, RefreshCw } from 'lucide-react';
import { desktopNativeBridge } from '../lib/tauri-bridge';

interface PrintersSectionProps {
  printers: Printer[];
  defaultPrinterId: string | null;
  bridgeStatusMessage: string | null;
  onRefreshPrinters: () => Promise<void>;
  onSelectDefaultPrinter: (printerId: string) => Promise<void>;
}

export function PrintersSection({
  printers,
  defaultPrinterId,
  bridgeStatusMessage,
  onRefreshPrinters,
  onSelectDefaultPrinter,
}: PrintersSectionProps) {
  const [testingId, setTestingId] = useState<string | null>(null);
  const [testResult, setTestResult] = useState<{ printerId: string; ok: boolean; message: string } | null>(
    null,
  );

  const handleTestPrinter = async (printer: Printer) => {
    setTestingId(printer.id);
    const res = await desktopNativeBridge.testPrinter(printer.systemName);
    setTestResult({ printerId: printer.id, ...res });
    setTestingId(null);
  };

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Windows Printers</h2>
          <p className="mt-1 text-sm text-slate-600">
            Automatically detects printers installed in Windows 10/11 and validates colour,
            duplex, and paper capabilities.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void onRefreshPrinters()}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          <span>Detect Printers</span>
        </button>
      </div>

      {bridgeStatusMessage ? (
        <div className="flex items-start gap-3 rounded-2xl border border-orange-200 bg-orange-50 p-4 text-sm text-orange-900">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <p>{bridgeStatusMessage}</p>
        </div>
      ) : null}

      {printers.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <PrinterIcon className="mx-auto h-10 w-10 text-slate-400" aria-hidden="true" />
          <h3 className="mt-3 text-base font-semibold text-slate-900">
            No Windows Printers Detected Yet
          </h3>
          <p className="mt-1 text-sm text-slate-600">
            Connect a printer in Windows Settings → Bluetooth &amp; devices → Printers &amp;
            scanners, then click Detect Printers.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {printers.map((printer) => {
            const isDefault = printer.id === defaultPrinterId || printer.isDefault;
            return (
              <article
                key={printer.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      {printer.displayName}
                    </h3>
                    <p className="text-xs text-slate-500">{printer.systemName}</p>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      printer.isOnline
                        ? 'bg-green-50 text-green-800'
                        : 'bg-red-50 text-red-800'
                    }`}
                  >
                    {printer.isOnline ? 'Online' : 'Offline'}
                  </span>
                </div>

                <dl className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 text-xs">
                  <div>
                    <dt className="text-slate-500">Colour</dt>
                    <dd className="font-semibold text-slate-900">
                      {printer.capabilities.supportsColor ? 'Yes' : 'B&W Only'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Duplex</dt>
                    <dd className="font-semibold text-slate-900">
                      {printer.capabilities.supportsDuplex ? 'Yes' : 'Single-sided'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Sizes</dt>
                    <dd className="font-semibold text-slate-900">
                      {printer.capabilities.supportedPaperSizes.join(', ')}
                    </dd>
                  </div>
                </dl>

                {testResult?.printerId === printer.id ? (
                  <p
                    className={`mt-3 flex items-center gap-1.5 text-xs font-medium ${
                      testResult.ok ? 'text-green-700' : 'text-red-700'
                    }`}
                  >
                    {testResult.ok ? (
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <AlertCircle className="h-4 w-4" aria-hidden="true" />
                    )}
                    <span>{testResult.message}</span>
                  </p>
                ) : null}

                <div className="mt-4 flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    disabled={isDefault}
                    onClick={() => void onSelectDefaultPrinter(printer.id)}
                    className="min-h-10 rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:border-blue-200 disabled:bg-blue-50 disabled:text-blue-800"
                  >
                    {isDefault ? 'Default Printer' : 'Set as Default'}
                  </button>

                  <button
                    type="button"
                    disabled={testingId === printer.id}
                    onClick={() => void handleTestPrinter(printer)}
                    className="min-h-10 rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                  >
                    {testingId === printer.id ? 'Testing…' : 'TEST PRINTER'}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
