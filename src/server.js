const express = require('express');
const path = require('path');
const clientsRouter = require('./routes/clients');
const calculateRouter = require('./routes/calculate');
const pdfRouter = require('./routes/pdf');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, '../public')));

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/calculate', calculateRouter);
app.use('/api/pdf', pdfRouter);
app.use('/api/clients', clientsRouter);

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

app.use((_req, res) => {
  res.status(404).json({ error: 'Not found' });
});

app.listen(PORT, () => {
  console.log(`AW Client Report Portal API listening on http://localhost:${PORT}`);
});
