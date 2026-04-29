// src/components/sidebar.js

import { state, isAdmin }  from '../lib/store.js';
import { navegar }         from '../lib/router.js';

export function renderSidebar() {
  const nav = document.getElementById('sidebar-nav');
  if (!nav) return;

  const admin = isAdmin();
  nav.innerHTML = `
    <span class="nav-sec">Principal</span>
    <button class="nav-item" data-pagina="dash">
      <span class="nav-icon">📊</span> Dashboard
    </button>
    <button class="nav-item" data-pagina="estoque">
      <span class="nav-icon">📦</span> Estoque
    </button>

    ${admin ? `
    <span class="nav-sec">Operações</span>
    <button class="nav-item" data-pagina="alertas">
      <span class="nav-icon">🔔</span> Alertas de Venda
      <span class="nav-badge" id="nav-badge"></span>
    </button>
    <button class="nav-item" data-pagina="historico">
      <span class="nav-icon">📋</span> Histórico
    </button>
    ` : `
    <span class="nav-sec">Minhas Vendas</span>
    <button class="nav-item" data-pagina="meus-pedidos">
      <span class="nav-icon">🛒</span> Meus Pedidos
    </button>
    `}

    ${admin ? `
    <span class="nav-sec">Configurações</span>
    <button class="nav-item" id="nav-vendedores">
      <span class="nav-icon">👥</span> Usuários
    </button>
    <button class="nav-item" id="nav-minha-senha">
      <span class="nav-icon">🔑</span> Minha Senha
    </button>
    ` : `
    <button class="nav-item" id="nav-minha-senha">
      <span class="nav-icon">🔑</span> Minha Senha
    </button>
    `}`;

  // Eventos de navegação
  nav.querySelectorAll('[data-pagina]').forEach(btn => {
    btn.addEventListener('click', () => {
      navegar(btn.dataset.pagina);
      closeSidebarMobile();
    });
  });

  // Botões especiais
  document.getElementById('nav-minha-senha')?.addEventListener('click', () => {
    import('../components/modals.js').then(m => m.abrirTrocarMinhaSenha());
  });

  document.getElementById('nav-vendedores')?.addEventListener('click', () => {
    import('../components/modals.js').then(m => m.abrirModalVendedores());
  });
}

export function atualizarBadge() {
  const b = document.getElementById('nav-badge');
  if (!b) return;
  if (state.db.pedidos.length) {
    b.textContent = state.db.pedidos.length;
    b.style.display = 'inline';
  } else {
    b.style.display = 'none';
  }
}

export function atualizarInfoUsuario() {
  const eu = state.eu;
  if (!eu) return;
  const inic = (eu.nome || 'U').split(' ').map(x => x[0]).slice(0, 2).join('').toUpperCase();
  document.getElementById('user-av').textContent = inic;
  document.getElementById('user-nm').textContent = eu.nome;
  document.getElementById('user-rl').textContent = eu.cargo === 'admin' ? '⭐ Administrador' : '👤 Vendedor';
}

// ── Mobile ───────────────────────────────────────────────────────────────────
export function toggleSidebar() {
  const sidebar = document.querySelector('.sidebar');
  const overlay = document.getElementById('sidebar-overlay');
  const isOpen  = sidebar.classList.contains('open');
  if (isOpen) { closeSidebarMobile(); } else {
    sidebar.classList.add('open');
    overlay.classList.add('open');
    document.body.style.overflow = 'hidden';
  }
}

export function closeSidebarMobile() {
  document.querySelector('.sidebar')?.classList.remove('open');
  document.getElementById('sidebar-overlay')?.classList.remove('open');
  document.body.style.overflow = '';
}
