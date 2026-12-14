import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  checkPreferencesAgainstPrinter,
  extractSafeExtension,
  formatBytes,
  isValidShopCode,
  parsePageRange,
  sanitizeDisplayFilename,
  validateFileCandidate,
  validateOrderFileBatch,
} from './validation.js';
import { canTransitionOrderStatus } from './statuses.js';

describe('validation utilities', () => {
  it('formats byte sizes readably', () => {
    assert.equal(formatBytes(512), '512 B');
    assert.equal(formatBytes(2048), '2.0 KB');
    assert.equal(formatBytes(5 * 1024 * 1024), '5.00 MB');
  });

  it('extracts allowed extensions and rejects path-unsafe or unsupported ones', () => {
    assert.equal(extractSafeExtension('../../evil/notes.PDF'), 'pdf');
    assert.equal(extractSafeExtension('script.exe'), null);
    assert.equal(extractSafeExtension('macro.docm'), null);
    assert.equal(sanitizeDisplayFilename('../../evil/\u0000resume.pdf'), 'resume.pdf');
  });

  it('validates file MIME types and size limits', () => {
    const ok = validateFileCandidate({
      name: 'assignment.pdf',
      size: 1024 * 1024,
      type: 'application/pdf',
    });
    assert.equal(ok.valid, true);

    const badMime = validateFileCandidate({
      name: 'fake.pdf',
      size: 1024,
      type: 'application/x-msdownload',
    });
    assert.equal(badMime.valid, false);

    const tooBig = validateFileCandidate({
      name: 'huge.pdf',
      size: 30 * 1024 * 1024,
      type: 'application/pdf',
    });
    assert.equal(tooBig.valid, false);
  });

  it('enforces batch file count and total size limits', () => {
    const tooMany = Array.from({ length: 11 }, (_, idx) => ({
      name: `doc-${idx}.pdf`,
      size: 1024,
      type: 'application/pdf',
    }));
    const res = validateOrderFileBatch(tooMany);
    assert.equal(res.valid, false);
    assert.match(res.errors[0] ?? '', /up to 10 files/i);
  });

  it('parses custom page ranges and catches invalid bounds', () => {
    const parsed = parsePageRange('1-3, 5, 8-9', 10);
    assert.equal(parsed.valid, true);
    assert.deepEqual(parsed.pages, [1, 2, 3, 5, 8, 9]);

    const outOfRange = parsePageRange('1-12', 10);
    assert.equal(outOfRange.valid, false);

    const reversed = parsePageRange('5-2', 10);
    assert.equal(reversed.valid, false);
  });

  it('warns instead of silently overriding unsupported printer capabilities', () => {
    const check = checkPreferencesAgainstPrinter(
      {
        colorMode: 'color',
        sides: 'double',
        copies: 2,
        pageSelection: { type: 'all' },
        paperSize: 'A3',
      },
      {
        supportsColor: false,
        supportsDuplex: false,
        supportedPaperSizes: ['A4'],
      },
    );
    assert.equal(check.compatible, false);
    assert.equal(check.warnings.length, 3);
    assert.equal(check.suggestedAlternatives.colorMode, 'bw');
    assert.equal(check.suggestedAlternatives.sides, 'single');
    assert.equal(check.suggestedAlternatives.paperSize, 'A4');
  });

  it('validates shop codes and order status transitions', () => {
    assert.equal(isValidShopCode('SHOP123'), true);
    assert.equal(isValidShopCode('../admin'), false);
    assert.equal(canTransitionOrderStatus('submitted', 'approved'), true);
    assert.equal(canTransitionOrderStatus('completed', 'printing'), false);
  });
});
