// src/lib/store.js
// Estado global da aplicação — única fonte da verdade.
// Nenhum dado sensível é armazenado aqui além do necessário para a UI.

export const state = {
  eu:          null,   // { uid, email, nome, cargo }
  db: {
    estoque:   [],
    pedidos:   [],
    vendas:    [],
  },
  paginaAtual: '',
  vendaTemp:   null,
  unsubs:      [],     // funções para cancelar listeners Firestore
};

// ── Helpers de acesso ────────────────────────────────────────────────────────
export const isAdmin    = () => state.eu?.cargo === 'admin';
export const isVendedor = () => ['admin','vendedor'].includes(state.eu?.cargo);

export function estoqueReservado(prodId) {
  return state.db.pedidos
    .filter(p => p.prodId === prodId)
    .reduce((s, p) => s + p.qtd, 0);
}

export function estoqueDisponivel(prod) {
  return Math.max(0, prod.qtd - estoqueReservado(prod.id));
}

export function ordenarEstoque() {
  state.db.estoque.sort((a, b) =>
    a.nome.localeCompare(b.nome, 'pt-BR', { sensitivity: 'base' }));
}

// ── Reset ao logout ──────────────────────────────────────────────────────────
export function resetState() {
  state.eu          = null;
  state.vendaTemp   = null;
  state.paginaAtual = '';
  state.db          = { estoque: [], pedidos: [], vendas: [] };
}

// ── Estoque padrão (primeiro acesso) ────────────────────────────────────────
export function estoqueDefault() {
  return [
    { id:1, nome:'Cama Box Queen Plush',       desc:'Molas Ensacadas, 158×198cm',        custo:600,  venda:1400, qtd:8  },
    { id:2, nome:'Guarda-Roupa Casal Gold',    desc:'MDF 100%, Cor Imbuia, 6 portas',    custo:850,  venda:1950, qtd:5  },
    { id:3, nome:'Mesa de Jantar 6 Lugares',   desc:'Vidro temperado, base inox',         custo:750,  venda:1800, qtd:1  },
    { id:4, nome:'Rack para TV 65"',           desc:'MDF branco, 3 nichos, porta vidro',  custo:420,  venda:980,  qtd:6  },
    { id:5, nome:'Sofá 3 Lugares Veludo',      desc:'Veludo cinza, pés dourados',         custo:1200, venda:2800, qtd:3  },
  ];
}
