// src/main.js
// Ponto de entrada da aplicação.
// Responsável por: iniciar Firebase Auth, controlar login/logout,
// registrar listeners Firestore e montar a UI inicial.

import './style.css';
import * as fb  from './lib/firebase.js';
import { state, resetState, ordenarEstoque, estoqueDefault } from './lib/store.js';
import { toast } from './lib/toast.js';
import { navegar, atualizarPaginaAtual } from './lib/router.js';
import { renderSidebar, atualizarBadge, atualizarInfoUsuario,
         toggleSidebar, closeSidebarMobile } from './components/sidebar.js';
import { injetarModais } from './components/modals.js';

// ── Tema (aplica antes de qualquer render para evitar flash) ─────────────────
;(function aplicarTema() {
  const t = localStorage.getItem('mp_tema') || 'dark';
  document.documentElement.setAttribute('data-theme', t);
})();

// ── Inicialização ────────────────────────────────────────────────────────────
injetarModais();
bindEventosGlobais();

fb.onAuth(async user => {
  if (user) {
    document.getElementById('loading-msg').textContent = 'Verificando acesso…';
    fb.escutarPerfil(user.uid, async perfil => {
      if (!perfil || !['admin','vendedor'].includes(perfil.cargo)) {
        await fb.logout();
        esconderLoading();
        mostrarLogin();
        mostrarErroLogin(
          perfil?.cargo === 'excluido'
            ? '⚠ Seu acesso foi removido. Contate o administrador.'
            : '⚠ Acesso não autorizado. Contate o administrador.'
        );
        return;
      }
      state.eu = { uid: user.uid, email: user.email, ...perfil };
      esconderLoading();
      mostrarApp();
      iniciarListeners();
    });
  } else {
    esconderLoading();
    mostrarLogin();
  }
});

// ── Helpers de tela ──────────────────────────────────────────────────────────
function esconderLoading() {
  document.getElementById('tela-loading').style.display = 'none';
}

function mostrarLogin() {
  document.getElementById('tela-login').style.display  = 'flex';
  document.getElementById('app').style.display         = 'none';
  restaurarEmailSalvo();
}

function mostrarApp() {
  document.getElementById('tela-login').style.display = 'none';
  document.getElementById('app').style.display        = 'block';
  atualizarInfoUsuario();
  renderSidebar();
  navegar('dash');
  atualizarLabelTema();
}

function mostrarErroLogin(msg) {
  const el = document.getElementById('login-erro');
  el.textContent  = msg;
  el.style.display = 'block';
}

// ── Listeners Firestore ──────────────────────────────────────────────────────
function iniciarListeners() {
  pararListeners();

  state.unsubs.push(fb.escutar('empresa', 'estoque', dados => {
    state.db.estoque = dados?.items || estoqueDefault();
    ordenarEstoque();
    if (!dados) fb.salvar('empresa', 'estoque', { items: state.db.estoque });
    atualizarPaginaAtual();
  }));

  state.unsubs.push(fb.escutar('empresa', 'pedidos', dados => {
    state.db.pedidos = dados?.items || [];
    atualizarBadge();
    // Re-renderiza páginas que dependem de pedidos
    if (state.paginaAtual === 'alertas')      import('./pages/alertas.js').then(m => m.renderAlertas());
    if (state.paginaAtual === 'meus-pedidos') import('./pages/pedidos.js').then(m => m.renderMeusPedidos());
    if (state.paginaAtual === 'estoque')      import('./pages/estoque.js').then(m => m.renderTabela());
  }));

  state.unsubs.push(fb.escutar('empresa', 'vendas', dados => {
    state.db.vendas = dados?.items || [];
    if (state.paginaAtual === 'dash')         import('./pages/dashboard.js').then(m => m.renderDash());
    if (state.paginaAtual === 'historico')    import('./pages/historico.js').then(m => m.renderHistorico());
    if (state.paginaAtual === 'meus-pedidos') import('./pages/pedidos.js').then(m => m.renderMeusPedidos());
  }));
}

function pararListeners() {
  state.unsubs.forEach(u => u());
  state.unsubs = [];
}

// ── Auth ─────────────────────────────────────────────────────────────────────
async function fazerLogin() {
  const email  = document.getElementById('inp-email').value.trim();
  const senha  = document.getElementById('inp-senha').value;
  const lembrar= document.getElementById('lembrar-me').checked;
  const btn    = document.getElementById('btn-login');
  const erro   = document.getElementById('login-erro');

  // Validação básica no cliente
  if (!email || !senha) {
    erro.textContent = '⚠ Preencha e-mail e senha.';
    erro.style.display = 'block';
    return;
  }

  erro.style.display = 'none';
  btn.disabled = true; btn.textContent = 'Entrando…';

  try {
    await fb.login(email, senha, lembrar);
    if (lembrar) localStorage.setItem('mp_email_salvo', email);
    else         localStorage.removeItem('mp_email_salvo');
    // onAuth cuida do restante
  } catch {
    // Mensagem genérica — não revelar se e-mail existe ou não
    mostrarErroLogin('⚠ E-mail ou senha incorretos.');
    btn.disabled = false; btn.textContent = 'Entrar →';
  }
}

async function fazerLogout() {
  pararListeners();
  await fb.logout();
  resetState();
  mostrarLogin();
  document.getElementById('inp-email').value = '';
  document.getElementById('inp-senha').value = '';
  document.getElementById('login-erro').style.display = 'none';
}

function restaurarEmailSalvo() {
  const saved = localStorage.getItem('mp_email_salvo');
  if (saved) {
    const el = document.getElementById('inp-email');
    if (el) { el.value = saved; document.getElementById('lembrar-me').checked = true; }
  }
}

// ── Tema ─────────────────────────────────────────────────────────────────────
function alternarTema() {
  const atual = document.documentElement.getAttribute('data-theme');
  const novo  = atual === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', novo);
  localStorage.setItem('mp_tema', novo);
  atualizarLabelTema();
}

function atualizarLabelTema() {
  const t  = document.documentElement.getAttribute('data-theme');
  const el = document.getElementById('theme-label');
  if (el) el.textContent = t === 'dark' ? '🌙 Modo Escuro' : '☀️ Modo Claro';
}

// ── Bind de eventos globais ───────────────────────────────────────────────────
function bindEventosGlobais() {
  // Login
  document.getElementById('btn-login').addEventListener('click', fazerLogin);
  document.getElementById('inp-email').addEventListener('keydown', e => { if(e.key==='Enter') fazerLogin(); });
  document.getElementById('inp-senha').addEventListener('keydown', e => { if(e.key==='Enter') fazerLogin(); });

  // Logout
  document.getElementById('btn-logout').addEventListener('click', fazerLogout);

  // Tema
  document.getElementById('theme-btn').addEventListener('click', alternarTema);

  // Sidebar mobile
  document.getElementById('hamburger-btn').addEventListener('click', toggleSidebar);
  document.getElementById('sidebar-overlay').addEventListener('click', closeSidebarMobile);

  // Fechar sidebar ao clicar em link no mobile (delegação)
  document.getElementById('sidebar-nav')?.addEventListener('click', closeSidebarMobile);
}
