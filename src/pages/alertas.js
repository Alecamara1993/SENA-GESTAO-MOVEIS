// src/pages/alertas.js

import { state, isAdmin }      from '../lib/store.js';
import { brl, fmt, escHtml }   from '../lib/utils.js';
import { toast }               from '../lib/toast.js';
import * as fb                 from '../lib/firebase.js';
import { atualizarBadge }      from '../components/sidebar.js';

export function render() {
  document.getElementById('content-area').innerHTML = `<div id="lista-alertas"></div>`;
  renderAlertas();
}

export function renderAlertas() {
  const el = document.getElementById('lista-alertas');
  if (!el) return;

  el.innerHTML = state.db.pedidos.length
    ? state.db.pedidos.map(p => {
        const lucro = p.total - (p.custoUnit * p.qtd);
        return `<div class="pedido-card" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px">
          <div>
            <p style="font-weight:700;margin-bottom:4px">${p.qtd}× ${escHtml(p.nome)}</p>
            <p style="font-size:.79rem;color:var(--text-muted);margin-bottom:6px">
              Por <strong style="color:var(--text)">${escHtml(p.vendedor)}</strong> em ${fmt(p.dataCriado)}
            </p>
            <div style="display:flex;gap:16px;flex-wrap:wrap">
              <span style="font-size:.82rem">💰 Total: <strong style="color:var(--success)">R$ ${brl(Number(p.total)||0)}</strong></span>
              <span style="font-size:.82rem">📈 Lucro: <strong style="color:var(--gold)">R$ ${brl(lucro)}</strong></span>
            </div>
          </div>
          ${isAdmin() ? `<div style="display:flex;gap:8px">
            <button class="btn btn-success btn-sm btn-aprovar" data-id="${p.idPedido}">✓ Aprovar</button>
            <button class="btn btn-danger btn-sm btn-rejeitar" data-id="${p.idPedido}">✕ Rejeitar</button>
          </div>` : '<span class="badge badge-warn">Aguardando aprovação</span>'}
        </div>`;
      }).join('')
    : `<div class="empty-state"><div class="empty-icon">✅</div><p>Nenhum pedido pendente.</p></div>`;

  el.querySelectorAll('.btn-aprovar').forEach(btn =>
    btn.addEventListener('click', () => aprovarPedido(parseInt(btn.dataset.id))));
  el.querySelectorAll('.btn-rejeitar').forEach(btn =>
    btn.addEventListener('click', () => rejeitarPedido(parseInt(btn.dataset.id))));
}

async function aprovarPedido(idPedido) {
  if (!isAdmin()) return toast('Acesso negado.', 'error');
  const idx = state.db.pedidos.findIndex(x => x.idPedido === idPedido);
  if (idx < 0) return;
  const ped = state.db.pedidos[idx];
  const p   = state.db.estoque.find(x => x.id === ped.prodId);
  if (!p) return toast('Produto não encontrado.', 'error');
  if (p.qtd < ped.qtd) return toast(`Estoque físico insuficiente! Disponível: ${p.qtd}`, 'error');
  p.qtd -= ped.qtd;
  state.db.vendas.push({ ...ped, dataAprovado: new Date().toISOString() });
  state.db.pedidos.splice(idx, 1);
  await Promise.all([
    fb.salvar('empresa', 'estoque', { items: state.db.estoque }),
    fb.salvar('empresa', 'pedidos', { items: state.db.pedidos }),
    fb.salvar('empresa', 'vendas',  { items: state.db.vendas  }),
  ]);
  toast(`Pedido de ${ped.vendedor} aprovado! Estoque baixado.`, 'success');
  atualizarBadge();
  renderAlertas();
}

async function rejeitarPedido(idPedido) {
  if (!isAdmin()) return toast('Acesso negado.', 'error');
  if (!confirm('Rejeitar este pedido?')) return;
  state.db.pedidos = state.db.pedidos.filter(x => x.idPedido !== idPedido);
  await fb.salvar('empresa', 'pedidos', { items: state.db.pedidos });
  toast('Pedido rejeitado.', 'info');
  atualizarBadge();
  renderAlertas();
}
