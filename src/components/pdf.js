// src/components/pdf.js
// Geração de PDF do estoque, agrupado por categoria.

import { state, isAdmin } from '../lib/store.js';
import { toast }          from '../lib/toast.js';
import { brl }            from '../lib/utils.js';

function categorizar(nome) {
  const n = nome.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const mapa = [
    ['Cadeira',          ['cadeira']],
    ['Cama',             ['cama', 'box', 'colchao']],
    ['Estante',          ['estante', 'prateleira']],
    ['Guarda-Roupa',     ['guarda', 'roupeiro']],
    ['Mesa',             ['mesa', 'tampo']],
    ['Rack / Painel',    ['rack', 'painel', 'tv']],
    ['Sofá / Poltrona',  ['sofa', 'poltrona', 'puff']],
  ];
  for (const [cat, palavras] of mapa) {
    if (palavras.some(p => n.includes(p))) return cat;
  }
  return 'Outros';
}

export function gerarPDFEstoque() {
  if (!isAdmin())               return toast('Acesso negado.', 'error');
  if (!state.db.estoque.length) return toast('Estoque vazio.', 'error');

  const grupos = {};
  [...state.db.estoque].forEach(p => {
    const cat = categorizar(p.nome);
    (grupos[cat] = grupos[cat] || []).push(p);
  });

  const cats = Object.keys(grupos).sort((a, b) =>
    a === 'Outros' ? 1 : b === 'Outros' ? -1 : a.localeCompare(b, 'pt-BR'));
  cats.forEach(c => grupos[c].sort((a, b) =>
    a.nome.localeCompare(b.nome, 'pt-BR', { sensitivity: 'base' })));

  const agora     = new Date().toLocaleString('pt-BR');
  const totItens  = state.db.estoque.reduce((s, p) => s + p.qtd, 0);
  const totVenda  = state.db.estoque.reduce((s, p) => s + p.venda * p.qtd, 0);
  const totCusto  = state.db.estoque.reduce((s, p) => s + p.custo * p.qtd, 0);

  let corpo = '';
  cats.forEach(cat => {
    const ps    = grupos[cat];
    const stVnd = ps.reduce((s, p) => s + p.venda * p.qtd, 0);
    const stCst = ps.reduce((s, p) => s + p.custo * p.qtd, 0);
    const stQtd = ps.reduce((s, p) => s + p.qtd, 0);

    corpo += `<div class="g-titulo">${cat}</div>
    <table><thead><tr>
      <th>Produto / Descrição</th>
      <th class="n">Custo</th><th class="n">Venda</th>
      <th class="n">Qtd</th><th class="n">Total Venda</th><th class="n">Margem</th>
    </tr></thead><tbody>
    ${ps.map(p => {
      const disp = Math.max(0, p.qtd - state.db.pedidos.filter(x=>x.prodId===p.id).reduce((s,x)=>s+x.qtd,0));
      const mg   = p.venda > 0 ? ((p.venda - p.custo) / p.venda * 100).toFixed(1) : '-';
      return `<tr ${p.qtd===0?'style="color:#c0392b"':''}>
        <td><strong>${p.nome}</strong>${p.desc?`<br><span style="font-size:9pt;color:#666">${p.desc}</span>`:''}
          ${p.qtd===0?'<span class="z">ZERADO</span>':''}</td>
        <td class="n">R$&nbsp;${brl(p.custo)}</td>
        <td class="n"><strong>R$&nbsp;${brl(p.venda)}</strong></td>
        <td class="n">${p.qtd} un${disp<p.qtd?`<br><span style="font-size:8pt;color:#888">${disp} disp.</span>`:''}</td>
        <td class="n">R$&nbsp;${brl(p.venda*p.qtd)}</td>
        <td class="n">${mg}%</td>
      </tr>`;
    }).join('')}
    <tr class="sub">
      <td><em>Subtotal ${cat}</em></td>
      <td class="n">R$&nbsp;${brl(stCst)}</td><td></td>
      <td class="n">${stQtd} un</td>
      <td class="n">R$&nbsp;${brl(stVnd)}</td><td></td>
    </tr></tbody></table>`;
  });

  const html = `<!DOCTYPE html><html lang="pt-BR"><head>
<meta charset="UTF-8">
<title>Relatório de Estoque — SenaDecorações</title>
<style>
@page{size:A4;margin:18mm 15mm}
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:'Segoe UI',Arial,sans-serif;font-size:10pt;color:#1a1a1a}
.cab{border-bottom:3px solid #2c3e50;padding-bottom:10px;margin-bottom:14px;display:flex;justify-content:space-between;align-items:flex-end}
.logo{font-size:20pt;font-weight:800;color:#2c3e50}
.logo span{color:#8B9DC3}
.cab-info{text-align:right;font-size:8.5pt;color:#555;line-height:1.6}
.resumo{background:#f4f6fa;border:1px solid #dde2ec;border-radius:6px;padding:10px 16px;margin-bottom:16px;display:flex;gap:32px;flex-wrap:wrap}
.resumo label{font-size:7.5pt;text-transform:uppercase;color:#666;display:block;margin-bottom:2px}
.resumo strong{font-size:13pt;color:#2c3e50}
.g-titulo{background:#2c3e50;color:#fff;font-size:10pt;font-weight:700;padding:5px 10px;margin-top:14px;border-radius:4px 4px 0 0}
table{width:100%;border-collapse:collapse;margin-bottom:4px}
thead{background:#eceff5}
th{padding:5px 8px;font-size:8pt;text-transform:uppercase;color:#444;border-bottom:1.5px solid #c8cedc;font-weight:700}
td{padding:5px 8px;font-size:9.5pt;border-bottom:1px solid #e8eaf0;vertical-align:middle}
tr:nth-child(even) td{background:#f9fafc}
.n{text-align:right;white-space:nowrap}
tr.sub td{background:#e8ebf5;font-weight:700;border-top:1.5px solid #c8cedc}
.z{background:#fee;color:#c0392b;font-size:7.5pt;font-weight:700;padding:1px 5px;border-radius:3px;border:1px solid #f5b7b1}
.total{margin-top:12px;background:#2c3e50;color:#fff;border-radius:4px;padding:8px 14px;display:flex;gap:32px}
.total label{font-size:7.5pt;text-transform:uppercase;opacity:.8;display:block;margin-bottom:2px}
.total strong{font-size:12pt;color:#8be8a0}
.rodape{margin-top:18px;border-top:1px solid #dde2ec;padding-top:8px;font-size:8pt;color:#888;display:flex;justify-content:space-between}
</style></head><body>
<div class="cab">
  <div>
    <div class="logo">Sena<span>Decorações</span></div>
    <div style="font-size:8.5pt;color:#666;margin-top:3px">Sistema de Gestão — Relatório de Estoque</div>
  </div>
  <div class="cab-info">Emitido em: ${agora}<br>Operador: ${state.eu.nome}<br>Total: ${state.db.estoque.length} produtos</div>
</div>
<div class="resumo">
  <div><label>Total (un)</label><strong>${totItens}</strong></div>
  <div><label>Valor em Custo</label><strong style="color:#c0392b">R$&nbsp;${brl(totCusto)}</strong></div>
  <div><label>Valor em Venda</label><strong style="color:#27ae60">R$&nbsp;${brl(totVenda)}</strong></div>
  <div><label>Lucro Potencial</label><strong style="color:#2980b9">R$&nbsp;${brl(totVenda-totCusto)}</strong></div>
  <div><label>Categorias</label><strong>${cats.length}</strong></div>
</div>
${corpo}
<div class="total">
  <div><label>Total — Qtd</label><strong>${totItens} unidades</strong></div>
  <div><label>Total Custo</label><strong style="color:#f1948a">R$&nbsp;${brl(totCusto)}</strong></div>
  <div><label>Total Venda</label><strong>R$&nbsp;${brl(totVenda)}</strong></div>
  <div><label>Lucro Potencial</label><strong>R$&nbsp;${brl(totVenda-totCusto)}</strong></div>
</div>
<div class="rodape"><span>SenaDecorações — Gestão de Estoque</span><span>${agora}</span></div>
</body></html>`;

  const janela = window.open('', '_blank');
  janela.document.write(html);
  janela.document.close();
  janela.onload = () => janela.print();
  toast('PDF gerado! Salve ou imprima na janela que abriu.', 'success');
}
