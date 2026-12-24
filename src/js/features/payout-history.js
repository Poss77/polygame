// ==============================================================================
// POLYGAME: PUBLIC PRIVACY-SAFE TRANSACTION HISTORY (POL & PGT WITHDRAWALS)
// Displays anonymized on-chain withdrawals with direct PolygonScan links.
// Zero usernames, zero player IDs, and zero wallet addresses are exposed.
// ==============================================================================

import { supabase, TOKEN_CONTRACT_ADDRESS } from '../core/config.js';
import { openModal, closeModal, escapeHtml } from '../core/ui.js';

const PAGE_SIZE = 25;
const TX_HASH_RE = /^0x[a-f0-9]{64}$/i;

let _activeFilter = 'ALL'; // 'ALL' | 'POL' | 'PGT' | 'VERIFIED_TX'
let _currentPage = 1;
let _totalFiltered = 0;
let _lastSummary = null;
let _lastLoadedAt = 0;
let _isLoading = false;
let _lastRows = [];
let _lastFilterLoaded = '';
let _lastPageLoaded = 0;

function updateHomepagePayoutPill(summary) {
  if (typeof document === 'undefined' || !summary) return;
  const totalPayouts = Number(summary.total_payouts || 0);
  if (totalPayouts <= 0) return;

  const labelEl = document.getElementById('homepage-tx-history-label');
  if (labelEl) {
    labelEl.textContent = `🧾 ${totalPayouts.toLocaleString()} Verified Payout${totalPayouts === 1 ? '' : 's'}`;
  }
  const btnEl = document.getElementById('btn-homepage-tx-history');
  if (btnEl) {
    const totalPgt = Number(summary.total_pgt_withdrawn || 0).toLocaleString(undefined, { maximumFractionDigits: 0 });
    const totalPol = Number(summary.total_pol_withdrawn || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 4 });
    btnEl.title = `${totalPayouts.toLocaleString()} verified payouts · ${totalPgt} PGT & ${totalPol} POL paid on Polygon — click to verify on PolygonScan`;
  }
}

export async function hydrateHomepagePayoutPill() {
  try {
    const client = supabase || window.supabaseClient || window.supabase;
    if (!client || typeof client.rpc !== 'function') return;
    if (!document.getElementById('btn-homepage-tx-history')) return;
    const { data, error } = await client.rpc('get_public_withdrawal_history', {
      p_currency: 'ALL',
      p_limit: 1,
      p_offset: 0
    });
    if (!error && data && data.success && data.summary) {
      updateHomepagePayoutPill(data.summary);
    }
  } catch (_) {}
}

function formatUtcTimestamp(isoStr) {
  if (!isoStr) return '--';
  try {
    const d = new Date(isoStr);
    if (Number.isNaN(d.getTime())) return '--';
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const mon = months[d.getUTCMonth()];
    const day = String(d.getUTCDate()).padStart(2, '0');
    const yr = d.getUTCFullYear();
    const hh = String(d.getUTCHours()).padStart(2, '0');
    const mm = String(d.getUTCMinutes()).padStart(2, '0');
    return `${mon} ${day}, ${yr} · ${hh}:${mm} UTC`;
  } catch (_) {
    return '--';
  }
}

function formatAmount(amount, currency) {
  const num = Number(amount || 0);
  if (currency === 'POL') {
    return `${num.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 4 })} POL`;
  }
  return `${num.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 })} PGT`;
}

function renderSummary(summary) {
  const el = document.getElementById('payout-history-summary');
  if (!el) return;
  const s = summary || {};
  const totalPayouts = Number(s.total_payouts || 0);
  const directTx = Number(s.direct_tx_count || 0);
  const totalPgt = Number(s.total_pgt_withdrawn || 0);
  const pgtCount = Number(s.total_pgt_count || 0);
  const totalPol = Number(s.total_pol_withdrawn || 0);
  const polCount = Number(s.total_pol_count || 0);

  el.innerHTML = `
    <div class="payout-summary-card">
      <div class="payout-summary-label">Total Payouts</div>
      <div class="payout-summary-value">${totalPayouts.toLocaleString()}</div>
      <div class="payout-summary-sub">${directTx.toLocaleString()} direct TX link${directTx === 1 ? '' : 's'}</div>
    </div>
    <div class="payout-summary-card pgt">
      <div class="payout-summary-label">Total PGT Withdrawn</div>
      <div class="payout-summary-value">${totalPgt.toLocaleString(undefined, { maximumFractionDigits: 0 })} <span class="payout-summary-unit">PGT</span></div>
      <div class="payout-summary-sub">${pgtCount.toLocaleString()} withdrawal${pgtCount === 1 ? '' : 's'}</div>
    </div>
    <div class="payout-summary-card pol">
      <div class="payout-summary-label">Total POL Paid Out</div>
      <div class="payout-summary-value">${totalPol.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 4 })} <span class="payout-summary-unit">POL</span></div>
      <div class="payout-summary-sub">${polCount.toLocaleString()} payout${polCount === 1 ? '' : 's'}</div>
    </div>
  `;
}

function renderFilters() {
  const el = document.getElementById('payout-history-filters');
  if (!el) return;
  const tabs = [
    { key: 'ALL', label: 'All Payouts' },
    { key: 'POL', label: '💎 POL' },
    { key: 'PGT', label: '🪙 PGT' },
    { key: 'VERIFIED_TX', label: '🔗 Direct TX Links' }
  ];
  el.innerHTML = tabs.map(tab => `
    <button
      type="button"
      class="payout-filter-btn${_activeFilter === tab.key ? ' active' : ''}"
      onclick="window.setPayoutHistoryFilter('${tab.key}')"
    >${tab.label}</button>
  `).join('') + `
    <button type="button" class="payout-filter-refresh" onclick="window.refreshPayoutHistory()" title="Refresh transaction history">↻ Refresh</button>
  `;
}

function renderTable(rows, stateMessage = null) {
  const wrap = document.getElementById('payout-history-table-wrap');
  if (!wrap) return;

  if (stateMessage) {
    wrap.innerHTML = `<div class="payout-history-state">${escapeHtml(stateMessage)}</div>`;
    return;
  }

  if (!Array.isArray(rows) || rows.length === 0) {
    wrap.innerHTML = `<div class="payout-history-state">No withdrawals found for this filter yet.</div>`;
    return;
  }

  const contractAddr = TOKEN_CONTRACT_ADDRESS || '0x701100D19b1a93672cfe7291EA455b4220631209';
  const bodyHtml = rows.map(row => {
    const currency = String(row.currency || 'PGT').toUpperCase();
    const isPol = currency === 'POL';
    const typeLabel = escapeHtml(row.payout_type || (isPol ? 'POL Payout' : 'PGT Withdrawal'));
    const amountStr = escapeHtml(formatAmount(row.amount, currency));
    const dateStr = escapeHtml(formatUtcTimestamp(row.created_at));
    const rawTx = String(row.tx_hash || '').trim().toLowerCase();
    const hasValidTx = TX_HASH_RE.test(rawTx);

    const txCellHtml = hasValidTx
      ? `<a class="payout-tx-link" href="https://polygonscan.com/tx/${rawTx}" target="_blank" rel="noopener noreferrer" title="Verify transaction on PolygonScan">
           <span class="payout-tx-dot"></span>
           <span>${rawTx.slice(0, 6)}...${rawTx.slice(-4)}</span>
           <span aria-hidden="true">↗</span>
         </a>`
      : `<a class="payout-tx-link-contract" href="https://polygonscan.com/token/${contractAddr}#tokentxns" target="_blank" rel="noopener noreferrer" title="Historical instant withdrawal prior to per-TX hash logging — view PGT token transfers on PolygonScan">
           <span>PGT Contract ↗</span>
         </a>`;

    return `
      <tr>
        <td class="payout-col-date">${dateStr}</td>
        <td>
          <span class="payout-type-badge ${isPol ? 'payout-badge-pol' : 'payout-badge-pgt'}">${typeLabel}</span>
        </td>
        <td class="payout-col-amount ${isPol ? 'pol' : 'pgt'}">${amountStr}</td>
        <td class="payout-col-tx">${txCellHtml}</td>
      </tr>
    `;
  }).join('');

  wrap.innerHTML = `
    <table class="payout-history-table">
      <thead>
        <tr>
          <th>Date (UTC)</th>
          <th>Type</th>
          <th style="text-align: right;">Amount</th>
          <th style="text-align: right;">PolygonScan</th>
        </tr>
      </thead>
      <tbody>${bodyHtml}</tbody>
    </table>
  `;
}

function renderPagination() {
  const el = document.getElementById('payout-history-pagination');
  if (!el) return;
  const totalPages = Math.max(1, Math.ceil(_totalFiltered / PAGE_SIZE));
  const safePage = Math.min(Math.max(1, _currentPage), totalPages);
  el.innerHTML = `
    <button type="button" class="payout-page-btn" onclick="window.changePayoutHistoryPage(-1)" ${safePage <= 1 ? 'disabled' : ''}>◀ Prev</button>
    <span class="payout-page-info">Page ${safePage} of ${totalPages} · ${_totalFiltered.toLocaleString()} payout${_totalFiltered === 1 ? '' : 's'}</span>
    <button type="button" class="payout-page-btn" onclick="window.changePayoutHistoryPage(1)" ${safePage >= totalPages ? 'disabled' : ''}>Next ▶</button>
  `;
}

export async function loadPayoutHistory(page = 1, force = false) {
  if (_isLoading) return;
  const client = supabase || window.supabaseClient || window.supabase;
  if (!client || typeof client.rpc !== 'function') {
    renderTable([], 'Database connection unavailable. Please try again shortly.');
    return;
  }

  const targetPage = Math.max(1, Number(page) || 1);
  const now = Date.now();
  if (
    !force &&
    _lastRows.length > 0 &&
    _lastFilterLoaded === _activeFilter &&
    _lastPageLoaded === targetPage &&
    now - _lastLoadedAt < 20000
  ) {
    renderSummary(_lastSummary);
    renderFilters();
    renderTable(_lastRows);
    renderPagination();
    return;
  }

  _isLoading = true;
  _currentPage = targetPage;
  renderFilters();
  renderTable([], 'Loading verified withdrawal history...');

  try {
    const offset = (targetPage - 1) * PAGE_SIZE;
    const { data, error } = await client.rpc('get_public_withdrawal_history', {
      p_currency: _activeFilter,
      p_limit: PAGE_SIZE,
      p_offset: offset
    });

    if (error || !data || !data.success) {
      const msg = error?.message || data?.error || 'Could not load withdrawal history.';
      console.warn('[PayoutHistory] RPC notice:', msg);
      renderTable([], msg);
      return;
    }

    _lastSummary = data.summary || null;
    _totalFiltered = Number(data.total_filtered || 0);
    _lastRows = Array.isArray(data.rows) ? data.rows : [];
    _lastFilterLoaded = _activeFilter;
    _lastPageLoaded = targetPage;
    _lastLoadedAt = Date.now();

    updateHomepagePayoutPill(_lastSummary);
    renderSummary(_lastSummary);
    renderFilters();
    renderTable(_lastRows);
    renderPagination();
  } catch (err) {
    console.warn('[PayoutHistory] Exception:', err);
    renderTable([], 'Network error loading withdrawal history.');
  } finally {
    _isLoading = false;
  }
}

export function openPayoutHistoryModal(initialFilter = 'ALL') {
  const valid = ['ALL', 'POL', 'PGT', 'VERIFIED_TX'];
  _activeFilter = valid.includes(String(initialFilter).toUpperCase())
    ? String(initialFilter).toUpperCase()
    : 'ALL';
  openModal('payout-history');
  loadPayoutHistory(1, false);
}

export function setPayoutHistoryFilter(filter) {
  const valid = ['ALL', 'POL', 'PGT', 'VERIFIED_TX'];
  const next = valid.includes(String(filter).toUpperCase()) ? String(filter).toUpperCase() : 'ALL';
  if (_activeFilter === next) return;
  _activeFilter = next;
  loadPayoutHistory(1, true);
}

export function changePayoutHistoryPage(delta) {
  const totalPages = Math.max(1, Math.ceil(_totalFiltered / PAGE_SIZE));
  const next = Math.min(totalPages, Math.max(1, _currentPage + Number(delta || 0)));
  if (next === _currentPage) return;
  loadPayoutHistory(next, true);
  const body = document.querySelector('#modal-payout-history .modal-body');
  if (body) body.scrollTop = 0;
}

export function refreshPayoutHistory() {
  loadPayoutHistory(_currentPage, true);
}

if (typeof window !== 'undefined') {
  window.openPayoutHistoryModal = openPayoutHistoryModal;
  window.setPayoutHistoryFilter = setPayoutHistoryFilter;
  window.changePayoutHistoryPage = changePayoutHistoryPage;
  window.refreshPayoutHistory = refreshPayoutHistory;
  window.closePayoutHistoryModal = () => closeModal('payout-history');
  window.hydrateHomepagePayoutPill = hydrateHomepagePayoutPill;
  // Non-blocking homepage pill counter hydration after initial paint
  if (typeof document !== 'undefined') {
    const scheduleHydrate = () => setTimeout(hydrateHomepagePayoutPill, 600);
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', scheduleHydrate, { once: true });
    } else {
      scheduleHydrate();
    }
  }
}
