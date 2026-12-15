import { isValidShopCode } from '@printerhelp/shared';
import Link from 'next/link';
import { ShopUploadClient } from './ShopUploadClient';

export default async function ShopPage({
  params,
}: {
  params: Promise<{ shopCode: string }>;
}) {
  const { shopCode } = await params;

  if (!isValidShopCode(shopCode)) {
    return (
      <main id="main-content" className="mx-auto max-w-xl px-4 py-12">
        <section className="rounded-2xl border border-red-200 bg-white p-6 shadow-sm">
          <h1 className="text-xl font-bold text-slate-900">Invalid Shop QR Code</h1>
          <p className="mt-2 text-sm text-slate-600">
            This QR link does not match a valid shop identifier. Please scan the QR code at
            the printing counter again.
          </p>
          <Link
            href="/"
            className="mt-5 inline-flex min-h-12 items-center rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
          >
            Back to Home
          </Link>
        </section>
      </main>
    );
  }

  return <ShopUploadClient shopCode={shopCode} />;
}
