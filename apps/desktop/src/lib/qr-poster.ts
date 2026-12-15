import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';

export async function generateQrDataUrl(url: string, sizePx = 512): Promise<string> {
  return QRCode.toDataURL(url, {
    width: sizePx,
    margin: 2,
    errorCorrectionLevel: 'H',
    color: {
      dark: '#0f172a',
      light: '#ffffff',
    },
  });
}

export async function downloadQrPosterPdf(options: {
  shopName: string;
  shopCode: string;
  customerUrl: string;
}): Promise<void> {
  const qrDataUrl = await generateQrDataUrl(options.customerUrl, 900);
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();

  // Outer card frame
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.8);
  doc.roundedRect(18, 18, pageWidth - 36, 261, 6, 6);

  // Header badge
  doc.setFillColor(37, 99, 235);
  doc.roundedRect(55, 32, pageWidth - 110, 14, 4, 4, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('SCAN & PRINT', pageWidth / 2, 41.5, { align: 'center' });

  // Shop name & subtitle
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(24);
  doc.text(options.shopName, pageWidth / 2, 66, { align: 'center' });

  doc.setTextColor(71, 85, 105);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(14);
  doc.text('Upload your documents here.', pageWidth / 2, 77, { align: 'center' });

  // Large QR image centered
  const qrSize = 115;
  doc.addImage(qrDataUrl, 'PNG', (pageWidth - qrSize) / 2, 92, qrSize, qrSize);

  // Footer instructions
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('Scan. Upload. Collect.', pageWidth / 2, 226, { align: 'center' });

  doc.setTextColor(71, 85, 105);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.text(options.customerUrl, pageWidth / 2, 240, { align: 'center' });

  doc.setFontSize(9.5);
  doc.text(
    'No app required · Supported: PDF, DOC, DOCX, JPG, PNG',
    pageWidth / 2,
    252,
    { align: 'center' },
  );

  doc.save(`${options.shopCode}-scan-and-print-poster.pdf`);
}
