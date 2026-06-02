const express = require('express');
const {
  generateClientReportPdf,
  slugify,
  getQuarterInfo,
} = require('../lib/pdfReport');

const router = express.Router();

/**
 * POST /api/pdf/export
 * Body: same shape as /api/calculate plus optional clientId
 */
router.post('/export', async (req, res, next) => {
  try {
    const payload = req.body;

    if (!payload?.staticProfile || !payload?.sacs || !payload?.accountStructure) {
      return res.status(400).json({
        error: 'Request must include staticProfile, sacs, and accountStructure',
      });
    }

    const pdfBuffer = await generateClientReportPdf(payload);
    const name = payload.staticProfile.name || 'client';
    const quarter = getQuarterInfo().label.replace(/\s/g, '_');
    const filename = `AW_Report_${slugify(name)}_${quarter}.pdf`;

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Length', pdfBuffer.length);
    res.send(pdfBuffer);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
