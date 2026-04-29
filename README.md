# MóveisPro — SenaDecorações

Sistema de gestão de estoque com arquitetura modular e segura.

---

## Pré-requisitos

- **Node.js** ≥ 18 — [nodejs.org](https://nodejs.org)
- **Firebase CLI** — `npm install -g firebase-tools`

---

## Configuração inicial (primeira vez)

### 1. Clone/copie os arquivos e instale as dependências

```bash
npm install
```

### 2. Configure as variáveis de ambiente

Copie `.env.example` para `.env` e preencha com os dados do seu projeto Firebase:

```bash
cp .env.example .env
```

Abra `.env` e substitua os valores:

```
VITE_FIREBASE_API_KEY=AIzaSy...
VITE_FIREBASE_AUTH_DOMAIN=sena-gestao-de-estoque.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=sena-gestao-de-estoque
VITE_FIREBASE_STORAGE_BUCKET=sena-gestao-de-estoque.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=989804219329
VITE_FIREBASE_APP_ID=1:989804219329:web:...
```

> ⚠️ Nunca faça commit do arquivo `.env`. Ele já está no `.gitignore`.

### 3. Configure o Firebase CLI

```bash
firebase login
firebase use sena-gestao-de-estoque
```

### 4. Aplique as regras de segurança do Firestore

```bash
firebase deploy --only firestore:rules
```

---

## Desenvolvimento local

```bash
npm run dev
```

Acesse: http://localhost:5173

---

## Build e deploy em produção

```bash
npm run deploy
```

Isso faz:
1. `vite build` — minifica e ofusca todo o código, remove `console.log`, gera hash nos arquivos
2. `firebase deploy` — publica em HTTPS com os headers de segurança configurados

---

## Estrutura do projeto

```
moveispro/
├── index.html                 # Shell HTML mínimo
├── firestore.rules            # Regras de segurança do Firestore
├── firebase.json              # Config de deploy + headers HTTP de segurança
├── .env.example               # Template de variáveis de ambiente
├── .env                       # ← você cria este (não vai pro Git)
├── vite.config.js             # Bundler + minificação
├── package.json
└── src/
    ├── main.js                # Entrada: auth, listeners, tema, bind global
    ├── style.css              # Design system completo
    ├── lib/
    │   ├── firebase.js        # SDK Firebase (usa .env, nunca hardcoded)
    │   ├── store.js           # Estado global (única fonte da verdade)
    │   ├── router.js          # Roteamento + guarda de cargo
    │   ├── toast.js           # Notificações
    │   └── utils.js           # Formatação, sanitização, CSV, validação
    ├── components/
    │   ├── modals.js          # Todos os modais (produto, venda, usuários…)
    │   ├── sidebar.js         # Sidebar + mobile
    │   └── pdf.js             # Geração de PDF do estoque
    └── pages/
        ├── dashboard.js       # Dashboard com filtros
        ├── estoque.js         # Tabela de estoque + busca
        ├── alertas.js         # Pedidos pendentes + aprovar/rejeitar
        ├── historico.js       # Histórico de vendas + exportar CSV
        └── pedidos.js         # Meus Pedidos (vendedor)
```

---

## Segurança implementada

| Camada | O que protege |
|--------|--------------|
| **Firebase Auth** | Autenticação obrigatória para qualquer acesso |
| **Firestore Rules** | Vendedor não pode escrever no estoque nem ver custos/margens; apenas admin pode aprovar vendas e acessar histórico |
| **Router (frontend)** | Verifica cargo antes de carregar cada página |
| **Variáveis de ambiente** | Chaves do Firebase fora do código-fonte |
| **Vite build** | Código minificado, ofuscado, sem sourcemaps em produção |
| **HTTP Headers** | X-Frame-Options, CSP, XSS-Protection, nosniff via firebase.json |
| **escHtml()** | Sanitização de strings do banco antes de inserir no DOM (previne XSS) |
| **Mensagem genérica de login** | Não revela se e-mail existe ou não no sistema |

---

## Regras do Firestore — resumo

```
/empresa/estoque  → leitura: todos logados  |  escrita: só admin
/empresa/pedidos  → leitura: todos logados  |  escrita: vendedor (próprios) + admin
/empresa/vendas   → leitura: só admin       |  escrita: só admin
/usuarios/{uid}   → leitura: próprio + admin|  escrita: admin (criação/exclusão)
```

---

## Dicas de uso

- **Importar estoque**: aba Estoque → botão "Importar CSV". Aceita TAB, `;` ou `,` como separador. Encoding automático (UTF-8 e Windows-1252/Excel).
- **Gerar PDF**: aba Estoque → botão "Gerar PDF". Agrupa por categoria (Mesa, Cadeira, Rack…) em ordem alfabética.
- **Criar usuário**: sidebar → Usuários → Criar Novo.
- **Aprovar venda**: aba Alertas → botão Aprovar.
