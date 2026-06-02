(function () {
  const API = '';

  let currentClient = null;
  let rowIdCounter = 0;

  function possessive(name) {
    const n = String(name || '').trim();
    if (!n) return "Client's";
    return /s$/i.test(n) ? `${n}'` : `${n}'s`;
  }

  function resolveClientNames(profile) {
    if (profile?.clientNames?.client1 && profile?.clientNames?.client2) {
      return {
        client1: profile.clientNames.client1,
        client2: profile.clientNames.client2,
      };
    }
    const household = profile?.name || '';
    if (household.includes('&')) {
      const [left, right] = household.split('&').map((s) => s.trim());
      return {
        client1: left.split(/\s+/)[0] || 'Client 1',
        client2: right.split(/\s+/)[0] || 'Client 2',
      };
    }
    return { client1: 'Client 1', client2: 'Client 2' };
  }

  function updateRetirementSectionTitles(profile) {
    const names = resolveClientNames(profile);
    const blocks = document.querySelectorAll('[data-section^="retirement-"]');
    blocks.forEach((block) => {
      const key = block.dataset.section;
      const heading = block.querySelector('h3');
      if (!heading) return;
      if (key === 'retirement-client1') {
        heading.textContent = `${possessive(names.client1)} Retirement Only`;
      } else if (key === 'retirement-client2') {
        heading.textContent = `${possessive(names.client2)} Retirement Only`;
      }
    });
  }

  const els = {
    select: document.getElementById('client-select'),
    workspace: document.getElementById('workspace'),
    emptyState: document.getElementById('empty-state'),
    profileFields: document.getElementById('profile-fields'),
    inflow: document.getElementById('sacs-inflow'),
    outflow: document.getElementById('sacs-outflow'),
    deductibles: document.getElementById('insurance-deductibles'),
    btnCalculate: document.getElementById('btn-calculate'),
    btnExportPdf: document.getElementById('btn-export-pdf'),
    calcStatus: document.getElementById('calc-status'),
    resultsPanel: document.getElementById('results-panel'),
    resultSacs: document.getElementById('result-sacs-excess'),
    resultReserve: document.getElementById('result-reserve'),
    resultNetWorth: document.getElementById('result-net-worth'),
    resultLiabilities: document.getElementById('result-liabilities'),
  };

  const listIds = {
    'retirement-client1': 'list-retirement-client1',
    'retirement-client2': 'list-retirement-client2',
    nonRetirement: 'list-nonRetirement',
    trust: 'list-trust',
    liabilities: 'list-liabilities',
  };

  function formatCurrency(n) {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0,
    }).format(n);
  }

  function formatDate(iso) {
    if (!iso) return '—';
    const d = new Date(iso + 'T00:00:00');
    return d.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  }

  function nextRowId() {
    rowIdCounter += 1;
    return `row-${rowIdCounter}`;
  }

  async function fetchJson(url, options) {
    const res = await fetch(API + url, options);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || res.statusText);
    return data;
  }

  async function loadClientList() {
    const { clients } = await fetchJson('/api/clients/list');
    els.select.innerHTML =
      '<option value="">— Choose a client —</option>' +
      clients
        .map((c) => `<option value="${c.id}">${escapeHtml(c.name)}</option>`)
        .join('');
    els.select.disabled = false;
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  function renderProfile(profile) {
    const dob1 = profile.dateOfBirth?.client1;
    const dob2 = profile.dateOfBirth?.client2;
    const ssn1 = profile.ssnLast4?.client1;
    const ssn2 = profile.ssnLast4?.client2;

    const names = resolveClientNames(profile);

    const items = [
      ['Client name', profile.name],
      ['Client 1', names.client1],
      ['Client 2', names.client2],
      [`${names.client1} DOB`, formatDate(dob1)],
      [`${names.client2} DOB`, formatDate(dob2)],
      [`SSN last 4 (${names.client1})`, ssn1 ? `•••-••-${ssn1}` : '—'],
      [`SSN last 4 (${names.client2})`, ssn2 ? `•••-••-${ssn2}` : '—'],
      ['Monthly salary', formatCurrency(profile.monthlySalary)],
      ['Agreed expense budget', formatCurrency(profile.agreedExpenseBudget)],
    ];

    els.profileFields.innerHTML = items
      .map(
        ([label, value]) =>
          `<div class="profile-item"><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(String(value))}</dd></div>`
      )
      .join('');
  }

  function createBalanceRow(account, sectionKey) {
    const row = document.createElement('div');
    row.className = 'account-row balance-row';
    row.dataset.rowId = account?.id || nextRowId();
    row.innerHTML = `
      <div>
        <label>Label</label>
        <input type="text" class="input-label" value="${escapeAttr(account?.label || '')}" placeholder="Account name" />
      </div>
      <div>
        <label>Balance</label>
        <input type="number" class="input-balance" min="0" step="100" value="${account?.balance ?? 0}" />
      </div>
      <button type="button" class="btn btn-remove" title="Remove row" aria-label="Remove account">×</button>
    `;
    row.querySelector('.btn-remove').addEventListener('click', () => row.remove());
    return row;
  }

  function createTrustRow(trust) {
    const row = document.createElement('div');
    row.className = 'account-row trust-row';
    row.dataset.rowId = trust?.id || nextRowId();
    row.innerHTML = `
      <div>
        <label>Address</label>
        <input type="text" class="input-address" value="${escapeAttr(trust?.address || '')}" placeholder="Property address" />
      </div>
      <div>
        <label>Zillow value</label>
        <input type="number" class="input-zillow" min="0" step="1000" value="${trust?.zillowValue ?? 0}" />
      </div>
      <button type="button" class="btn btn-remove" title="Remove row" aria-label="Remove property">×</button>
    `;
    row.querySelector('.btn-remove').addEventListener('click', () => row.remove());
    return row;
  }

  function escapeAttr(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/</g, '&lt;');
  }

  function clearAccountLists() {
    Object.values(listIds).forEach((id) => {
      document.getElementById(id).innerHTML = '';
    });
  }

  function renderAccountLists(structure) {
    clearAccountLists();
    const ret = structure.retirement || {};

    (ret.client1 || []).forEach((a) =>
      document.getElementById(listIds['retirement-client1']).appendChild(createBalanceRow(a))
    );
    (ret.client2 || []).forEach((a) =>
      document.getElementById(listIds['retirement-client2']).appendChild(createBalanceRow(a))
    );
    (structure.nonRetirement || []).forEach((a) =>
      document.getElementById(listIds.nonRetirement).appendChild(createBalanceRow(a))
    );
    (structure.trust || []).forEach((t) =>
      document.getElementById(listIds.trust).appendChild(createTrustRow(t))
    );
    (structure.liabilities || []).forEach((a) =>
      document.getElementById(listIds.liabilities).appendChild(createBalanceRow(a))
    );
  }

  function fillSacsAndReserves(client) {
    const profile = client.staticProfile;
    const sacs = client.sacs || {};

    els.inflow.value = sacs.inflow ?? profile.monthlySalary ?? 0;
    els.outflow.value = sacs.outflow ?? profile.agreedExpenseBudget ?? 0;
    els.deductibles.value = client.reserves?.insuranceDeductibles ?? 0;
  }

  async function loadClient(id) {
    const { client } = await fetchJson(`/api/clients/${id}`);
    currentClient = client;

    renderProfile(client.staticProfile);
    updateRetirementSectionTitles(client.staticProfile);
    fillSacsAndReserves(client);
    renderAccountLists(client.accountStructure);

    els.workspace.classList.remove('hidden');
    els.emptyState.classList.add('hidden');
    els.resultsPanel.hidden = true;
    els.calcStatus.textContent = '';
    els.btnExportPdf.disabled = false;

    await runCalculate(false);
  }

  function collectBalanceRows(containerId) {
    const container = document.getElementById(containerId);
    return [...container.querySelectorAll('.account-row')].map((row) => ({
      id: row.dataset.rowId,
      label: row.querySelector('.input-label')?.value || '',
      balance: Number(row.querySelector('.input-balance')?.value) || 0,
    }));
  }

  function collectTrustRows() {
    const container = document.getElementById(listIds.trust);
    return [...container.querySelectorAll('.account-row')].map((row) => ({
      id: row.dataset.rowId,
      address: row.querySelector('.input-address')?.value || '',
      zillowValue: Number(row.querySelector('.input-zillow')?.value) || 0,
    }));
  }

  function buildPayload() {
    if (!currentClient) return null;

    return {
      clientId: currentClient.id,
      staticProfile: {
        ...currentClient.staticProfile,
        agreedExpenseBudget: Number(els.outflow.value) || 0,
      },
      sacs: {
        inflow: Number(els.inflow.value) || 0,
        outflow: Number(els.outflow.value) || 0,
      },
      accountStructure: {
        retirement: {
          client1: collectBalanceRows(listIds['retirement-client1']),
          client2: collectBalanceRows(listIds['retirement-client2']),
        },
        nonRetirement: collectBalanceRows(listIds.nonRetirement),
        trust: collectTrustRows(),
        liabilities: collectBalanceRows(listIds.liabilities),
      },
      reserves: {
        insuranceDeductibles: Number(els.deductibles.value) || 0,
      },
    };
  }

  function displayMetrics(metrics) {
    els.resultsPanel.hidden = false;

    const excess = metrics.sacsExcess;
    els.resultSacs.textContent = formatCurrency(excess);
    els.resultSacs.className = 'result-value ' + (excess >= 0 ? 'positive' : 'negative');

    els.resultReserve.textContent = formatCurrency(metrics.privateReserveTarget);
    els.resultNetWorth.textContent = formatCurrency(metrics.grandTotalNetWorth);
    els.resultLiabilities.textContent = formatCurrency(metrics.liabilitiesTotal);
  }

  async function runCalculate(showFeedback = true) {
    const payload = buildPayload();
    if (!payload) return;

    els.btnCalculate.disabled = true;
    if (showFeedback) {
      els.calcStatus.textContent = 'Calculating…';
      els.calcStatus.className = 'calc-status';
    }

    try {
      const { metrics } = await fetchJson('/api/calculate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      displayMetrics(metrics);
      if (showFeedback) {
        els.calcStatus.textContent = 'Results updated.';
        els.calcStatus.className = 'calc-status success';
      }
    } catch (err) {
      if (showFeedback) {
        els.calcStatus.textContent = err.message || 'Calculation failed.';
        els.calcStatus.className = 'calc-status error';
      }
    } finally {
      els.btnCalculate.disabled = false;
    }
  }

  function handleAddSection(sectionKey) {
    const listId = listIds[sectionKey];
    const container = document.getElementById(listId);
    if (sectionKey === 'trust') {
      container.appendChild(createTrustRow({}));
    } else {
      container.appendChild(createBalanceRow({}));
    }
  }

  document.querySelectorAll('[data-add]').forEach((btn) => {
    btn.addEventListener('click', () => handleAddSection(btn.dataset.add));
  });

  function parseFilenameFromDisposition(header) {
    if (!header) return null;
    const match = header.match(/filename="?([^";\n]+)"?/i);
    return match ? match[1].trim() : null;
  }

  async function exportPdf() {
    const payload = buildPayload();
    if (!payload) return;

    els.btnExportPdf.disabled = true;
    els.btnCalculate.disabled = true;
    els.calcStatus.textContent = 'Generating PDF…';
    els.calcStatus.className = 'calc-status';

    try {
      const res = await fetch(API + '/api/pdf/export', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'PDF export failed');
      }

      const blob = await res.blob();
      const filename =
        parseFilenameFromDisposition(res.headers.get('Content-Disposition')) ||
        'AW_Client_Report.pdf';

      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);

      els.calcStatus.textContent = 'PDF downloaded.';
      els.calcStatus.className = 'calc-status success';
    } catch (err) {
      els.calcStatus.textContent = err.message || 'PDF export failed.';
      els.calcStatus.className = 'calc-status error';
    } finally {
      els.btnExportPdf.disabled = false;
      els.btnCalculate.disabled = false;
    }
  }

  els.btnCalculate.addEventListener('click', () => runCalculate(true));
  els.btnExportPdf.addEventListener('click', exportPdf);

  els.select.addEventListener('change', () => {
    const id = els.select.value;
    els.btnExportPdf.disabled = true;
    if (!id) {
      els.workspace.classList.add('hidden');
      els.emptyState.classList.remove('hidden');
      currentClient = null;
      return;
    }
    loadClient(id).catch((err) => {
      els.calcStatus.textContent = err.message;
      els.calcStatus.className = 'calc-status error';
    });
  });

  loadClientList().catch((err) => {
    els.select.innerHTML = '<option value="">Failed to load clients</option>';
    console.error(err);
  });
})();
