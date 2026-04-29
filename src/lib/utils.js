// src/lib/utils.js
// Funções utilitárias puras — sem efeitos colaterais, sem dependências de UI.

// ── Formatação ───────────────────────────────────────────────────────────────
export const brl = (n) =>
  (isNaN(n) ? 0 : n).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const fmt = (iso) =>
  iso ? new Date(iso).toLocaleString('pt-BR') : '—';

export const fmtData = (iso) =>
  iso ? new Date(iso).toLocaleDateString('pt-BR') : '—';

// ── Sanitização ──────────────────────────────────────────────────────────────
// Escapa HTML para prevenir XSS ao inserir strings do banco em innerHTML
export function escHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// ── DOM helpers ──────────────────────────────────────────────────────────────
export const qs  = (sel, ctx = document) => ctx.querySelector(sel);
export const qsa = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

export function setEl(id, html) {
  const el = document.getElementById(id);
  if (el) el.innerHTML = html;
}

export function getVal(id) {
  return document.getElementById(id)?.value ?? '';
}

export function setVal(id, v) {
  const el = document.getElementById(id);
  if (el) el.value = v;
}

// ── Validação ────────────────────────────────────────────────────────────────
export function validarEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function validarSenha(senha) {
  return typeof senha === 'string' && senha.length >= 6;
}

// ── CSV — leitura robusta ────────────────────────────────────────────────────
export function lerCSVComEncoding(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Falha ao ler o arquivo.'));
    reader.onload = (e) => {
      const buffer = e.target.result;
      const bytes  = new Uint8Array(buffer);
      let texto;
      try {
        const dec = new TextDecoder('utf-8', { fatal: true });
        texto = dec.decode(bytes);
        if (texto.charCodeAt(0) === 0xFEFF) texto = texto.slice(1); // BOM
      } catch {
        texto = new TextDecoder('windows-1252').decode(bytes);
      }
      resolve(texto);
    };
    reader.readAsArrayBuffer(file);
  });
}

export function parsearCSV(texto) {
  const linhas = texto.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  if (linhas.length < 2) throw new Error('Arquivo sem dados.');

  const sep = linhas[0].includes('\t') ? '\t' : linhas[0].includes(';') ? ';' : ',';
  const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
  const cab  = linhas[0].split(sep).map(norm);

  const idx = {
    nome:  cab.findIndex(c => c.includes('nome') || c.includes('produto') || c.includes('movel')),
    desc:  cab.findIndex(c => c.includes('desc') || c.includes('material')),
    custo: cab.findIndex(c => c.includes('custo')),
    venda: cab.findIndex(c => c.includes('venda') || c.includes('preco')),
    qtd:   cab.findIndex(c => c.includes('qtd')   || c.includes('quant') || c.includes('estoque')),
  };

  if (idx.nome  < 0) throw new Error('Coluna "Nome do Móvel" não encontrada.');
  if (idx.venda < 0) throw new Error('Coluna "Preço Venda" não encontrada.');

  const limpar = v => parseFloat((v || '').replace(/[R$\s]/g, '').replace(',', '.').trim());

  const dados = [], erros = [];
  for (let i = 1; i < linhas.length; i++) {
    const cols = linhas[i].split(sep);
    const nome  = (cols[idx.nome]  || '').replace(/^"|"$/g, '').trim();
    const desc  = idx.desc  >= 0 ? (cols[idx.desc]  || '').replace(/^"|"$/g, '').trim() : '';
    const custo = idx.custo >= 0 ? limpar(cols[idx.custo]) : 0;
    const venda = limpar(cols[idx.venda]);
    const qtd   = idx.qtd   >= 0 ? (parseInt(cols[idx.qtd]) || 0) : 0;

    if (!nome)              { erros.push(`Linha ${i + 1}: nome vazio.`); continue; }
    if (isNaN(venda) || venda <= 0) { erros.push(`Linha ${i + 1}: preço inválido.`); continue; }

    dados.push({ nome, desc, custo: isNaN(custo) ? 0 : custo, venda, qtd });
  }
  return { dados, erros };
}

// ── Exportar CSV de vendas ───────────────────────────────────────────────────
export function exportarCSVVendas(vendas) {
  if (!vendas.length) return false;
  const rows = [['Data', 'Vendedor', 'Produto', 'Qtd', 'Total (R$)', 'Lucro (R$)']];
  vendas.forEach(x => rows.push([
    fmt(x.dataAprovado),
    x.vendedor,
    `"${x.nome}"`,
    x.qtd,
    brl(x.total).replace('.', ','),
    brl(x.total - x.custoUnit * x.qtd).replace('.', ','),
  ]));
  const blob = new Blob(['\uFEFF' + rows.map(r => r.join(';')).join('\n')],
    { type: 'text/csv;charset=utf-8;' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `moveispro_historico_${new Date().toISOString().slice(0,10)}.csv`;
  a.click();
  return true;
}
