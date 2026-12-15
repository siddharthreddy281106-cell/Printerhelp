import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { API_ROUTES } from '@printerhelp/shared';

describe('desktop API route contract', () => {
  it('builds safe shop order and print job paths', () => {
    assert.equal(
      API_ROUTES.shopOrderApproveAndPrint('ord-123'),
      '/shop/orders/ord-123/approve-print',
    );
    assert.equal(
      API_ROUTES.shopPrintJobStatus('job-456'),
      '/shop/print-jobs/job-456/status',
    );
  });
});
