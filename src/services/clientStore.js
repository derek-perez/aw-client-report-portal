const fs = require('fs');
const path = require('path');
const { buildClientMetrics } = require('../lib/calculations');

const DATA_PATH = path.join(__dirname, '../../data/clients.json');

function readClients() {
  const raw = fs.readFileSync(DATA_PATH, 'utf8');
  return JSON.parse(raw);
}

function findClientById(id) {
  return readClients().find((c) => c.id === id) ?? null;
}

function withMetrics(client) {
  return {
    ...client,
    metrics: buildClientMetrics(client),
  };
}

module.exports = {
  readClients,
  findClientById,
  withMetrics,
};
