// src/lib/router.js
// Roteador com guarda de cargo — nenhuma página carrega antes da verificação.

import { state, isAdmin } from './store.js';
import { toast }          from './toast.js';

const TITULOS = {
  'dash':         { titulo: 'Dashboard',       sub: 'Visão geral do negócio' },
  'estoque':      { titulo: 'Estoque',          sub: 'Produtos cadastrados' },
  'alertas':      { titulo: 'Alertas de Venda', sub: 'Pedidos aguardando aprovação' },
  'historico':    { titulo: 'Histórico',         sub: 'Vendas finalizadas' },
  'meus-pedidos': { titulo: 'Meus Pedidos',      sub: 'Seus pedidos enviados' },
};

// Páginas restritas a admins
const SOMENTE_ADMIN = ['historico'];

export async function navegar(pagina) {
  // Guarda de cargo
  if (SOMENTE_ADMIN.includes(pagina) && !isAdmin()) {
    toast('Acesso restrito ao administrador.', 'error');
    return;
  }

  state.paginaAtual = pagina;

  // Topbar
  const { titulo, sub } = TITULOS[pagina] || { titulo: pagina, sub: '' };
  document.getElementById('tp-titulo').textContent = titulo;
  document.getElementById('tp-sub').textContent    = sub;

  // Botões de ação
  const act = document.getElementById('tp-actions');
  act.innerHTML = '';
  if (pagina === 'estoque' && isAdmin()) {
    act.innerHTML = `
      <button class="btn btn-ghost btn-sm" id="btn-pdf-estoque">📄 <span>Gerar PDF</span></button>
      <button class="btn btn-ghost btn-sm" id="btn-importar-csv">📥 <span>Importar CSV</span></button>
      <button class="btn btn-primary btn-sm" id="btn-novo-produto">+ Novo Móvel</button>`;
  }

  // Sidebar — item ativo
  document.querySelectorAll('.nav-item').forEach(el => {
    el.classList.toggle('active', el.dataset.pagina === pagina);
  });

  // Carrega o módulo da página sob demanda (code splitting automático)
  const modulos = {
    'dash':         () => import('../pages/dashboard.js'),
    'estoque':      () => import('../pages/estoque.js'),
    'alertas':      () => import('../pages/alertas.js'),
    'historico':    () => import('../pages/historico.js'),
    'meus-pedidos': () => import('../pages/pedidos.js'),
  };

  if (modulos[pagina]) {
    const mod = await modulos[pagina]();
    mod.render();
  }
}

export function atualizarPaginaAtual() {
  if (state.paginaAtual) navegar(state.paginaAtual);
}
