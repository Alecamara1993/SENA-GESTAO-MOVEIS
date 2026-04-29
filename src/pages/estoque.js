// src/pages/estoque.js

import { state, isAdmin, estoqueReservado, estoqueDisponivel, ordenarEstoque } from '../lib/store.js';
import { brl, escHtml, setEl } from '../lib/utils.js';
import { toast }               from '../lib/toast.js';
import { abrirModalProduto, abrirRepor, abrirModalVenda, abrirModalImportacao } from '../components/modals.js';
import { gerarPDFEstoque }     from '../components/pdf.js';
import * as fb                 from '../lib/firebase.js';

export function render() {
  const area  = document.getElementById('content-area');
  area.innerHTML = `
  <div id="alertas-stk" style="margin-bottom:1rem"></div>
  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:1rem;gap:12px;flex-wrap:wrap">
    <div class="search-wrap" style="flex:1;max-width:300px">
      <span class="search-icon">🔍</span>
      <input type="text" id="busca" placeholder="Buscar produto…" style="margin-bottom:0" autocomplete="off">
    </div>
    <select id="filtro-stk" style="margin-bottom:0;width:auto;padding:9px 12px">
      <option value="">Todos</option>
      <option value="ok">Em estoque</option>
      <option value="baixo">Estoque baixo</option>
      <option value="zero">Esgotado</option>
    </select>
  </div>
  <div class="table-wrap"><table>
    <thead><tr>
      <th>Produto</th><th>Disponível</th>
      <th id="th-custo" style="display:none">Custo</th>
      <th>Preço Venda</th>
      <th id="th-margem" style="display:none">Margem</th>
      <th>Realizar Venda</th>
      <th id="th-acoes" style="display:none">Ações</th>
    </tr></thead>
    <tbody id="lista-corpo"></tbody>
  </table>
  <div id="stk-empty" class="empty-state" style="display:none">
    <div class="empty-icon">📭</div><p>Nenhum produto encontrado.</p>
  </div></div>`;

  // Filtros
  document.getElementById('busca').addEventListener('input', renderTabela);
  document.getElementById('filtro-stk').addEventListener('change', renderTabela);

  // Botões do topbar (injetados pelo router)
  document.getElementById('btn-pdf-estoque')?.addEventListener('click', gerarPDFEstoque);
  document.getElementById('btn-importar-csv')?.addEventListener('click', abrirModalImportacao);
  document.getElementById('btn-novo-produto')?.addEventListener('click', () => abrirModalProduto());

  renderTabela();
}

export function renderTabela() {
  const adm   = isAdmin();
  ['th-custo','th-margem','th-acoes'].forEach(id => {
    const el = document.getElementById(id); if (el) el.style.display = adm ? '' : 'none';
  });

  const corpo = document.getElementById('lista-corpo');
  const empty = document.getElementById('stk-empty');
  const aBox  = document.getElementById('alertas-stk');
  if (!corpo) return;

  // Alertas de estoque baixo
  if (aBox) {
    const criticos = state.db.estoque.filter(p => p.qtd <= 2);
    aBox.innerHTML = criticos.map(p=>`
      <div class="alerta-bar">⚠️ <strong>${escHtml(p.nome)}</strong> — ${p.qtd===0?'Estoque zerado!':'Apenas '+p.qtd+' un.'}
      ${adm?`<button class="btn btn-ghost btn-sm" style="margin-left:auto" data-repor="${p.id}">+ Repor</button>`:''}</div>`).join('');
    aBox.querySelectorAll('[data-repor]').forEach(btn =>
      btn.addEventListener('click', () => abrirRepor(parseInt(btn.dataset.repor))));
  }

  const busca  = (document.getElementById('busca')?.value || '').toLowerCase();
  const filtro = document.getElementById('filtro-stk')?.value || '';
  let lista    = state.db.estoque;
  if (busca)           lista = lista.filter(p => p.nome.toLowerCase().includes(busca) || (p.desc||'').toLowerCase().includes(busca));
  if (filtro==='ok')   lista = lista.filter(p => p.qtd > 3);
  if (filtro==='baixo') lista = lista.filter(p => p.qtd > 0 && p.qtd <= 3);
  if (filtro==='zero') lista = lista.filter(p => p.qtd === 0);

  if (!lista.length) { corpo.innerHTML = ''; empty.style.display = 'block'; return; }
  empty.style.display = 'none';

  corpo.innerHTML = lista.map(p => {
    const reservado  = estoqueReservado(p.id);
    const disponivel = Math.max(0, p.qtd - reservado);
    const bc = disponivel===0?'badge-bad':disponivel<=2?'badge-warn':'badge-ok';
    const bt = disponivel===0?'Esgotado':disponivel+' un';
    const mg = p.venda > 0 ? ((p.venda-p.custo)/p.venda*100).toFixed(0)+'%' : '-';
    return `<tr>
      <td>
        <div style="font-weight:600;font-size:.9rem">${escHtml(p.nome)}</div>
        ${p.desc?`<div style="font-size:.74rem;color:var(--text-muted);margin-top:2px">${escHtml(p.desc)}</div>`:''}
      </td>
      <td>
        <div class="stk-disponivel">
          <span class="badge ${bc}">${bt}</span>
          ${reservado>0?`<span class="qtd-real">Total: ${p.qtd} · <span class="badge-reserva">${reservado} reservado${reservado>1?'s':''}</span></span>`:''}
        </div>
      </td>
      ${adm?`<td style="color:var(--danger);font-weight:600">R$ ${brl(p.custo)}</td>`:''}
      <td style="color:var(--success);font-weight:700">R$ ${brl(p.venda)}</td>
      ${adm?`<td style="color:var(--text-muted)">${mg}</td>`:''}
      <td>
        ${disponivel > 0
          ? `<div style="display:flex;gap:6px;align-items:center">
               <input type="number" id="qtd-${p.id}" placeholder="Qtd" min="1" max="${disponivel}"
                      style="margin:0;width:72px;padding:7px 10px;font-size:.84rem">
               <button class="btn btn-success btn-sm btn-vender" data-pid="${p.id}">Vender</button>
             </div>`
          : `<span style="color:var(--text-muted);font-size:.82rem">${p.qtd>0?'🔒 Reservado':'Sem estoque'}</span>`}
      </td>
      ${adm?`<td><div style="display:flex;gap:4px">
        <button class="btn btn-ghost btn-icon btn-sm btn-editar" data-pid="${p.id}" title="Editar">✏️</button>
        <button class="btn btn-ghost btn-icon btn-sm btn-repor"  data-pid="${p.id}" title="Repor">📦</button>
        <button class="btn btn-danger btn-icon btn-sm btn-excluir" data-pid="${p.id}" title="Excluir">🗑️</button>
      </div></td>`:''}
    </tr>`;
  }).join('');

  // Delegação de eventos
  corpo.querySelectorAll('.btn-vender').forEach(btn => btn.addEventListener('click', () => {
    const pid = parseInt(btn.dataset.pid);
    const qtd = parseInt(document.getElementById(`qtd-${pid}`)?.value);
    const p   = state.db.estoque.find(x => x.id === pid);
    const disp = estoqueDisponivel(p);
    if (!qtd || qtd <= 0) return toast('Informe uma quantidade válida.', 'error');
    if (qtd > disp)       return toast(`Disponível: ${disp} un.`, 'error');
    abrirModalVenda(pid, qtd);
  }));
  corpo.querySelectorAll('.btn-editar').forEach(btn =>
    btn.addEventListener('click', () => abrirModalProduto(parseInt(btn.dataset.pid))));
  corpo.querySelectorAll('.btn-repor').forEach(btn =>
    btn.addEventListener('click', () => abrirRepor(parseInt(btn.dataset.pid))));
  corpo.querySelectorAll('.btn-excluir').forEach(btn =>
    btn.addEventListener('click', () => excluirProduto(parseInt(btn.dataset.pid))));
}

async function excluirProduto(id) {
  if (!isAdmin()) return toast('Acesso negado.', 'error');
  const p = state.db.estoque.find(x => x.id === id);
  if (!p || !confirm(`Excluir "${p.nome}"?`)) return;
  state.db.estoque = state.db.estoque.filter(x => x.id !== id);
  ordenarEstoque();
  await fb.salvar('empresa', 'estoque', { items: state.db.estoque });
  toast('Produto excluído.', 'info');
  renderTabela();
}
