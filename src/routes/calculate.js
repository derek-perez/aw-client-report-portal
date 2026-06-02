const express = require('express');
const { buildClientMetrics } = require('../lib/calculations');

const router = express.Router();

/**
 * POST /api/calculate
 * Accepts client-shaped payload from the form and returns computed metrics.
 */
router.post('/', (req, res) => {
  const payload = req.body;

  if (!payload?.staticProfile || !payload?.sacs || !payload?.accountStructure) {
    return res.status(400).json({
      error: 'Request must include staticProfile, sacs, and accountStructure',
    });
  }

  const client = {
    staticProfile: payload.staticProfile,
    sacs: payload.sacs,
    accountStructure: payload.accountStructure,
    reserves: payload.reserves ?? { insuranceDeductibles: 0 },
  };

  res.json({ metrics: buildClientMetrics(client) });
});

module.exports = router;
