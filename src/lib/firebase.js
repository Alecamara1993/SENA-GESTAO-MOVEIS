// src/lib/firebase.js
// Inicialização do Firebase usando variáveis de ambiente (.env)
// As chaves NUNCA ficam no código-fonte.

import { initializeApp }                                from 'firebase/app';
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword,
         signOut, updatePassword, createUserWithEmailAndPassword,
         browserLocalPersistence, browserSessionPersistence,
         setPersistence }                               from 'firebase/auth';
import { getFirestore, doc, setDoc, onSnapshot,
         collection, getDocs, getDoc }                  from 'firebase/firestore';

// ── Configuração via variáveis de ambiente ──────────────────────────────────
// Edite o arquivo .env na raiz do projeto (nunca este arquivo).
const firebaseConfig = {
  apiKey:            import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain:        import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId:         import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket:     import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId:             import.meta.env.VITE_FIREBASE_APP_ID,
};

const app  = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db   = getFirestore(app);

const REF = (col, id) => doc(db, col, id);

// ── Auth ────────────────────────────────────────────────────────────────────
export async function login(email, senha, lembrar) {
  const persistencia = lembrar ? browserLocalPersistence : browserSessionPersistence;
  await setPersistence(auth, persistencia);
  return signInWithEmailAndPassword(auth, email, senha);
}

export const logout  = () => signOut(auth);
export const onAuth  = (cb) => onAuthStateChanged(auth, cb);

// ── Firestore — leitura/escrita ─────────────────────────────────────────────
export const salvar  = (col, id, data) => setDoc(REF(col, id), data, { merge: false });
export const escutar = (col, id, cb) => onSnapshot(REF(col, id), snap => cb(snap.exists() ? snap.data() : null));
export const buscar  = async (col, id) => { const s = await getDoc(REF(col, id)); return s.exists() ? s.data() : null; };

// ── Perfil do usuário ────────────────────────────────────────────────────────
export const escutarPerfil = (uid, cb) => onSnapshot(REF('usuarios', uid), snap => cb(snap.exists() ? snap.data() : null));

// ── Gerenciar usuários ───────────────────────────────────────────────────────
export async function criarUsuario(email, senha, nome, cargo) {
  // Usa um app Firebase secundário temporário para não deslogar o admin
  const { initializeApp: initApp2, deleteApp } = await import('firebase/app');
  const { getAuth: getAuth2, createUserWithEmailAndPassword: criar2 } = await import('firebase/auth');

  // Verifica se é um e-mail de perfil excluído (recadastro)
  const snap = await getDocs(collection(db, 'usuarios'));
  const excluido = snap.docs.find(d => d.data().email === email && d.data().cargo === 'excluido');

  let uid;
  if (excluido) {
    uid = excluido.id;
  } else {
    const app2  = initApp2(firebaseConfig, `criar-${Date.now()}`);
    const auth2 = getAuth2(app2);
    try {
      const cred = await criar2(auth2, email, senha);
      uid = cred.user.uid;
    } finally {
      await deleteApp(app2);
    }
  }
  await setDoc(doc(db, 'usuarios', uid), { nome, cargo, email });
  return uid;
}

export async function trocarSenha(novaSenha) {
  if (!auth.currentUser) throw new Error('Nenhum usuário logado.');
  await updatePassword(auth.currentUser, novaSenha);
}

export async function listarUsuarios() {
  const snap = await getDocs(collection(db, 'usuarios'));
  return snap.docs.map(d => ({ uid: d.id, ...d.data() }));
}

export async function excluirPerfilUsuario(uid) {
  // Marca como excluído (não deleta — permite reutilizar e-mail)
  await setDoc(doc(db, 'usuarios', uid), { cargo: 'excluido', nome: '', email: '' });
}

export const getCurrentUser = () => auth.currentUser;
