import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { API_ROUTES } from '@printerhelp/shared';

describe('web API route contract', () => {
  it('encodes shop codes and tracking tokens safely', () => {
    assert.equal(API_ROUTES.publicShopLanding('SHOP 1'), '/public/shops/SHOP%201');
    assert.equal(API_ROUTES.trackOrder('tok/en'), '/public/orders/track/tok%2Fen');
  });
});
