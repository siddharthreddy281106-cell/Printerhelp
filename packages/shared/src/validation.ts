import type {
  PrinterCapabilities,
  PrintPreferences,
  SupportedFileExtension,
  UploadLimits,
} from './domain.js';
import { DEFAULT_UPLOAD_LIMITS, SUPPORTED_FILE_EXTENSIONS } from './domain.js';

export const ALLOWED_MIME_TYPES_BY_EXTENSION: Record<SupportedFileExtension, readonly string[]> = {
  pdf: ['application/pdf'],
  doc: ['application/msword'],
  docx: [
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  ],
  jpg: ['image/jpeg'],
  jpeg: ['image/jpeg'],
  png: ['image/png'],
};

export interface ValidationResult {
  valid: boolean;
  errors: string[];
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(2)} MB`;
}

export function extractSafeExtension(filename: string): SupportedFileExtension | null {
  const baseName = filename.split(/[/\\]/).pop() ?? '';
  const parts = baseName.split('.');
  if (parts.length < 2) return null;
  const ext = parts.pop()?.toLowerCase() ?? '';
  return (SUPPORTED_FILE_EXTENSIONS as readonly string[]).includes(ext)
    ? (ext as SupportedFileExtension)
    : null;
}

export function sanitizeDisplayFilename(filename: string): string {
  const baseName = filename.split(/[/\\]/).pop() ?? 'document';
  const cleaned = baseName.replace(/[\u0000-\u001f\u007f]/g, '').trim();
  return cleaned.length > 0 ? cleaned.slice(0, 180) : 'document';
}

export interface FileCandidate {
  name: string;
  size: number;
  type: string;
}

export function validateFileCandidate(
  file: FileCandidate,
  limits: UploadLimits = DEFAULT_UPLOAD_LIMITS,
): ValidationResult {
  const errors: string[] = [];
  const ext = extractSafeExtension(file.name);

  if (!ext || !limits.allowedExtensions.includes(ext)) {
    errors.push(
      `Unsupported file format for "${sanitizeDisplayFilename(file.name)}". Allowed: ${limits.allowedExtensions.map((e) => e.toUpperCase()).join(', ')}.`,
    );
  } else if (file.type) {
    const allowedMimes = ALLOWED_MIME_TYPES_BY_EXTENSION[ext];
    if (!allowedMimes.includes(file.type.toLowerCase())) {
      errors.push(
        `File MIME type "${file.type}" does not match .${ext} for "${sanitizeDisplayFilename(file.name)}".`,
      );
    }
  }

  if (file.size <= 0) {
    errors.push(`"${sanitizeDisplayFilename(file.name)}" appears to be empty.`);
  } else if (file.size > limits.maxFileSizeBytes) {
    errors.push(
      `"${sanitizeDisplayFilename(file.name)}" (${formatBytes(file.size)}) exceeds the ${formatBytes(limits.maxFileSizeBytes)} per-file limit.`,
    );
  }

  return { valid: errors.length === 0, errors };
}

export function validateOrderFileBatch(
  files: readonly FileCandidate[],
  limits: UploadLimits = DEFAULT_UPLOAD_LIMITS,
): ValidationResult {
  const errors: string[] = [];

  if (files.length === 0) {
    errors.push('Select at least one document to print.');
    return { valid: false, errors };
  }

  if (files.length > limits.maxFilesPerOrder) {
    errors.push(
      `You can upload up to ${limits.maxFilesPerOrder} files per order (currently ${files.length}).`,
    );
  }

  let totalBytes = 0;
  for (const file of files) {
    totalBytes += file.size;
    const single = validateFileCandidate(file, limits);
    errors.push(...single.errors);
  }

  if (totalBytes > limits.maxOrderSizeBytes) {
    errors.push(
      `Total order size (${formatBytes(totalBytes)}) exceeds the ${formatBytes(limits.maxOrderSizeBytes)} limit.`,
    );
  }

  return { valid: errors.length === 0, errors };
}

export interface PageRangeParseResult {
  valid: boolean;
  pages: number[];
  error: string | null;
}

/**
 * Parses and validates a custom page range like "1-3, 5, 8-10".
 * When totalPages is known (> 0), rejects ranges beyond totalPages.
 */
export function parsePageRange(input: string, totalPages?: number | null): PageRangeParseResult {
  const trimmed = input.trim();
  if (!trimmed) {
    return { valid: false, pages: [], error: 'Enter page numbers or ranges (for example: 1-3, 5).' };
  }

  const pageSet = new Set<number>();
  const segments = trimmed.split(',');

  for (const rawSegment of segments) {
    const segment = rawSegment.trim();
    if (!segment) {
      return { valid: false, pages: [], error: 'Remove extra commas in the page range.' };
    }

    const rangeMatch = /^(\d+)\s*-\s*(\d+)$/.exec(segment);
    if (rangeMatch) {
      const start = Number(rangeMatch[1]);
      const end = Number(rangeMatch[2]);
      if (start < 1 || end < start) {
        return { valid: false, pages: [], error: `Invalid range "${segment}". Start must be >= 1 and <= end.` };
      }
      if (totalPages && end > totalPages) {
        return { valid: false, pages: [], error: `Page ${end} exceeds the document's ${totalPages} pages.` };
      }
      if (end - start > 2000) {
        return { valid: false, pages: [], error: `Range "${segment}" is too large.` };
      }
      for (let p = start; p <= end; p += 1) {
        pageSet.add(p);
      }
      continue;
    }

    if (/^\d+$/.test(segment)) {
      const page = Number(segment);
      if (page < 1) {
        return { valid: false, pages: [], error: 'Page numbers must be at least 1.' };
      }
      if (totalPages && page > totalPages) {
        return { valid: false, pages: [], error: `Page ${page} exceeds the document's ${totalPages} pages.` };
      }
      pageSet.add(page);
      continue;
    }

    return {
      valid: false,
      pages: [],
      error: `Invalid entry "${segment}". Use numbers or ranges like 1-3, 5.`,
    };
  }

  const pages = Array.from(pageSet).sort((a, b) => a - b);
  return { valid: true, pages, error: null };
}

export interface CapabilityCompatibilityResult {
  compatible: boolean;
  warnings: string[];
  suggestedAlternatives: Partial<PrintPreferences>;
}

export function checkPreferencesAgainstPrinter(
  preferences: PrintPreferences,
  capabilities: PrinterCapabilities,
): CapabilityCompatibilityResult {
  const warnings: string[] = [];
  const suggestedAlternatives: Partial<PrintPreferences> = {};

  if (preferences.copies < 1 || preferences.copies > 999 || !Number.isInteger(preferences.copies)) {
    warnings.push('Copies must be a whole number between 1 and 999.');
  }

  if (preferences.colorMode === 'color' && !capabilities.supportsColor) {
    warnings.push('Selected printer only supports Black & White output.');
    suggestedAlternatives.colorMode = 'bw';
  }

  if (preferences.sides === 'double' && !capabilities.supportsDuplex) {
    warnings.push('Selected printer does not support automatic double-sided (duplex) printing.');
    suggestedAlternatives.sides = 'single';
  }

  if (
    capabilities.supportedPaperSizes.length > 0 &&
    !capabilities.supportedPaperSizes.includes(preferences.paperSize)
  ) {
    const fallbackSize = capabilities.supportedPaperSizes[0];
    warnings.push(
      `Selected printer does not support ${preferences.paperSize}. Supported: ${capabilities.supportedPaperSizes.join(', ')}.`,
    );
    if (fallbackSize) {
      suggestedAlternatives.paperSize = fallbackSize;
    }
  }

  return {
    compatible: warnings.length === 0,
    warnings,
    suggestedAlternatives,
  };
}

export function isValidShopCode(shopCode: string): boolean {
  return /^[A-Za-z0-9_-]{4,32}$/.test(shopCode);
}
