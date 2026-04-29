// src/components/modals.js
// Todos os modais do sistema: produto, venda, repor, senha, usuários, importar CSV.

import { state, isAdmin, ordenarEstoque } from '../lib/store.js';
import * as fb   from '../lib/firebase.js';
import { toast } from '../lib/toast.js';
import { brl, brl as _brl, escHtml, getVal, setVal, validarSenha,
         lerCSVComEncoding, parsearCSV } from '../lib/utils.js';

// ── Helpers de modal ─────────────────────────────────────────────────────────
export const am = (id) => document.getElementById(id)?.classList.add('open');
export const fm = (id) => document.getElementById(id)?.classList.remove('open');

// ── Injetar HTML dos modais no DOM ───────────────────────────────────────────
export function injetarModais() {
  const container = document.getElementById('modais-container');
  if (!container) return;

  container.innerHTML = `
  <!-- PRODUTO -->
  <div id="modal-produto" class="modal-overlay">
    <div class="modal-box">
      <div class="modal-header">
        <h3 id="mp-titulo">Cadastrar Móvel</h3>
        <button class="close-btn" data-fechar="modal-produto">✕</button>
      </div>
      <input type="hidden" id="p-id">
      <label for="p-nome">Nome do Móvel *</label>
      <input type="text" id="p-nome" placeholder="Ex: Guarda-Roupa Casal Gold" maxlength="120">
      <label for="p-desc">Descrição / Material</label>
      <textarea id="p-desc" placeholder="Ex: MDF 100%, Cor Imbuia, 6 portas" maxlength="300"></textarea>
      <div class="row">
        <div><label for="p-custo">Custo (R$) *</label>
             <input type="number" id="p-custo" placeholder="0,00" min="0" step="0.01" data-calc-margem></div>
        <div><label for="p-venda">Preço Venda (R$) *</label>
             <input type="number" id="p-venda" placeholder="0,00" min="0" step="0.01" data-calc-margem></div>
      </div>
      <div id="margem-preview" class="margem-box" style="display:none"></div>
      <label for="p-qtd">Qtd em Estoque *</label>
      <input type="number" id="p-qtd" placeholder="0" min="0">
      <div class="row" style="margin-top:4px">
        <button class="btn btn-primary" style="justify-content:center;flex:1" id="btn-salvar-produto">✔ Salvar</button>
        <button class="btn btn-ghost" style="justify-content:center" data-fechar="modal-produto">Cancelar</button>
      </div>
    </div>
  </div>

  <!-- VENDA -->
  <div id="modal-venda" class="modal-overlay">
    <div class="modal-box" style="max-width:420px">
      <div class="modal-header">
        <h3>Confirmar Pedido</h3>
        <button class="close-btn" data-fechar="modal-venda">✕</button>
      </div>
      <div id="mv-info"></div>
      <div class="row" style="margin-top:1rem">
        <button class="btn btn-success" style="justify-content:center;flex:1" id="btn-confirmar-venda">Enviar para Aprovação →</button>
        <button class="btn btn-ghost" style="justify-content:center" data-fechar="modal-venda">Cancelar</button>
      </div>
    </div>
  </div>

  <!-- REPOR -->
  <div id="modal-repor" class="modal-overlay">
    <div class="modal-box" style="max-width:380px">
      <div class="modal-header">
        <h3>📦 Repor Estoque</h3>
        <button class="close-btn" data-fechar="modal-repor">✕</button>
      </div>
      <input type="hidden" id="repor-id">
      <p id="repor-nome" style="font-weight:700;margin-bottom:1rem;font-size:.92rem"></p>
      <label for="repor-qtd">Quantidade a adicionar</label>
      <input type="number" id="repor-qtd" placeholder="0" min="1">
      <div class="row" style="margin-top:4px">
        <button class="btn btn-primary" style="justify-content:center;flex:1" id="btn-confirmar-repor">+ Adicionar</button>
        <button class="btn btn-ghost" style="justify-content:center" data-fechar="modal-repor">Cancelar</button>
      </div>
    </div>
  </div>

  <!-- SENHA -->
  <div id="modal-senha" class="modal-overlay">
    <div class="modal-box" style="max-width:420px">
      <div class="modal-header">
        <h3>🔑 Trocar Senha</h3>
        <button class="close-btn" data-fechar="modal-senha">✕</button>
      </div>
      <p class="senha-info" id="senha-info-txt"></p>
      <input type="hidden" id="senha-uid">
      <label for="nova-senha">Nova Senha *</label>
      <input type="password" id="nova-senha" placeholder="Mín. 6 caracteres" autocomplete="new-password">
      <label for="conf-senha">Confirmar Nova Senha *</label>
      <input type="password" id="conf-senha" placeholder="Repita a senha" autocomplete="new-password">
      <p id="senha-erro" class="erro-msg"></p>
      <div class="row" style="margin-top:4px">
        <button class="btn btn-primary" style="justify-content:center;flex:1" id="btn-salvar-senha">✔ Salvar Senha</button>
        <button class="btn btn-ghost" style="justify-content:center" data-fechar="modal-senha">Cancelar</button>
      </div>
    </div>
  </div>

  <!-- EDITAR VENDA -->
  <div id="modal-editar-venda" class="modal-overlay">
    <div class="modal-box" style="max-width:420px">
      <div class="modal-header">
        <h3>✏️ Editar Valor da Venda</h3>
        <button class="close-btn" data-fechar="modal-editar-venda">✕</button>
      </div>
      <input type="hidden" id="ev-id">
      <p id="ev-info" style="font-weight:700;margin-bottom:6px;font-size:.9rem"></p>
      <p id="ev-preco-orig" style="font-size:.78rem;color:var(--text-muted);margin-bottom:1rem"></p>
      <label for="ev-total">Novo Total da Venda (R$) *</label>
      <input type="number" id="ev-total" placeholder="0,00" min="0.01" step="0.01">
      <p id="ev-erro" class="erro-msg"></p>
      <div class="alerta-bar" style="margin-bottom:1rem">⚠️ Use apenas para corrigir vendas realizadas com desconto não autorizado.</div>
      <div class="row" style="margin-top:4px">
        <button class="btn btn-primary" style="justify-content:center;flex:1" id="btn-salvar-edicao-venda">✔ Salvar</button>
        <button class="btn btn-ghost" style="justify-content:center" data-fechar="modal-editar-venda">Cancelar</button>
      </div>
    </div>
  </div>

  <!-- USUÁRIOS -->
  <div id="modal-vendedores" class="modal-overlay">
    <div class="modal-box" style="width:520px">
      <div class="modal-header">
        <h3>👥 Gerenciar Usuários</h3>
        <button class="close-btn" data-fechar="modal-vendedores">✕</button>
      </div>
      <div class="tab-nav">
        <button class="tab-btn active" id="tab-lista-btn">Usuários Cadastrados</button>
        <button class="tab-btn" id="tab-novo-btn">+ Criar Novo</button>
      </div>
      <div id="tab-lista">
        <div id="lista-vendedores"><div class="empty-state"><div class="spinner" style="margin:0 auto"></div></div></div>
      </div>
      <div id="tab-novo" style="display:none">
        <label for="nv-nome">Nome Completo *</label>
        <input type="text" id="nv-nome" placeholder="Ex: João da Silva" maxlength="80">
        <label for="nv-email">E-mail *</label>
        <input type="email" id="nv-email" placeholder="vendedor@email.com">
        <label for="nv-senha">Senha Inicial *</label>
        <input type="password" id="nv-senha" placeholder="Mín. 6 caracteres" autocomplete="new-password">
        <label for="nv-cargo">Tipo de Acesso *</label>
        <select id="nv-cargo" style="margin-bottom:1.1rem">
          <option value="vendedor">👤 Vendedor</option>
          <option value="admin">⭐ Administrador</option>
        </select>
        <p id="nv-erro" class="erro-msg"></p>
        <div class="row" style="margin-top:4px">
          <button class="btn btn-primary" style="justify-content:center;flex:1" id="btn-criar-usuario">✔ Criar Usuário</button>
          <button class="btn btn-ghost" style="justify-content:center" id="btn-cancelar-novo">Cancelar</button>
        </div>
      </div>
    </div>
  </div>

  <!-- IMPORTAR CSV -->
  <div id="modal-importacao" class="modal-overlay">
    <div class="modal-box" style="width:560px">
      <div class="modal-header">
        <h3>📥 Importar Estoque via CSV</h3>
        <button class="close-btn" data-fechar="modal-importacao">✕</button>
      </div>
      <div class="alerta-bar" style="margin-bottom:1rem;font-size:.8rem">
        📋 Colunas: <strong>Nome do Móvel; Descrição; Custo (R$); Preço Venda (R$); Qtd em Estoque</strong><br>
        Separadores aceitos: <strong>TAB</strong>, ponto e vírgula (;) ou vírgula (,).
      </div>
      <label for="imp-modo">Modo de importação</label>
      <select id="imp-modo" style="margin-bottom:1.1rem">
        <option value="substituir">Substituir produto existente (mesmo nome) / Adicionar novos</option>
        <option value="acumular">Acumular quantidade no produto existente / Adicionar novos</option>
      </select>
      <label for="imp-arquivo">Arquivo CSV *</label>
      <input type="file" id="imp-arquivo" accept=".csv,.txt" style="margin-bottom:1.1rem;padding:8px;cursor:pointer">
      <div id="imp-preview"></div>
      <div id="imp-resultado" style="display:none"></div>
      <div class="row" style="margin-top:1rem">
        <button class="btn btn-primary" id="imp-btn-confirm" style="justify-content:center;flex:1;display:none">✔ Confirmar Importação</button>
        <button class="btn btn-ghost" style="justify-content:center" data-fechar="modal-importacao">Fechar</button>
      </div>
    </div>
  </div>`;

  _bindModais();
}

// ── Bind de eventos (delegação) ──────────────────────────────────────────────
function _bindModais() {
  // Fechar por [data-fechar]
  document.addEventListener('click', e => {
    const id = e.target.closest('[data-fechar]')?.dataset.fechar;
    if (id) fm(id);
    // Fechar ao clicar fora
    if (e.target.classList.contains('modal-overlay')) fm(e.target.id);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape')
      document.querySelectorAll('.modal-overlay.open').forEach(m => fm(m.id));
  });

  // Produto
  document.getElementById('btn-salvar-produto')?.addEventListener('click', salvarProduto);
  document.querySelectorAll('[data-calc-margem]').forEach(el =>
    el.addEventListener('input', calcMargem));

  // Venda
  document.getElementById('btn-confirmar-venda')?.addEventListener('click', confirmarVenda);

  // Repor
  document.getElementById('btn-confirmar-repor')?.addEventListener('click', confirmarRepor);

  // Senha
  document.getElementById('btn-salvar-senha')?.addEventListener('click', salvarNovaSenha);

  // Editar venda
  document.getElementById('btn-salvar-edicao-venda')?.addEventListener('click', salvarEdicaoVenda);

  // Usuários
  document.getElementById('tab-lista-btn')?.addEventListener('click', () => tabUsuario('lista'));
  document.getElementById('tab-novo-btn')?.addEventListener('click',  () => tabUsuario('novo'));
  document.getElementById('btn-criar-usuario')?.addEventListener('click', criarUsuario);
  document.getElementById('btn-cancelar-novo')?.addEventListener('click', () => tabUsuario('lista'));

  // CSV
  document.getElementById('imp-arquivo')?.addEventListener('change', lerCSVImportacao);
  document.getElementById('imp-btn-confirm')?.addEventListener('click', confirmarImportacao);
}

// ── PRODUTO ──────────────────────────────────────────────────────────────────
export function abrirModalProduto(id = null) {
  if (!isAdmin()) return toast('Acesso negado.', 'error');
  ['p-nome','p-desc','p-custo','p-venda','p-qtd'].forEach(x => setVal(x, ''));
  setVal('p-id', id || '');
  document.getElementById('margem-preview').style.display = 'none';
  document.getElementById('mp-titulo').textContent = id ? '✏️ Editar Produto' : '📦 Cadastrar Novo Móvel';
  if (id) {
    const p = state.db.estoque.find(x => x.id === id);
    if (p) {
      setVal('p-nome', p.nome);  setVal('p-desc', p.desc || '');
      setVal('p-custo', p.custo); setVal('p-venda', p.venda); setVal('p-qtd', p.qtd);
      calcMargem();
    }
  }
  am('modal-produto');
}

function calcMargem() {
  const c = parseFloat(getVal('p-custo'));
  const v = parseFloat(getVal('p-venda'));
  const box = document.getElementById('margem-preview');
  if (c > 0 && v > 0) {
    const l = v - c, pct = ((l / v) * 100).toFixed(1);
    box.style.display = 'block';
    box.className = 'margem-box' + (l < 0 ? ' neg' : '');
    box.innerHTML = `Lucro unitário: <strong>R$ ${brl(l)}</strong> &nbsp;|&nbsp; Margem: <strong>${pct}%</strong>`;
  } else box.style.display = 'none';
}

async function salvarProduto() {
  if (!isAdmin()) return toast('Acesso negado.', 'error');
  const id    = getVal('p-id');
  const nome  = getVal('p-nome').trim().slice(0, 120);
  const desc  = getVal('p-desc').trim().slice(0, 300);
  const custo = parseFloat(getVal('p-custo'));
  const venda = parseFloat(getVal('p-venda'));
  const qtd   = parseInt(getVal('p-qtd')) || 0;

  if (!nome)                 return toast('Informe o nome do móvel.', 'error');
  if (isNaN(custo)||custo<0) return toast('Informe um custo válido.', 'error');
  if (isNaN(venda)||venda<0) return toast('Informe um preço válido.', 'error');
  if (venda < custo && !confirm('Preço menor que custo. Salvar assim mesmo?')) return;

  const btn = document.getElementById('btn-salvar-produto');
  btn.disabled = true;
  try {
    if (id) {
      const p = state.db.estoque.find(x => x.id === parseInt(id));
      if (p) Object.assign(p, { nome, desc, custo, venda, qtd });
      toast('Produto atualizado!', 'success');
    } else {
      state.db.estoque.push({ id: Date.now(), nome, desc, custo, venda, qtd });
      toast('Produto cadastrado!', 'success');
    }
    ordenarEstoque();
    await fb.salvar('empresa', 'estoque', { items: state.db.estoque });
    fm('modal-produto');
  } catch (e) {
    toast('Erro ao salvar: ' + e.message, 'error');
  } finally {
    btn.disabled = false;
  }
}

// ── VENDA ────────────────────────────────────────────────────────────────────
export function abrirModalVenda(prodId, qtd) {
  const p = state.db.estoque.find(x => x.id === prodId);
  if (!p) return;
  const reservado  = state.db.pedidos.filter(x => x.prodId === prodId).reduce((s,x)=>s+x.qtd,0);
  const disponivel = Math.max(0, p.qtd - reservado);

  state.vendaTemp = { prodId, qtd };
  document.getElementById('mv-info').innerHTML = `
    <div class="info-box">
      <p style="font-weight:700;font-size:.98rem;margin-bottom:8px">${escHtml(p.nome)}</p>
      <p style="color:var(--text-muted);font-size:.82rem;margin-bottom:14px">${escHtml(p.desc||'')}</p>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
        <div><p style="font-size:.69rem;color:var(--text-muted);text-transform:uppercase;margin-bottom:4px">Quantidade</p>
             <p style="font-weight:700;font-size:1.12rem">${qtd} un</p></div>
        <div><p style="font-size:.69rem;color:var(--text-muted);text-transform:uppercase;margin-bottom:4px">Total</p>
             <p style="font-weight:700;font-size:1.12rem;color:var(--success)">R$ ${brl(p.venda*qtd)}</p></div>
      </div>
      ${reservado>0?`<p style="font-size:.76rem;color:#818CF8;margin-top:10px">🔒 ${reservado} un reservadas</p>`:''}
    </div>
    <p style="font-size:.79rem;color:var(--text-muted);text-align:center">Pedido enviado ao administrador para aprovação.</p>`;
  am('modal-venda');
}

async function confirmarVenda() {
  if (!state.vendaTemp) return;
  const { prodId, qtd } = state.vendaTemp;
  const p = state.db.estoque.find(x => x.id === prodId);
  const reservado  = state.db.pedidos.filter(x => x.prodId === prodId).reduce((s,x)=>s+x.qtd,0);
  const disponivel = Math.max(0, p.qtd - reservado);

  if (qtd > disponivel) {
    toast(`Estoque insuficiente. Disponível: ${disponivel} un.`, 'error');
    fm('modal-venda'); state.vendaTemp = null; return;
  }
  const btn = document.getElementById('btn-confirmar-venda');
  btn.disabled = true;
  try {
    state.db.pedidos.push({
      idPedido: Date.now(), uid: state.eu.uid, prodId: p.id,
      nome: p.nome, qtd, precoUnit: p.venda, custoUnit: p.custo,
      total: p.venda * qtd, vendedor: state.eu.nome,
      dataCriado: new Date().toISOString(),
    });
    await fb.salvar('empresa', 'pedidos', { items: state.db.pedidos });
    fm('modal-venda');
    state.vendaTemp = null;
    toast('Pedido enviado! Estoque reservado.', 'success');
    // Atualiza badge
    import('./sidebar.js').then(m => m.atualizarBadge());
  } catch (e) {
    toast('Erro ao enviar pedido: ' + e.message, 'error');
  } finally {
    btn.disabled = false;
  }
}

// ── REPOR ────────────────────────────────────────────────────────────────────
export function abrirRepor(id) {
  if (!isAdmin()) return toast('Acesso negado.', 'error');
  const p = state.db.estoque.find(x => x.id === id);
  if (!p) return;
  setVal('repor-id', id);
  document.getElementById('repor-nome').textContent = `${p.nome} — Estoque atual: ${p.qtd} un`;
  setVal('repor-qtd', '');
  am('modal-repor');
}

async function confirmarRepor() {
  if (!isAdmin()) return toast('Acesso negado.', 'error');
  const id  = parseInt(getVal('repor-id'));
  const qtd = parseInt(getVal('repor-qtd'));
  if (!qtd || qtd <= 0) return toast('Informe uma quantidade válida.', 'error');
  const p = state.db.estoque.find(x => x.id === id);
  if (!p) return;
  const btn = document.getElementById('btn-confirmar-repor');
  btn.disabled = true;
  try {
    p.qtd += qtd;
    ordenarEstoque();
    await fb.salvar('empresa', 'estoque', { items: state.db.estoque });
    fm('modal-repor');
    toast(`+${qtd} unidades adicionadas!`, 'success');
  } catch (e) {
    toast('Erro ao repor: ' + e.message, 'error');
  } finally {
    btn.disabled = false;
  }
}

// ── SENHA ────────────────────────────────────────────────────────────────────
export function abrirTrocarMinhaSenha() {
  setVal('senha-uid', state.eu.uid);
  document.getElementById('senha-info-txt').textContent = 'Informe sua nova senha de acesso.';
  setVal('nova-senha', ''); setVal('conf-senha', '');
  _erroEl('senha-erro', '');
  am('modal-senha');
}

export function abrirTrocarSenhaUsuario(uid, nome) {
  if (!isAdmin()) return toast('Acesso negado.', 'error');
  setVal('senha-uid', uid);
  document.getElementById('senha-info-txt').textContent = `Definir nova senha para: ${escHtml(nome)}`;
  setVal('nova-senha', ''); setVal('conf-senha', '');
  _erroEl('senha-erro', '');
  am('modal-senha');
}

async function salvarNovaSenha() {
  const uid  = getVal('senha-uid');
  const nova = getVal('nova-senha');
  const conf = getVal('conf-senha');
  if (!validarSenha(nova)) return _erroEl('senha-erro', 'A senha deve ter ao menos 6 caracteres.');
  if (nova !== conf)        return _erroEl('senha-erro', 'As senhas não coincidem.');
  _erroEl('senha-erro', '');
  const btn = document.getElementById('btn-salvar-senha');
  btn.disabled = true; btn.textContent = 'Salvando…';
  try {
    if (uid === state.eu.uid) {
      await fb.trocarSenha(nova);
      toast('Senha alterada!', 'success');
    } else {
      await fb.salvar('usuarios', uid, { senhaPendente: nova, senhaPendenteEm: new Date().toISOString() });
      toast('Senha registrada. O usuário precisará relogar.', 'info');
    }
    fm('modal-senha');
  } catch (e) {
    const msgs = {
      'auth/requires-recent-login': 'Faça logout e login novamente antes de trocar a senha.',
      'auth/weak-password':         'Senha muito fraca (mín. 6 caracteres).',
    };
    _erroEl('senha-erro', msgs[e.code] || 'Erro: ' + e.message);
  } finally {
    btn.disabled = false; btn.textContent = '✔ Salvar Senha';
  }
}

// ── EDITAR VENDA ─────────────────────────────────────────────────────────────
export function abrirEditarVenda(idPedido) {
  if (!isAdmin()) return toast('Acesso negado.', 'error');
  const v = state.db.vendas.find(x => x.idPedido === idPedido);
  if (!v) return toast('Venda não encontrada.', 'error');
  setVal('ev-id', idPedido);
  document.getElementById('ev-info').textContent =
    `${v.qtd}× ${v.nome} — Vendedor: ${v.vendedor}`;
  document.getElementById('ev-preco-orig').textContent =
    `Preço tabela: R$ ${brl(v.precoUnit * v.qtd)} · Custo: R$ ${brl(v.custoUnit * v.qtd)}`;
  setVal('ev-total', v.total.toFixed(2));
  _erroEl('ev-erro', '');
  am('modal-editar-venda');
}

async function salvarEdicaoVenda() {
  if (!isAdmin()) return toast('Acesso negado.', 'error');
  const idPedido  = parseInt(getVal('ev-id'));
  const novoTotal = parseFloat(getVal('ev-total'));
  if (isNaN(novoTotal) || novoTotal <= 0)
    return _erroEl('ev-erro', 'Informe um valor válido maior que zero.');
  const v = state.db.vendas.find(x => x.idPedido === idPedido);
  if (!v) return;
  const precoTabela = v.precoUnit * v.qtd;
  if (novoTotal > precoTabela && !confirm(`Total acima do preço de tabela (R$ ${brl(precoTabela)}). Confirmar?`)) return;
  v.total      = novoTotal;
  v.editadoPor = state.eu.nome;
  v.editadoEm  = new Date().toISOString();
  try {
    await fb.salvar('empresa', 'vendas', { items: state.db.vendas });
    fm('modal-editar-venda');
    toast('Venda atualizada!', 'success');
  } catch (e) { toast('Erro: ' + e.message, 'error'); }
}

// ── USUÁRIOS ─────────────────────────────────────────────────────────────────
export async function abrirModalVendedores() {
  if (!isAdmin()) return toast('Acesso negado.', 'error');
  am('modal-vendedores');
  tabUsuario('lista');
  await _carregarUsuarios();
}

function tabUsuario(tab) {
  document.getElementById('tab-lista').style.display   = tab==='lista' ? '' : 'none';
  document.getElementById('tab-novo').style.display    = tab==='novo'  ? '' : 'none';
  document.getElementById('tab-lista-btn').classList.toggle('active', tab==='lista');
  document.getElementById('tab-novo-btn').classList.toggle('active',  tab==='novo');
  if (tab === 'novo') { setVal('nv-nome',''); setVal('nv-email',''); setVal('nv-senha',''); _erroEl('nv-erro',''); }
}

async function _carregarUsuarios() {
  const el = document.getElementById('lista-vendedores');
  if (!el) return;
  el.innerHTML = `<div style="text-align:center;padding:1.5rem"><div class="spinner" style="margin:0 auto"></div></div>`;
  try {
    const todos = await fb.listarUsuarios();
    const lista = todos.filter(u => u.uid !== state.eu.uid && u.cargo !== 'excluido');
    if (!lista.length) {
      el.innerHTML = `<div class="empty-state" style="padding:2rem"><div class="empty-icon">👥</div><p>Nenhum usuário cadastrado.</p></div>`;
      return;
    }
    el.innerHTML = lista.map(v => {
      const inic = (v.nome||'V').split(' ').map(x=>x[0]).slice(0,2).join('').toUpperCase();
      const role = v.cargo==='admin' ? '⭐ Admin' : '👤 Vendedor';
      return `<div class="vendedor-row">
        <div style="display:flex;align-items:center;gap:10px;flex:1;min-width:0">
          <div class="vendedor-avatar">${escHtml(inic)}</div>
          <div style="min-width:0">
            <div style="font-weight:600;font-size:.88rem">${escHtml(v.nome)}</div>
            <div style="font-size:.73rem;color:var(--text-muted)">${escHtml(v.email||'')} · ${role}</div>
          </div>
        </div>
        <div style="display:flex;gap:4px;flex-shrink:0">
          <button class="btn btn-ghost btn-sm btn-icon" data-uid="${v.uid}" data-nome="${escHtml(v.nome)}" data-acao="trocar-senha" title="Trocar senha">🔑</button>
          ${v.cargo!=='admin'?`<button class="btn btn-danger btn-sm btn-icon" data-uid="${v.uid}" data-nome="${escHtml(v.nome)}" data-acao="excluir" title="Remover acesso">🗑️</button>`:''}
        </div>
      </div>`;
    }).join('');

    // Delegação de eventos
    el.querySelectorAll('[data-acao]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const { acao, uid, nome } = btn.dataset;
        if (acao === 'trocar-senha') abrirTrocarSenhaUsuario(uid, nome);
        if (acao === 'excluir') await _excluirUsuario(uid, nome);
      });
    });
  } catch (e) {
    el.innerHTML = `<div class="alerta-bar">⚠️ Erro: ${e.message}</div>`;
  }
}

async function criarUsuario() {
  if (!isAdmin()) return toast('Acesso negado.', 'error');
  const nome  = getVal('nv-nome').trim().slice(0, 80);
  const email = getVal('nv-email').trim();
  const senha = getVal('nv-senha');
  const cargo = getVal('nv-cargo');
  if (!nome)              return _erroEl('nv-erro', 'Informe o nome.');
  if (!email)             return _erroEl('nv-erro', 'Informe o e-mail.');
  if (!validarSenha(senha)) return _erroEl('nv-erro', 'Senha deve ter ao menos 6 caracteres.');
  _erroEl('nv-erro', '');
  const btn = document.getElementById('btn-criar-usuario');
  btn.disabled = true; btn.textContent = 'Criando…';
  try {
    await fb.criarUsuario(email, senha, nome, cargo);
    toast(`${cargo==='admin'?'Administrador':'Vendedor'} "${nome}" criado!`, 'success');
    tabUsuario('lista');
    await _carregarUsuarios();
  } catch (e) {
    const msgs = {
      'auth/email-already-in-use': 'Este e-mail já está em uso.',
      'auth/invalid-email':        'E-mail inválido.',
      'auth/weak-password':        'Senha muito fraca.',
    };
    _erroEl('nv-erro', msgs[e.code] || 'Erro: ' + e.message);
  } finally {
    btn.disabled = false; btn.textContent = '✔ Criar Usuário';
  }
}

async function _excluirUsuario(uid, nome) {
  if (!confirm(`Remover acesso de "${nome}"?`)) return;
  try {
    await fb.excluirPerfilUsuario(uid);
    toast(`Acesso de "${nome}" removido.`, 'info');
    await _carregarUsuarios();
  } catch (e) { toast('Erro: ' + e.message, 'error'); }
}

// ── IMPORTAR CSV ──────────────────────────────────────────────────────────────
export function abrirModalImportacao() {
  if (!isAdmin()) return toast('Acesso negado.', 'error');
  setVal('imp-arquivo', '');
  document.getElementById('imp-preview').innerHTML = '';
  document.getElementById('imp-resultado').style.display = 'none';
  document.getElementById('imp-btn-confirm').style.display = 'none';
  window._importDados = null;
  am('modal-importacao');
}

async function lerCSVImportacao() {
  const file = document.getElementById('imp-arquivo').files[0];
  if (!file) return;
  try {
    const texto = await lerCSVComEncoding(file);
    const { dados, erros } = parsearCSV(texto);
    window._importDados = dados;

    let html = `<p style="font-size:.82rem;color:var(--text-muted);margin-bottom:.8rem">
      <strong style="color:var(--success)">${dados.length}</strong> produto(s) válido(s).
      ${erros.length ? `<strong style="color:var(--danger)">${erros.length} erro(s).</strong>` : ''}
    </p>`;
    if (erros.length) html += `<div class="alerta-bar" style="margin-bottom:.8rem;font-size:.78rem">${erros.map(escHtml).join('<br>')}</div>`;
    if (dados.length) {
      html += `<div style="overflow-x:auto;max-height:220px;overflow-y:auto"><table>
        <thead><tr><th>Nome</th><th>Custo</th><th>Venda</th><th>Qtd</th></tr></thead>
        <tbody>${dados.map(d=>`<tr>
          <td style="font-size:.8rem">${escHtml(d.nome)}${d.desc?`<div style="font-size:.7rem;color:var(--text-muted)">${escHtml(d.desc)}</div>`:''}</td>
          <td style="font-size:.8rem;color:var(--danger)">R$ ${brl(d.custo)}</td>
          <td style="font-size:.8rem;color:var(--success)">R$ ${brl(d.venda)}</td>
          <td style="font-size:.8rem;text-align:center">${d.qtd}</td>
        </tr>`).join('')}</tbody></table></div>`;
    }
    document.getElementById('imp-preview').innerHTML = html;
    document.getElementById('imp-resultado').style.display = 'none';
    document.getElementById('imp-btn-confirm').style.display = dados.length ? '' : 'none';
  } catch (e) {
    document.getElementById('imp-preview').innerHTML = `<div class="alerta-bar">⚠️ ${escHtml(e.message)}</div>`;
    document.getElementById('imp-btn-confirm').style.display = 'none';
  }
}

async function confirmarImportacao() {
  if (!window._importDados?.length) return;
  const modo  = getVal('imp-modo');
  const dados = window._importDados;
  const btn   = document.getElementById('imp-btn-confirm');
  btn.disabled = true; btn.textContent = 'Importando…';
  try {
    let add = 0, upd = 0;
    for (const d of dados) {
      const existe = state.db.estoque.find(p => p.nome.toLowerCase() === d.nome.toLowerCase());
      if (existe) {
        if (modo === 'substituir') Object.assign(existe, { desc:d.desc, custo:d.custo, venda:d.venda, qtd:d.qtd });
        else                       existe.qtd += d.qtd;
        upd++;
      } else {
        state.db.estoque.push({ id: Date.now() + Math.random(), ...d });
        add++;
      }
    }
    ordenarEstoque();
    await fb.salvar('empresa', 'estoque', { items: state.db.estoque });
    const res = document.getElementById('imp-resultado');
    res.style.display = '';
    res.innerHTML = `<div class="margem-box">✅ Concluído! ${add ? `<strong>${add}</strong> adicionado(s).` : ''} ${upd ? `<strong>${upd}</strong> atualizado(s).` : ''}</div>`;
    document.getElementById('imp-btn-confirm').style.display = 'none';
    window._importDados = null;
    toast('Estoque importado!', 'success');
  } catch (e) {
    toast('Erro na importação: ' + e.message, 'error');
  } finally {
    btn.disabled = false; btn.textContent = '✔ Confirmar Importação';
  }
}

// ── Helper interno ───────────────────────────────────────────────────────────
function _erroEl(id, msg) {
  const el = document.getElementById(id);
  if (!el) return;
  el.textContent = msg;
  el.style.display = msg ? 'block' : 'none';
}
