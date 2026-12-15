import type { Printer, PrintPreferences } from '@printerhelp/shared';

interface TauriInternals {
  invoke?: <T>(cmd: string, args?: Record<string, unknown>) => Promise<T>;
}

declare global {
  interface Window {
    __TAURI_INTERNALS__?: TauriInternals;
  }
}

export function isTauriRuntime(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.__TAURI_INTERNALS__?.invoke === 'function'
  );
}

async function invokeTauri<T>(cmd: string, args?: Record<string, unknown>): Promise<T> {
  if (!isTauriRuntime() || !window.__TAURI_INTERNALS__?.invoke) {
    throw new Error(
      'Native Windows Print Spooler is only available inside the Windows desktop app.',
    );
  }
  return window.__TAURI_INTERNALS__.invoke<T>(cmd, args);
}

export interface NativePrinterDescriptor {
  systemName: string;
  displayName: string;
  isDefault: boolean;
  isOnline: boolean;
  isAvailable: boolean;
  capabilities: Printer['capabilities'];
}

export interface NativePrintJobParams {
  jobId: string;
  printerName: string;
  signedDownloadUrl: string;
  sanitizedFilename: string;
  preferences: PrintPreferences;
}

export const desktopNativeBridge = {
  async listPrinters(): Promise<{
    supported: boolean;
    printers: NativePrinterDescriptor[];
    error: string | null;
  }> {
    if (!isTauriRuntime()) {
      return {
        supported: false,
        printers: [],
        error:
          'Running in browser preview mode. Install and run on Windows 10/11 to detect local Windows printers.',
      };
    }
    try {
      const printers = await invokeTauri<NativePrinterDescriptor[]>('list_windows_printers');
      return { supported: true, printers, error: null };
    } catch (error) {
      return {
        supported: true,
        printers: [],
        error: error instanceof Error ? error.message : 'Unable to detect Windows printers.',
      };
    }
  },

  async testPrinter(printerName: string): Promise<{ ok: boolean; message: string }> {
    try {
      const ok = await invokeTauri<boolean>('test_printer_connectivity', {
        printerName,
      });
      return {
        ok,
        message: ok
          ? `Printer "${printerName}" is online and ready.`
          : `Printer "${printerName}" did not respond.`,
      };
    } catch (error) {
      return {
        ok: false,
        message:
          error instanceof Error ? error.message : 'Printer connectivity check failed.',
      };
    }
  },

  async dispatchPrintJob(params: NativePrintJobParams): Promise<{
    windowsJobId: number | null;
    status: string;
  }> {
    return invokeTauri<{ windowsJobId: number | null; status: string }>('print_pdf_job', {
      request: {
        jobId: params.jobId,
        printerName: params.printerName,
        signedDownloadUrl: params.signedDownloadUrl,
        sanitizedFilename: params.sanitizedFilename,
        copies: params.preferences.copies,
        colorMode: params.preferences.colorMode,
        sides: params.preferences.sides,
        paperSize: params.preferences.paperSize,
        pageRange:
          params.preferences.pageSelection.type === 'custom'
            ? params.preferences.pageSelection.range
            : null,
      },
    });
  },

  async cancelPrintJob(printerName: string, windowsJobId: number): Promise<void> {
    await invokeTauri<void>('cancel_windows_print_job', {
      printerName,
      windowsJobId,
    });
  },
};
