const PDFDocument = require('pdfkit');
const { sumAccountValues, buildClientMetrics } = require('./calculations');
const { resolveClientNames, possessive } = require('./clientNames');

/** Executive palette */
const COLORS = {
  brand: '#1a3a52',
  brandLight: '#2a5573',
  text: '#1a1816',
  muted: '#5a5650',
  border: '#c5c0b8',
  borderLight: '#ddd9d2',
  pageTint: '#f8f7f5',
  sacsPanel: '#f3f6f5',
  green: '#0d6b42',
  greenLabel: '#0a5233',
  greenBg: '#e8f3ed',
  greenBorder: '#9cc4ad',
  red: '#7a1e1a',
  redLabel: '#5c1613',
  redBg: '#f6eceb',
  redBorder: '#c9a09d',
  excessBg: '#1a3a52',
  excessBorder: '#2a5573',
  greyFill: '#ebe9e5',
  greyBorder: '#c8c4bc',
  greyText: '#3a3834',
  blackBar: '#1a1816',
  grandFill: '#152535',
  grandAccent: '#c4a962',
  grandBorder: '#2a5573',
  white: '#ffffff',
  trustFill: '#f4f2ef',
  liabFill: '#faf9f7',
  rowAlt: '#faf9f8',
};

const MARGIN = 36;
const GUTTER = 12;
const ROW_H = 17;
const BOX_RADIUS = 4;

/** Every dollar amount: $10,500.00 */
function formatMoney(value) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);
}

function formatDate(iso) {
  if (!iso) return '—';
  const d = new Date(`${iso}T00:00:00`);
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function getQuarterInfo(date = new Date()) {
  const quarter = Math.floor(date.getMonth() / 3) + 1;
  return {
    label: `Q${quarter} ${date.getFullYear()}`,
    reportDate: date.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }),
    shortDate: date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }),
  };
}

function slugify(name) {
  return String(name)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40) || 'client';
}

function buildSectionTotals(accountStructure) {
  const { retirement, nonRetirement, trust } = accountStructure;
  return {
    retirementClient1: sumAccountValues(retirement?.client1),
    retirementClient2: sumAccountValues(retirement?.client2),
    nonRetirement: sumAccountValues(nonRetirement),
    trust: sumAccountValues(trust, 'zillowValue'),
    retirementCombined:
      sumAccountValues(retirement?.client1) +
      sumAccountValues(retirement?.client2),
  };
}

/**
 * @param {{ clientId?: string, staticProfile: object, sacs: object, accountStructure: object, reserves: object }} reportData
 * @returns {Promise<Buffer>}
 */
function generateClientReportPdf(reportData) {
  const client = {
    staticProfile: reportData.staticProfile,
    sacs: reportData.sacs,
    accountStructure: reportData.accountStructure,
    reserves: reportData.reserves ?? { insuranceDeductibles: 0 },
  };

  const metrics = buildClientMetrics(client);
  const totals = buildSectionTotals(client.accountStructure);
  const quarter = getQuarterInfo();
  const profile = client.staticProfile;
  const names = resolveClientNames(profile);
  const { accountStructure } = client;
  const householdName = profile.name || 'Client Household';

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'LETTER',
      margins: { top: MARGIN, bottom: 32, left: MARGIN, right: MARGIN },
      bufferPages: true,
    });
    const chunks = [];

    doc.on('data', (c) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const left = doc.page.margins.left;
    const pageWidth =
      doc.page.width - doc.page.margins.left - doc.page.margins.right;
    const bottomLimit = doc.page.height - doc.page.margins.bottom;
    let y = doc.page.margins.top;

    const ensureSpace = (h) => {
      if (y + h > bottomLimit) {
        doc.addPage();
        y = doc.page.margins.top;
      }
    };

    const roundedBox = (x, boxY, w, h, fill, stroke, lineW = 0.75) => {
      doc
        .fillColor(fill)
        .strokeColor(stroke)
        .lineWidth(lineW)
        .roundedRect(x, boxY, w, h, BOX_RADIUS)
        .fillAndStroke();
    };

    const drawGreySummaryBox = (x, boxY, w, h, label, amount) => {
      roundedBox(x, boxY, w, h, COLORS.greyFill, COLORS.greyBorder);
      doc
        .fillColor(COLORS.greyText)
        .font('Helvetica-Bold')
        .fontSize(7.5)
        .text(label.toUpperCase(), x + 12, boxY + 9, { width: w - 24 });
      doc
        .fillColor(COLORS.text)
        .font('Helvetica-Bold')
        .fontSize(13)
        .text(formatMoney(amount), x + 12, boxY + 20, {
          width: w - 24,
          align: 'right',
        });
    };

    const drawMoneyLine = (x, lineY, w, label, amount, options = {}) => {
      const { alt = false, boldAmount = true } = options;
      if (alt) {
        doc.fillColor(COLORS.rowAlt).rect(x, lineY - 2, w, ROW_H).fill();
      }
      doc
        .strokeColor(COLORS.borderLight)
        .lineWidth(0.25)
        .moveTo(x + 8, lineY + ROW_H - 3)
        .lineTo(x + w - 8, lineY + ROW_H - 3)
        .stroke();
      doc
        .fillColor(COLORS.text)
        .font('Helvetica')
        .fontSize(9)
        .text(label, x + 10, lineY + 2, { width: w - 110 });
      doc
        .fillColor(COLORS.text)
        .font(boldAmount ? 'Helvetica-Bold' : 'Helvetica')
        .fontSize(9)
        .text(formatMoney(amount), x, lineY + 2, {
          width: w - 12,
          align: 'right',
        });
    };

    const sectionTitle = (title, subtitle) => {
      ensureSpace(32);
      doc
        .fillColor(COLORS.brand)
        .font('Helvetica-Bold')
        .fontSize(11.5)
        .text(title, left, y);
      y += 14;
      if (subtitle) {
        doc
          .fillColor(COLORS.muted)
          .font('Helvetica')
          .fontSize(8)
          .text(subtitle, left, y, { width: pageWidth });
        y += 12;
      }
      doc
        .strokeColor(COLORS.brand)
        .lineWidth(1.5)
        .moveTo(left, y)
        .lineTo(left + pageWidth, y)
        .stroke();
      y += 10;
    };

    // —— Executive header band ——
    const headerH = 58;
    roundedBox(left, y, pageWidth, headerH, COLORS.brand, COLORS.brand, 0);
    doc
      .fillColor(COLORS.grandAccent)
      .rect(left, y + headerH - 3, pageWidth, 3)
      .fill();

    doc
      .fillColor(COLORS.white)
      .font('Helvetica-Bold')
      .fontSize(8)
      .text('ANDERSON WEALTH', left + 16, y + 12, { characterSpacing: 1.4 });

    doc
      .font('Helvetica-Bold')
      .fontSize(22)
      .text(householdName, left + 16, y + 24, { width: pageWidth * 0.62 });

    doc
      .font('Helvetica-Bold')
      .fontSize(10)
      .text(quarter.shortDate, left, y + 30, {
        width: pageWidth - 16,
        align: 'right',
      });
    doc
      .font('Helvetica')
      .fontSize(8.5)
      .text(`${quarter.label} Quarterly Report`, left, y + 44, {
        width: pageWidth - 16,
        align: 'right',
      });

    y += headerH + 12;

    const metaParts = [
      `${names.client1} & ${names.client2}`,
      profile.dateOfBirth?.client1 &&
        `${names.client1}: ${formatDate(profile.dateOfBirth.client1)}`,
      profile.dateOfBirth?.client2 &&
        `${names.client2}: ${formatDate(profile.dateOfBirth.client2)}`,
    ].filter(Boolean);

    doc
      .fillColor(COLORS.muted)
      .font('Helvetica')
      .fontSize(8.5)
      .text(metaParts.join('   |   '), left, y, { width: pageWidth });
    y += 16;

    // —— SACS ——
    sectionTitle(
      'SACS — Cashflow Strategy',
      'Monthly inflow, outflow budget, and derived excess'
    );

    const sacsH = 128;
    ensureSpace(sacsH + 28);
    roundedBox(left, y, pageWidth, sacsH, COLORS.sacsPanel, COLORS.border);

    const sacsY = y + 12;
    const colW = (pageWidth - 56) / 3;
    const cardY = sacsY + 22;
    const cardH = 58;

    // Inflow card
    const inX = left + 14;
    roundedBox(inX, cardY, colW, cardH, COLORS.greenBg, COLORS.greenBorder);
    doc
      .fillColor(COLORS.greenLabel)
      .font('Helvetica-Bold')
      .fontSize(8)
      .text('TOTAL INFLOW', inX, cardY + 10, { width: colW, align: 'center' });
    doc
      .fillColor(COLORS.green)
      .font('Helvetica-Bold')
      .fontSize(15)
      .text(formatMoney(client.sacs.inflow), inX, cardY + 24, {
        width: colW,
        align: 'center',
      });
    doc
      .fillColor(COLORS.muted)
      .font('Helvetica')
      .fontSize(7.5)
      .text('Salary / monthly inflow', inX, cardY + 44, {
        width: colW,
        align: 'center',
      });

    // Outflow card
    const outX = inX + colW + 14;
    roundedBox(outX, cardY, colW, cardH, COLORS.redBg, COLORS.redBorder);
    doc
      .fillColor(COLORS.redLabel)
      .font('Helvetica-Bold')
      .fontSize(8)
      .text('OUTFLOW BUDGET', outX, cardY + 10, { width: colW, align: 'center' });
    doc
      .fillColor(COLORS.red)
      .font('Helvetica-Bold')
      .fontSize(15)
      .text(formatMoney(client.sacs.outflow), outX, cardY + 24, {
        width: colW,
        align: 'center',
      });
    doc
      .fillColor(COLORS.muted)
      .font('Helvetica')
      .fontSize(7.5)
      .text('Agreed expense budget', outX, cardY + 44, {
        width: colW,
        align: 'center',
      });

    // Excess callout
    const excX = outX + colW + 14;
    roundedBox(excX, cardY, colW, cardH, COLORS.excessBg, COLORS.excessBorder, 1);
    doc
      .fillColor(COLORS.white)
      .font('Helvetica-Bold')
      .fontSize(7.5)
      .text('MONTHLY SACS EXCESS', excX, cardY + 8, {
        width: colW,
        align: 'center',
      });
    doc
      .font('Helvetica-Bold')
      .fontSize(17)
      .text(formatMoney(metrics.sacsExcess), excX, cardY + 22, {
        width: colW,
        align: 'center',
      });
    doc
      .font('Helvetica')
      .fontSize(7)
      .text('Inflow minus outflow', excX, cardY + 44, {
        width: colW,
        align: 'center',
      });

    y += sacsH + 8;

    const reserveH = 28;
    roundedBox(left, y, pageWidth, reserveH, COLORS.greyFill, COLORS.greyBorder);
    doc
      .fillColor(COLORS.greyText)
      .font('Helvetica-Bold')
      .fontSize(7.5)
      .text('PRIVATE RESERVE TARGET', left + 12, y + 8);
    doc
      .fillColor(COLORS.text)
      .font('Helvetica-Bold')
      .fontSize(11)
      .text(formatMoney(metrics.privateReserveTarget), left, y + 6, {
        width: pageWidth - 12,
        align: 'right',
      });
    doc
      .fillColor(COLORS.muted)
      .font('Helvetica')
      .fontSize(7)
      .text(
        `(6 × expenses) + deductibles ${formatMoney(client.reserves.insuranceDeductibles)}`,
        left + 12,
        y + 18
      );
    y += reserveH + 14;

    // —— TCC ——
    sectionTitle(
      'TCC — Total Client Capital',
      'Net worth composition — liabilities reported separately below'
    );

    const colWidth = (pageWidth - GUTTER) / 2;
    const ret1Title = `${possessive(names.client1)} Retirement Only`;
    const ret2Title = `${possessive(names.client2)} Retirement Only`;

    const countRows = (accounts) =>
      (accounts?.length ? accounts : [{ label: '—', balance: 0 }]).length;

    const retRows = Math.max(
      countRows(accountStructure.retirement?.client1),
      countRows(accountStructure.retirement?.client2)
    );
    const retPanelH = 40 + retRows * ROW_H + 12;

    ensureSpace(retPanelH + 8);

    const drawRetirementPanel = (x, title, accounts, subtotal) => {
      const rows = accounts?.length ? accounts : [{ label: '—', balance: 0 }];
      let py = y;

      roundedBox(x, py, colWidth, retPanelH, COLORS.white, COLORS.border);
      drawGreySummaryBox(x + 8, py + 8, colWidth - 16, 36, title, subtotal);
      py += 50;

      rows.forEach((item, i) => {
        drawMoneyLine(x, py, colWidth, item.label || 'Account', item.balance, {
          alt: i % 2 === 1,
        });
        py += ROW_H;
      });
    };

    drawRetirementPanel(
      left,
      ret1Title,
      accountStructure.retirement?.client1,
      totals.retirementClient1
    );
    drawRetirementPanel(
      left + colWidth + GUTTER,
      ret2Title,
      accountStructure.retirement?.client2,
      totals.retirementClient2
    );

    y += retPanelH + 10;

    const combH = 32;
    drawGreySummaryBox(
      left,
      y,
      pageWidth,
      combH,
      'Combined Retirement Total',
      totals.retirementCombined
    );
    y += combH + 12;

    // Non-retirement
    const nrRows = accountStructure.nonRetirement?.length
      ? accountStructure.nonRetirement
      : [{ label: '—', balance: 0 }];
    const nrPanelH = 38 + nrRows.length * ROW_H + 10;
    ensureSpace(nrPanelH + 10);

    roundedBox(left, y, pageWidth, nrPanelH, COLORS.white, COLORS.border);
    let ny = y;
    doc.fillColor(COLORS.blackBar).rect(left + 1, ny + 1, pageWidth - 2, 34, 3).fill();
    doc
      .fillColor(COLORS.white)
      .font('Helvetica-Bold')
      .fontSize(8.5)
      .text('NON RETIREMENT TOTAL', left + 14, ny + 11);
    doc
      .font('Helvetica-Bold')
      .fontSize(14)
      .text(formatMoney(totals.nonRetirement), left, ny + 9, {
        width: pageWidth - 14,
        align: 'right',
      });
    ny += 40;

    nrRows.forEach((item, i) => {
      drawMoneyLine(left, ny, pageWidth, item.label || 'Account', item.balance, {
        alt: i % 2 === 1,
      });
      ny += ROW_H;
    });
    y += nrPanelH + 12;

    // Trust — centered
    const trustItems = accountStructure.trust?.length
      ? accountStructure.trust
      : [{ address: '—', zillowValue: 0 }];
    const trustH = 36 + trustItems.length * 32;
    ensureSpace(trustH + 12);

    const trustW = pageWidth * 0.78;
    const trustX = left + (pageWidth - trustW) / 2;
    roundedBox(trustX, y, trustW, trustH, COLORS.trustFill, COLORS.border);

    let ty = y + 12;
    doc
      .fillColor(COLORS.brand)
      .font('Helvetica-Bold')
      .fontSize(9)
      .text('TRUST / REAL ESTATE', trustX, ty, { width: trustW, align: 'center' });
    ty += 16;

    trustItems.forEach((item) => {
      doc
        .fillColor(COLORS.text)
        .font('Helvetica')
        .fontSize(8.5)
        .text(item.address || item.label || 'Property', trustX + 14, ty, {
          width: trustW - 28,
          align: 'center',
        });
      ty += 13;
      doc
        .font('Helvetica-Bold')
        .fontSize(12)
        .text(formatMoney(item.zillowValue), trustX, ty, {
          width: trustW,
          align: 'center',
        });
      ty += 20;
    });
    y += trustH + 10;

    // Trust subtotal grey box
    const trustSumH = 30;
    drawGreySummaryBox(left, y, pageWidth, trustSumH, 'Trust / Real Estate Total', totals.trust);
    y += trustSumH + 12;

    // Grand total — distinct executive banner
    const grandH = 46;
    ensureSpace(grandH + 36);

    roundedBox(left, y, pageWidth, grandH, COLORS.grandFill, COLORS.grandBorder, 1.25);
    doc
      .fillColor(COLORS.grandAccent)
      .rect(left + 1, y + 1, 5, grandH - 2)
      .fill();
    doc
      .fillColor(COLORS.white)
      .font('Helvetica-Bold')
      .fontSize(10)
      .text('GRAND TOTAL NET WORTH', left + 18, y + 14);
    doc
      .font('Helvetica-Bold')
      .fontSize(20)
      .text(formatMoney(metrics.grandTotalNetWorth), left, y + 12, {
        width: pageWidth - 18,
        align: 'right',
      });
    doc
      .font('Helvetica')
      .fontSize(7.5)
      .fillColor('#b8c5d0')
      .text(
        'Retirement + non-retirement + trust  |  Liabilities not included',
        left + 18,
        y + 32,
        { width: pageWidth - 36 }
      );
    y += grandH + 14;

    // Liabilities — isolated reference
    const liabRows = accountStructure.liabilities?.length
      ? accountStructure.liabilities
      : [{ label: '—', balance: 0 }];
    const liabH = 52 + liabRows.length * ROW_H + 28;
    ensureSpace(liabH);

    roundedBox(left, y, pageWidth, liabH, COLORS.liabFill, COLORS.red, 1);
    let ly = y + 12;
    doc
      .fillColor(COLORS.red)
      .font('Helvetica-Bold')
      .fontSize(9)
      .text('LIABILITIES — FINANCIAL REFERENCE ONLY', left + 14, ly);
    ly += 13;
    doc
      .fillColor(COLORS.muted)
      .font('Helvetica')
      .fontSize(7.5)
      .text(
        'Unlinked from net worth. For advisor disclosure only — not subtracted from grand total.',
        left + 14,
        ly,
        { width: pageWidth - 28 }
      );
    ly += 18;

    liabRows.forEach((item, i) => {
      drawMoneyLine(left, ly, pageWidth, item.label || 'Liability', item.balance, {
        alt: i % 2 === 1,
      });
      ly += ROW_H;
    });

    ly += 6;
    roundedBox(left + 10, ly, pageWidth - 20, 30, COLORS.redBg, COLORS.redBorder);
    doc
      .fillColor(COLORS.redLabel)
      .font('Helvetica-Bold')
      .fontSize(8)
      .text('LIABILITIES TOTAL', left + 22, ly + 9);
    doc
      .fillColor(COLORS.red)
      .font('Helvetica-Bold')
      .fontSize(12)
      .text(formatMoney(metrics.liabilitiesTotal), left, ly + 7, {
        width: pageWidth - 22,
        align: 'right',
      });

    y += liabH + 6;

    doc
      .fillColor(COLORS.muted)
      .font('Helvetica')
      .fontSize(7)
      .text(
        `Confidential — Anderson Wealth  |  ${householdName}  |  ${quarter.reportDate}`,
        left,
        doc.page.height - 24,
        { width: pageWidth, align: 'center' }
      );

    doc.end();
  });
}

module.exports = {
  generateClientReportPdf,
  formatMoney,
  slugify,
  getQuarterInfo,
  resolveClientNames,
  possessive,
};
