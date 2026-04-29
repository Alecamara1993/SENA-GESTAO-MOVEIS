// src/lib/toast.js

const ICONS = { success: '✅', error: '❌', info: '💡' };

export function toast(msg, tipo = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const t = document.createElement('div');
  t.className = `toast ${tipo}`;
  t.setAttribute('role', 'alert');
  t.innerHTML = `<span aria-hidden="true">${ICONS[tipo] || '💡'}</span> ${msg}`;
  container.appendChild(t);
  setTimeout(() => {
    t.classList.add('out');
    setTimeout(() => t.remove(), 380);
  }, 3200);
}
