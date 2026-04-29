// src/pages/historico.js

import { state }                         from '../lib/store.js';
import { brl, fmt, escHtml, setEl, exportarCSVVendas } from '../lib/utils.js';
import { toast }                         from '../lib/toast.js';
import { abrirEditarVenda }              from '../components/modals.js';

export function render() {
  const hoje = new Date().toISOString().slice(0, 10);
  document.getElementById('content-area').innerHTML = `
  <div class="filtro-data-bar">
    <div class="filtro-grupo">
      <label>Período:</label>
      <select id="filtro-modo" style="min-width:130px">
        <option value="tudo">Todas as datas</option>
        <option value="dia">Por dia</option>
        <option value="mes">Por mês/ano</option>
        <option value="ano">Por ano</option>
        <option value="periodo">Período</option>
      </select>
    </div>
    <div id="filtro-campos" style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"></div>
    <div class="filtro-grupo">
      <label>Vendedor:</label>
      <select id="hist-vendedor" style="min-width:140px"><option value="">Todos</option></select>
    </div>
    <button class="btn btn-ghost btn-sm" id="btn-filtrar-hist">🔍 Filtrar</button>
    <button class="btn btn-ghost btn-sm" id="btn-exportar-csv">⬇ CSV</button>
  </div>
  <div style="margin-bottom:.6rem"><span id="hist-stats" style="font-size:.81rem;color:var(--text-muted)"></span></div>
  <div class="card" style="padding:0;overflow:hidden"><div id="hist-tabela"></div></div>`;

  document.getElementById('filtro-modo').addEventListener('change', () => { trocarModo(); renderHistorico(); });
  document.getElementById('hist-vendedor').addEventListener('change', renderHistorico);
  document.getElementById('btn-filtrar-hist').addEventListener('click', renderHistorico);
  document.getElementById('btn-exportar-csv').addEventListener('click', exportar);

  renderHistorico();
}

function trocarModo() {
  const modo   = document.getElementById('filtro-modo')?.value || 'tudo';
  const campos = document.getElementById('filtro-campos');
  if (!campos) return;
  const hoje = new Date().toISOString().slice(0, 10);
  const anoAtual = new Date().getFullYear();
  const meses = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho',
                  'Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
  if (modo === 'dia') {
    campos.innerHTML = `<div class="filtro-grupo"><label>Data:</label><input type="date" id="f-dia" value="${hoje}"></div>`;
    campos.querySelector('input').addEventListener('change', renderHistorico);
  } else if (modo === 'mes') {
    const opsMes = meses.map((m,i)=>`<option value="${i+1}" ${new Date().getMonth()===i?'selected':''}>${m}</option>`).join('');
    const opsAno = Array.from({length:6},(_,i)=>anoAtual-i).map(a=>`<option value="${a}" ${a===anoAtual?'selected':''}>${a}</option>`).join('');
    campos.innerHTML = `<div class="filtro-grupo"><label>Mês:</label><select id="f-mes">${opsMes}</select></div>
      <div class="filtro-grupo"><label>Ano:</label><select id="f-ano">${opsAno}</select></div>`;
    campos.querySelectorAll('select').forEach(s => s.addEventListener('change', renderHistorico));
  } else if (modo === 'ano') {
    const opsAno = Array.from({length:6},(_,i)=>anoAtual-i).map(a=>`<option value="${a}" ${a===anoAtual?'selected':''}>${a}</option>`).join('');
    campos.innerHTML = `<div class="filtro-grupo"><label>Ano:</label><select id="f-ano2">${opsAno}</select></div>`;
    campos.querySelector('select').addEventListener('change', renderHistorico);
  } else if (modo === 'periodo') {
    campos.innerHTML = `<div class="filtro-grupo"><label>De:</label><input type="date" id="f-de" value="${hoje.slice(0,8)}01"></div>
      <div class="filtro-grupo"><label>Até:</label><input type="date" id="f-ate" value="${hoje}"></div>`;
    campos.querySelectorAll('input').forEach(i => i.addEventListener('change', renderHistorico));
  } else {
    campos.innerHTML = '';
  }
}

function filtrarVendas() {
  const modo = document.getElementById('filtro-modo')?.value || 'tudo';
  let v = [...state.db.vendas];
  if (modo === 'dia') {
    const dia = document.getElementById('f-dia')?.value;
    if (dia) v = v.filter(x => x.dataAprovado?.slice(0,10) === dia);
  } else if (modo === 'mes') {
    const m = parseInt(document.getElementById('f-mes')?.value);
    const a = parseInt(document.getElementById('f-ano')?.value);
    if (m&&a) v = v.filter(x => { const d=new Date(x.dataAprovado); return d.getMonth()+1===m&&d.getFullYear()===a; });
  } else if (modo === 'ano') {
    const a = parseInt(document.getElementById('f-ano2')?.value);
    if (a) v = v.filter(x => new Date(x.dataAprovado).getFullYear()===a);
  } else if (modo === 'periodo') {
    const de  = document.getElementById('f-de')?.value;
    const ate = document.getElementById('f-ate')?.value;
    if (de)  v = v.filter(x => x.dataAprovado?.slice(0,10) >= de);
    if (ate) v = v.filter(x => x.dataAprovado?.slice(0,10) <= ate);
  }
  const vend = document.getElementById('hist-vendedor')?.value || '';
  if (vend) v = v.filter(x => x.vendedor === vend);
  return v;
}

function popularVendedores() {
  const sel = document.getElementById('hist-vendedor');
  if (!sel) return;
  const atual = sel.value;
  const nomes = [...new Set(state.db.vendas.map(x=>x.vendedor))].filter(Boolean).sort();
  sel.innerHTML = `<option value="">Todos</option>` + nomes.map(n=>`<option value="${n}" ${n===atual?'selected':''}>${escHtml(n)}</option>`).join('');
}

export function renderHistorico() {
  if (!document.getElementById('hist-tabela')) return;
  popularVendedores();
  const v   = filtrarVendas().reverse();
  const fat = v.reduce((s,x)=>s+x.total,0);
  const luc = v.reduce((s,x)=>s+(x.total-x.custoUnit*x.qtd),0);
  setEl('hist-stats', `${v.length} venda${v.length!==1?'s':''} encontrada${v.length!==1?'s':''} &nbsp;·&nbsp; <strong style="color:var(--success)">R$ ${brl(fat)}</strong> &nbsp;·&nbsp; Lucro <strong style="color:var(--gold)">R$ ${brl(luc)}</strong>`);
  setEl('hist-tabela', v.length
    ? `<div style="overflow-x:auto"><table>
      <thead><tr><th>Data</th><th>Vendedor</th><th>Produto</th><th>Qtd</th><th>Total</th><th>Lucro</th><th>Margem</th></tr></thead>
      <tbody>${v.map(x=>{
        const l  = x.total - x.custoUnit*x.qtd;
        const mg = x.total > 0 ? (l/x.total*100).toFixed(0) : '0';
        return `<tr>
          <td style="font-size:.76rem;color:var(--text-muted);white-space:nowrap">${fmt(x.dataAprovado)}</td>
          <td>${escHtml(x.vendedor)}</td><td>${escHtml(x.nome)}</td>
          <td style="text-align:center">${x.qtd}</td>
          <td style="color:var(--success);font-weight:700">R$ ${brl(x.total)}</td>
          <td style="color:var(--success)">R$ ${brl(l)}</td>
          <td><span class="badge ${l<0?'badge-bad':'badge-ok'}">${mg}%</span></td>
        </tr>`;
      }).join('')}</tbody></table></div>`
    : `<div class="empty-state"><div class="empty-icon">📋</div><p>Nenhuma venda encontrada.</p></div>`);
}

function exportar() {
  const v = filtrarVendas();
  if (!exportarCSVVendas(v)) toast('Sem dados para exportar.', 'error');
  else toast('CSV exportado!', 'success');
}
