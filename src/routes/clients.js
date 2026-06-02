const express = require('express');
const clientStore = require('../services/clientStore');

const router = express.Router();

/** GET /api/clients/list — id + name only (for dropdown) */
router.get('/list', (_req, res) => {
  const clients = clientStore.readClients().map((c) => ({
    id: c.id,
    name: c.staticProfile.name,
  }));
  res.json({ clients });
});

/** GET /api/clients — list all clients (with computed metrics) */
router.get('/', (_req, res) => {
  const clients = clientStore.readClients().map(clientStore.withMetrics);
  res.json({ clients });
});

/** GET /api/clients/:id — single client with metrics */
router.get('/:id', (req, res) => {
  const client = clientStore.findClientById(req.params.id);
  if (!client) {
    return res.status(404).json({ error: 'Client not found' });
  }
  res.json({ client: clientStore.withMetrics(client) });
});

/** GET /api/clients/:id/metrics — metrics only */
router.get('/:id/metrics', (req, res) => {
  const client = clientStore.findClientById(req.params.id);
  if (!client) {
    return res.status(404).json({ error: 'Client not found' });
  }
  res.json({ id: client.id, metrics: clientStore.withMetrics(client).metrics });
});

module.exports = router;
