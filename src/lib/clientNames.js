/**
 * Resolve display names for client 1 / client 2 from profile data.
 */
function possessive(name) {
  const n = String(name || '').trim();
  if (!n) return "Client's";
  return /s$/i.test(n) ? `${n}'` : `${n}'s`;
}

function resolveClientNames(profile = {}) {
  if (profile.clientNames?.client1 && profile.clientNames?.client2) {
    return {
      client1: profile.clientNames.client1.trim(),
      client2: profile.clientNames.client2.trim(),
    };
  }

  const household = profile.name || '';
  if (household.includes('&')) {
    const [left, right] = household.split('&').map((s) => s.trim());
    const client1 = left.split(/\s+/)[0] || 'Client 1';
    const client2 = right.split(/\s+/)[0] || 'Client 2';
    return { client1, client2 };
  }

  return { client1: 'Client 1', client2: 'Client 2' };
}

module.exports = {
  resolveClientNames,
  possessive,
};
