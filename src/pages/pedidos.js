// src/pages/pedidos.js

import { state }             from '../lib/store.js';
import { brl, fmt, escHtml } from '../lib/utils.js';

export function render() {
  document.getElementById('content-area').innerHTML = `<div id="lista-mp"></div>`;
  renderMeusPedidos();
}

export function renderMeusPedidos() {
  const el = document.getElementById('lista-mp');
  if (!el) return;

  const pend  = state.db.pedidos.filter(x => x.uid === state.eu.uid);
  const final = [...state.db.vendas].filter(x => x.uid === state.eu.uid).reverse();
  let html = '';

  if (pend.length) {
    const totPend = pend.reduce((s,x)=>s+(Number(x.total)||0),0);
    html += `<h3 style="margin-bottom:1rem;font-size:.91rem;color:var(--warn)">
      ⏳ Aguardando Aprovação (${pend.length}) — <span style="color:var(--warn)">R$ ${brl(totPend)} pendente</span></h3>`;
    html += pend.map(p=>`<div class="pedido-card pendente">
      <div style="font-weight:700;margin-bottom:4px">${p.qtd}× ${escHtml(p.nome)}</div>
      <div style="color:var(--success);margin-bottom:4px">R$ ${brl(Number(p.total)||0)}</div>
      <div style="font-size:.77rem;color:var(--text-muted)">${fmt(p.dataCriado)}</div>
      <span class="badge badge-warn" style="margin-top:8px">Aguardando</span>
    </div>`).join('');
  }

  if (final.length) {
    const tot = final.reduce((s,x)=>s+(Number(x.total)||0),0);
    html += `<div class="divider"></div>
    <h3 style="margin-bottom:.5rem;font-size:.91rem">✅ Aprovadas (${final.length})</h3>
    <div style="background:var(--success-dim);border:1px solid rgba(34,197,94,.22);border-radius:9px;padding:10px 16px;margin-bottom:1rem;display:flex;gap:24px;flex-wrap:wrap">
      <div><div style="font-size:.68rem;color:var(--text-muted);text-transform:uppercase;letter-spacing:.8px;margin-bottom:2px">Total Faturado</div>
           <div style="font-size:1.2rem;font-weight:700;color:var(--success)">R$ ${brl(tot)}</div></div>
      <div><div style="font-size:.68rem;color:var(--text-muted);text-transform:uppercase;letter-spacing:.8px;margin-bottom:2px">Vendas</div>
           <div style="font-size:1.2rem;font-weight:700;color:var(--success)">${final.length}</div></div>
      <div><div style="font-size:.68rem;color:var(--text-muted);text-transform:uppercase;letter-spacing:.8px;margin-bottom:2px">Ticket Médio</div>
           <div style="font-size:1.2rem;font-weight:700;color:var(--success)">R$ ${brl(tot/final.length)}</div></div>
    </div>`;
    html += final.map(v=>`<div class="pedido-card aprovado">
      <div style="font-weight:700;margin-bottom:4px">${v.qtd}× ${escHtml(v.nome)}</div>
      <div style="color:var(--success);margin-bottom:4px">R$ ${brl(Number(v.total)||0)}</div>
      <div style="font-size:.77rem;color:var(--text-muted)">${fmt(v.dataAprovado)}</div>
      <span class="badge badge-ok" style="margin-top:8px">Aprovada</span>
    </div>`).join('');
  }

  if (!pend.length && !final.length)
    html = `<div class="empty-state"><div class="empty-icon">📋</div><p>Nenhum pedido registrado ainda.</p></div>`;

  el.innerHTML = html;
}
