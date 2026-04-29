// src/pages/dashboard.js

import { state, isAdmin }      from '../lib/store.js';
import { brl, fmt, setEl, escHtml } from '../lib/utils.js';
import { abrirEditarVenda }    from '../components/modals.js';
import * as fb                 from '../lib/firebase.js';
import { toast }               from '../lib/toast.js';

export function render() {
  const area = document.getElementById('content-area');
  const anoAtual = new Date().getFullYear();
  const meses = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho',
                  'Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
  const hoje  = new Date().toISOString().slice(0, 10);

  area.innerHTML = `
  <div class="filtro-data-bar" style="margin-bottom:1.2rem">
    <div class="filtro-grupo">
      <label>Período:</label>
      <select id="dash-modo" style="min-width:140px">
        <option value="tudo">Todos os dados</option>
        <option value="hoje">Hoje</option>
        <option value="semana">Últimos 7 dias</option>
        <option value="mes" selected>Este mês</option>
        <option value="mes-sel">Mês específico</option>
        <option value="ano">Por ano</option>
        <option value="periodo">Período livre</option>
      </select>
    </div>
    <div id="dash-campos" style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"></div>
    <div class="filtro-grupo" id="dash-vend-grupo">
      <label>Vendedor:</label>
      <select id="dash-vendedor" style="min-width:140px"><option value="">Todos</option></select>
    </div>
    <button class="btn btn-ghost btn-sm" id="btn-atualizar-dash">🔍 Atualizar</button>
  </div>
  <div class="stat-grid">
    <div class="stat-card" style="--acc:var(--gold)"><div class="stat-ico">💰</div>
      <div class="stat-label">Faturamento</div>
      <div class="stat-value" id="s-fat" style="color:var(--gold)">R$ 0</div>
      <div id="s-fat-label" style="font-size:.65rem;color:var(--text-muted);margin-top:4px"></div></div>
    <div class="stat-card" style="--acc:var(--success)"><div class="stat-ico">📈</div>
      <div class="stat-label">Lucro Estimado</div>
      <div class="stat-value" id="s-luc" style="color:var(--success)">R$ 0</div>
      <div id="s-luc-label" style="font-size:.65rem;color:var(--text-muted);margin-top:4px"></div></div>
    <div class="stat-card" style="--acc:#818CF8"><div class="stat-ico">🛒</div>
      <div class="stat-label">Vendas Finalizadas</div>
      <div class="stat-value" id="s-qtd" style="color:#818CF8">0</div>
      <div id="s-qtd-label" style="font-size:.65rem;color:var(--text-muted);margin-top:4px"></div></div>
    <div class="stat-card" style="--acc:var(--warn)"><div class="stat-ico">📦</div>
      <div class="stat-label">Unid. em Estoque</div>
      <div class="stat-value" id="s-stk" style="color:var(--warn)">0</div></div>
  </div>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:1.2rem;margin-bottom:1.2rem">
    <div class="card" style="margin-bottom:0"><div class="card-title">🏆 Ranking de Vendas</div><div id="ranking"></div></div>
    <div class="card" style="margin-bottom:0"><div class="card-title">⚠ Estoque Crítico</div><div id="stk-baixo"></div></div>
  </div>
  <div class="card">
    <div class="card-title" style="justify-content:space-between">
      <span>📊 Vendas Recentes</span>
      <span id="dash-rec-count" style="font-size:.72rem;color:var(--text-muted);font-weight:500"></span>
    </div>
    <div id="vendas-rec"></div>
  </div>`;

  // Eventos
  document.getElementById('dash-modo').addEventListener('change', () => { trocarModo(); renderDash(); });
  document.getElementById('dash-vendedor').addEventListener('change', renderDash);
  document.getElementById('btn-atualizar-dash').addEventListener('click', renderDash);

  trocarModo();
}

function trocarModo() {
  const modo   = document.getElementById('dash-modo')?.value || 'mes';
  const campos = document.getElementById('dash-campos');
  if (!campos) return;
  const hoje = new Date().toISOString().slice(0, 10);
  const anoAtual = new Date().getFullYear();
  const meses = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho',
                  'Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
  if (modo === 'mes-sel') {
    const opsMes = meses.map((m,i)=>`<option value="${i+1}" ${new Date().getMonth()===i?'selected':''}>${m}</option>`).join('');
    const opsAno = Array.from({length:6},(_,i)=>anoAtual-i).map(a=>`<option value="${a}" ${a===anoAtual?'selected':''}>${a}</option>`).join('');
    campos.innerHTML = `<div class="filtro-grupo"><label>Mês:</label><select id="dash-f-mes">${opsMes}</select></div>
      <div class="filtro-grupo"><label>Ano:</label><select id="dash-f-ano">${opsAno}</select></div>`;
    campos.querySelectorAll('select').forEach(s => s.addEventListener('change', renderDash));
  } else if (modo === 'ano') {
    const opsAno = Array.from({length:6},(_,i)=>anoAtual-i).map(a=>`<option value="${a}" ${a===anoAtual?'selected':''}>${a}</option>`).join('');
    campos.innerHTML = `<div class="filtro-grupo"><label>Ano:</label><select id="dash-f-ano2">${opsAno}</select></div>`;
    campos.querySelector('select')?.addEventListener('change', renderDash);
  } else if (modo === 'periodo') {
    campos.innerHTML = `<div class="filtro-grupo"><label>De:</label><input type="date" id="dash-f-de" value="${hoje.slice(0,8)}01"></div>
      <div class="filtro-grupo"><label>Até:</label><input type="date" id="dash-f-ate" value="${hoje}"></div>`;
    campos.querySelectorAll('input').forEach(i => i.addEventListener('change', renderDash));
  } else {
    campos.innerHTML = '';
  }
}

function filtrarVendas() {
  const modo  = document.getElementById('dash-modo')?.value || 'mes';
  const hoje  = new Date();
  const hStr  = hoje.toISOString().slice(0, 10);
  let v = [...state.db.vendas];

  if (modo === 'hoje') {
    v = v.filter(x => x.dataAprovado?.slice(0,10) === hStr);
  } else if (modo === 'semana') {
    const d7 = new Date(hoje); d7.setDate(d7.getDate()-6);
    const d7s = d7.toISOString().slice(0,10);
    v = v.filter(x => x.dataAprovado?.slice(0,10) >= d7s);
  } else if (modo === 'mes') {
    const m = hoje.getMonth()+1, a = hoje.getFullYear();
    v = v.filter(x => { const d=new Date(x.dataAprovado); return d.getMonth()+1===m&&d.getFullYear()===a; });
  } else if (modo === 'mes-sel') {
    const m = parseInt(document.getElementById('dash-f-mes')?.value);
    const a = parseInt(document.getElementById('dash-f-ano')?.value);
    if (m&&a) v = v.filter(x => { const d=new Date(x.dataAprovado); return d.getMonth()+1===m&&d.getFullYear()===a; });
  } else if (modo === 'ano') {
    const a = parseInt(document.getElementById('dash-f-ano2')?.value);
    if (a) v = v.filter(x => new Date(x.dataAprovado).getFullYear()===a);
  } else if (modo === 'periodo') {
    const de  = document.getElementById('dash-f-de')?.value;
    const ate = document.getElementById('dash-f-ate')?.value;
    if (de)  v = v.filter(x => x.dataAprovado?.slice(0,10) >= de);
    if (ate) v = v.filter(x => x.dataAprovado?.slice(0,10) <= ate);
  }
  const vend = document.getElementById('dash-vendedor')?.value || '';
  if (vend) v = v.filter(x => x.vendedor === vend);
  return v;
}

function popularVendedoresDash() {
  const sel = document.getElementById('dash-vendedor');
  if (!sel) return;
  const atual = sel.value;
  const nomes = [...new Set(state.db.vendas.map(x=>x.vendedor))].filter(Boolean).sort();
  sel.innerHTML = `<option value="">Todos</option>` + nomes.map(n=>`<option value="${n}" ${n===atual?'selected':''}>${escHtml(n)}</option>`).join('');
}

export function renderDash() {
  if (document.getElementById('content-area')?.querySelector('#s-fat') === null) return;
  popularVendedoresDash();
  const v   = filtrarVendas();
  const fat = v.reduce((s,x)=>s+x.total,0);
  const luc = v.reduce((s,x)=>s+(x.total-x.custoUnit*x.qtd),0);
  const stk = state.db.estoque.reduce((s,p)=>s+p.qtd,0);
  const modo = document.getElementById('dash-modo')?.value||'mes';
  const ml = {tudo:'total geral',hoje:'hoje',semana:'últimos 7 dias',mes:'este mês','mes-sel':'no período',ano:'no ano',periodo:'no período'}[modo]||'';
  const vl = document.getElementById('dash-vendedor')?.value ? ` · ${document.getElementById('dash-vendedor').value}` : '';
  const sub = ml + vl;

  setEl('s-fat','R$ '+brl(fat)); setEl('s-luc','R$ '+brl(luc));
  setEl('s-qtd',v.length); setEl('s-stk',stk);
  ['s-fat-label','s-luc-label','s-qtd-label'].forEach(id => setEl(id, sub));

  // Ranking
  const rm = {};
  v.forEach(x=>{ rm[x.vendedor]=(rm[x.vendedor]||0)+x.total; });
  const rs = Object.entries(rm).sort((a,b)=>b[1]-a[1]);
  const md = ['🥇','🥈','🥉'];
  setEl('ranking', rs.length ? rs.map((r,i)=>`
    <div class="rank-row">
      <span style="font-size:1.1rem;width:24px">${md[i]||'#'+(i+1)}</span>
      <span style="flex:1;font-size:.87rem">${escHtml(r[0])}</span>
      <strong style="color:var(--success);font-size:.88rem">R$ ${brl(r[1])}</strong>
    </div>`).join('') : `<div class="empty-state" style="padding:1.5rem"><p>Sem vendas no período</p></div>`);

  // Estoque crítico
  const bx = state.db.estoque.filter(p=>p.qtd<=3);
  setEl('stk-baixo', bx.length ? bx.map(p=>`
    <div style="display:flex;justify-content:space-between;align-items:center;padding:10px 4px;border-bottom:1px solid var(--border)">
      <span style="font-size:.87rem">${escHtml(p.nome)}</span>
      <span class="badge ${p.qtd===0?'badge-bad':'badge-warn'}">${p.qtd===0?'Zerado':p.qtd+' un'}</span>
    </div>`).join('') : `<div class="empty-state" style="padding:1.5rem"><p>Estoque em dia ✓</p></div>`);

  // Vendas recentes
  const rec = [...v].reverse();
  const countEl = document.getElementById('dash-rec-count');
  if (countEl) countEl.textContent = rec.length ? `${rec.length} venda${rec.length!==1?'s':''}` : '';
  const adm = isAdmin();
  setEl('vendas-rec', rec.length ? `<div style="overflow-x:auto"><table>
    <thead><tr><th>Data</th><th>Vendedor</th><th>Produto</th><th>Qtd</th><th>Total</th><th>Lucro</th>${adm?'<th>Ações</th>':''}</tr></thead>
    <tbody>${rec.map(x=>{
      const lucro  = x.total - x.custoUnit*x.qtd;
      const abaixo = x.precoUnit && x.total < x.precoUnit*x.qtd;
      return `<tr>
        <td style="font-size:.76rem;color:var(--text-muted);white-space:nowrap">${fmt(x.dataAprovado)}</td>
        <td>${escHtml(x.vendedor)}</td><td>${escHtml(x.nome)}</td>
        <td style="text-align:center">${x.qtd}</td>
        <td style="color:${abaixo?'var(--warn)':'var(--success)'};font-weight:700">R$ ${brl(x.total)}${abaixo?' <span title="Venda com desconto">⚠️</span>':''}</td>
        <td style="color:${lucro<0?'var(--danger)':'var(--success)'}">R$ ${brl(lucro)}</td>
        ${adm?`<td><div style="display:flex;gap:4px">
          <button class="btn btn-ghost btn-icon btn-sm btn-ed-venda" data-id="${x.idPedido}" title="Editar">✏️</button>
          <button class="btn btn-danger btn-icon btn-sm btn-del-venda" data-id="${x.idPedido}" title="Excluir">🗑️</button>
        </div></td>`:''}
      </tr>`;
    }).join('')}</tbody></table></div>`
    : `<div class="empty-state"><p>Nenhuma venda no período selecionado.</p></div>`);

  if (adm) {
    document.querySelectorAll('.btn-ed-venda').forEach(btn =>
      btn.addEventListener('click', () => abrirEditarVenda(parseInt(btn.dataset.id))));
    document.querySelectorAll('.btn-del-venda').forEach(btn =>
      btn.addEventListener('click', () => excluirVenda(parseInt(btn.dataset.id))));
  }
}

async function excluirVenda(idPedido) {
  const idx = state.db.vendas.findIndex(x => x.idPedido === idPedido);
  if (idx < 0) return;
  const v = state.db.vendas[idx];
  if (!confirm(`Excluir venda de "${v.vendedor}" — ${v.qtd}× ${v.nome}?\n\nOBS: o estoque NÃO será estornado automaticamente.`)) return;
  state.db.vendas.splice(idx, 1);
  await fb.salvar('empresa', 'vendas', { items: state.db.vendas });
  toast('Venda excluída.', 'info');
  renderDash();
}
