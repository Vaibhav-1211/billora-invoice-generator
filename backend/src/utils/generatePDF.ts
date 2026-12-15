import path from 'path';
import PDFDocument from 'pdfkit';

const JURISDICTION_CITY = process.env.JURISDICTION_CITY || '[JURISDICTION_CITY]';

const COLORS = {
  page: '#FFFFFF',
  surfaceSubtle: '#F7F7F8',
  border: '#E5E7EB',
  primary: '#1F2937',
  secondary: '#5F6673',
  accent: '#4F46E5',
};

const FONTS_DIR = path.resolve(__dirname, '../../assets/fonts');
const FONT_REGULAR = path.join(FONTS_DIR, 'Inter-Regular.ttf');
const FONT_BOLD = path.join(FONTS_DIR, 'Inter-Bold.ttf');

const formatCurrency = (amount: number | undefined | null): string =>
  `₹${Number(amount ?? 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const formatDate = (d: Date | string): string =>
  new Date(d).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

export function generateInvoicePDF(invoice: any, res: any): void {
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename=invoice-${invoice.invoiceNumber}.pdf`
  );

  const margin = 40;
  const doc = new PDFDocument({
    size: 'A4',
    margins: { top: margin, bottom: 56, left: margin, right: margin },
    bufferPages: true,
  });

  doc.registerFont('Inter', FONT_REGULAR);
  doc.registerFont('Inter-Bold', FONT_BOLD);
  doc.pipe(res);

  const pageWidth = doc.page.width;
  const pageHeight = doc.page.height;
  const leftMargin = margin;
  const rightMargin = pageWidth - margin;
  const contentWidth = rightMargin - leftMargin;
  const contentBottomLimit = pageHeight - 64;

  // ─── HEADER ──────────────────────────────────────────────────────────────
  doc.font('Inter-Bold').fontSize(24).fillColor(COLORS.primary).text('INVOICE', leftMargin, 44);

  doc
    .font('Inter-Bold')
    .fontSize(20)
    .fillColor(COLORS.primary)
    .text('BILLORA', leftMargin, 48, { width: contentWidth, align: 'right' });

  doc
    .moveTo(leftMargin, 82)
    .lineTo(rightMargin, 82)
    .strokeColor(COLORS.border)
    .lineWidth(1)
    .stroke();

  // ─── INVOICE DETAILS & BILLED TO ─────────────────────────────────────────
  const detailsY = 98;
  const leftColWidth = 225;
  const billedX = 295;
  const billedWidth = rightMargin - billedX;

  doc
    .font('Inter-Bold')
    .fontSize(11)
    .fillColor(COLORS.primary)
    .text('Invoice Details', leftMargin, detailsY);

  let leftY = detailsY + 20;
  const detailLines = [
    `Invoice Number: ${invoice.invoiceNumber}`,
    `Invoice Date: ${formatDate(invoice.invoiceDate)}`,
    `Due Date: ${invoice.dueDate ? formatDate(invoice.dueDate) : '—'}`,
  ];
  doc.font('Inter').fontSize(9.5).fillColor(COLORS.secondary);
  for (const line of detailLines) {
    doc.text(line, leftMargin, leftY, { width: leftColWidth });
    leftY += doc.heightOfString(line, { width: leftColWidth }) + 4;
  }

  doc
    .font('Inter-Bold')
    .fontSize(11)
    .fillColor(COLORS.primary)
    .text('Billed To', billedX, detailsY);

  let rightY = detailsY + 20;
  const customer = invoice.customer || {};
  const customerName = customer.fullName || '—';
  doc.font('Inter-Bold').fontSize(9.5).fillColor(COLORS.primary);
  doc.text(customerName, billedX, rightY, { width: billedWidth });
  rightY += doc.heightOfString(customerName, { width: billedWidth }) + 4;

  const billedLines = [
    `Phone: ${customer.phone || '—'}`,
    `Email: ${customer.email || '—'}`,
    `Address: ${customer.billingAddress || '—'}`,
  ];
  doc.font('Inter').fontSize(9.5).fillColor(COLORS.secondary);
  for (const line of billedLines) {
    doc.text(line, billedX, rightY, { width: billedWidth });
    rightY += doc.heightOfString(line, { width: billedWidth }) + 4;
  }

  const separatorY = Math.max(leftY, rightY) + 12;
  doc
    .moveTo(leftMargin, separatorY)
    .lineTo(rightMargin, separatorY)
    .strokeColor(COLORS.border)
    .lineWidth(1)
    .stroke();

  // ─── LINE ITEMS TABLE ────────────────────────────────────────────────────
  const columns: Array<{ label: string; width: number; align: 'left' | 'right' }> = [
    { label: 'Item Name', width: 145, align: 'left' },
    { label: 'Variant', width: 70, align: 'left' },
    { label: 'Qty', width: 36, align: 'right' },
    { label: 'Base Price', width: 80, align: 'right' },
    { label: 'GST%', width: 40, align: 'right' },
    { label: 'Discount', width: 58, align: 'right' },
    { label: 'Row Total', width: contentWidth - 429, align: 'right' },
  ];

  const colX: number[] = [];
  let xCursor = leftMargin;
  for (const col of columns) {
    colX.push(xCursor);
    xCursor += col.width;
  }

  const cellPadX = 6;
  const cellPadY = 7;
  const headerHeight = 26;

  const drawTableHeader = (y: number): number => {
    doc.rect(leftMargin, y, contentWidth, headerHeight).fill(COLORS.surfaceSubtle);
    doc.font('Inter-Bold').fontSize(8.5).fillColor(COLORS.primary);
    columns.forEach((col, i) => {
      doc.text(col.label, colX[i] + cellPadX, y + 8, {
        width: col.width - cellPadX * 2,
        align: col.align,
      });
    });
    doc
      .moveTo(leftMargin, y + headerHeight)
      .lineTo(rightMargin, y + headerHeight)
      .strokeColor(COLORS.border)
      .lineWidth(1)
      .stroke();
    return y + headerHeight;
  };

  let cursorY = drawTableHeader(separatorY + 16);

  const lineItems: any[] = invoice.lineItems || [];
  for (const item of lineItems) {
    const cells = [
      item.itemName || '',
      item.variant || '—',
      String(item.quantity ?? 1),
      formatCurrency(item.basePrice),
      `${item.gstPercent}%`,
      item.discountType === 'percent'
        ? `${item.discountValue}%`
        : formatCurrency(item.discountValue),
      formatCurrency(item.rowTotal),
    ];

    doc.font('Inter').fontSize(8.5);
    let maxTextHeight = 0;
    cells.forEach((cell, i) => {
      const h = doc.heightOfString(cell, { width: columns[i].width - cellPadX * 2 });
      if (h > maxTextHeight) maxTextHeight = h;
    });
    const rowHeight = Math.max(24, maxTextHeight + cellPadY * 2);

    if (cursorY + rowHeight > contentBottomLimit) {
      doc.addPage();
      cursorY = drawTableHeader(margin);
    }

    doc.font('Inter').fontSize(8.5).fillColor(COLORS.primary);
    cells.forEach((cell, i) => {
      doc.text(cell, colX[i] + cellPadX, cursorY + cellPadY, {
        width: columns[i].width - cellPadX * 2,
        align: columns[i].align,
      });
    });

    doc
      .moveTo(leftMargin, cursorY + rowHeight)
      .lineTo(rightMargin, cursorY + rowHeight)
      .strokeColor(COLORS.border)
      .lineWidth(0.75)
      .stroke();

    cursorY += rowHeight;
  }

  // ─── TOTALS BOX (NEVER SPLIT) ────────────────────────────────────────────
  const totalsBoxWidth = 248;
  const totalsBoxHeight = 104;
  const totalsBoxX = rightMargin - totalsBoxWidth;

  let totalsBoxY = cursorY + 20;
  if (totalsBoxY + totalsBoxHeight > contentBottomLimit) {
    doc.addPage();
    totalsBoxY = margin;
  }

  doc
    .roundedRect(totalsBoxX, totalsBoxY, totalsBoxWidth, totalsBoxHeight, 6)
    .fillAndStroke(COLORS.surfaceSubtle, COLORS.border);

  const totalsInnerX = totalsBoxX + 12;
  const totalsInnerW = totalsBoxWidth - 24;

  doc.font('Inter').fontSize(9.5).fillColor(COLORS.secondary);
  doc
    .text('Subtotal:', totalsInnerX, totalsBoxY + 12)
    .text(formatCurrency(invoice.subtotal), totalsInnerX, totalsBoxY + 12, {
      width: totalsInnerW,
      align: 'right',
    })
    .text('Total Discount:', totalsInnerX, totalsBoxY + 30)
    .text(`- ${formatCurrency(invoice.totalDiscount)}`, totalsInnerX, totalsBoxY + 30, {
      width: totalsInnerW,
      align: 'right',
    })
    .text('Total GST:', totalsInnerX, totalsBoxY + 48)
    .text(`+ ${formatCurrency(invoice.totalGST)}`, totalsInnerX, totalsBoxY + 48, {
      width: totalsInnerW,
      align: 'right',
    });

  doc
    .moveTo(totalsInnerX, totalsBoxY + 67)
    .lineTo(totalsInnerX + totalsInnerW, totalsBoxY + 67)
    .strokeColor(COLORS.border)
    .lineWidth(1)
    .stroke();

  doc
    .font('Inter-Bold')
    .fontSize(12)
    .fillColor(COLORS.primary)
    .text('GRAND TOTAL:', totalsInnerX, totalsBoxY + 76)
    .text(formatCurrency(invoice.grandTotal), totalsInnerX, totalsBoxY + 76, {
      width: totalsInnerW,
      align: 'right',
    });

  // ─── TERMS & CONDITIONS ──────────────────────────────────────────────────
  const trimmedCity = JURISDICTION_CITY.trim();
  const hasJurisdiction = trimmedCity.length > 0 && !/^\[.*\]$/.test(trimmedCity);

  const terms = [
    '1. Payment Terms: Payment is due within 15 days of the invoice date.',
    '2. Late Fees: A late fee of 2% per month will be applied to overdue balances.',
    ...(hasJurisdiction
      ? [`3. Jurisdiction: All disputes are subject to ${trimmedCity} jurisdiction only.`]
      : []),
  ];

  let termsY = totalsBoxY + totalsBoxHeight + 24;
  const termsHeight = 20 + terms.length * 15;
  if (termsY + termsHeight > contentBottomLimit) {
    doc.addPage();
    termsY = margin;
  }

  doc
    .font('Inter-Bold')
    .fontSize(10)
    .fillColor(COLORS.primary)
    .text('Terms & Conditions', leftMargin, termsY);

  doc.font('Inter').fontSize(8.5).fillColor(COLORS.secondary);
  terms.forEach((term, idx) => {
    doc.text(term, leftMargin, termsY + 18 + idx * 15, { width: contentWidth });
  });

  // ─── PAGE HEADERS (PAGES 2+) & CENTERED FOOTER ON EVERY PAGE ────────────
  const range = doc.bufferedPageRange();
  for (let i = range.start; i < range.start + range.count; i++) {
    doc.switchToPage(i);
    const prevTop = doc.page.margins.top;
    const prevBottom = doc.page.margins.bottom;
    doc.page.margins.top = 0;
    doc.page.margins.bottom = 0;

    if (i > range.start) {
      doc
        .font('Inter')
        .fontSize(8.5)
        .fillColor(COLORS.secondary)
        .text(`Invoice: ${invoice.invoiceNumber}`, leftMargin, 18, {
          width: contentWidth,
          align: 'right',
          lineBreak: false,
        });
    }

    doc
      .moveTo(leftMargin, pageHeight - 44)
      .lineTo(rightMargin, pageHeight - 44)
      .strokeColor(COLORS.border)
      .lineWidth(0.75)
      .stroke();

    doc
      .font('Inter')
      .fontSize(8.5)
      .fillColor(COLORS.secondary)
      .text('Thank you for choosing BILLORA!', leftMargin, pageHeight - 34, {
        width: contentWidth,
        align: 'center',
        lineBreak: false,
      })
      .text(`Page ${i - range.start + 1} of ${range.count}`, leftMargin, pageHeight - 34, {
        width: contentWidth,
        align: 'right',
        lineBreak: false,
      });

    doc.page.margins.top = prevTop;
    doc.page.margins.bottom = prevBottom;
  }

  doc.end();
}
