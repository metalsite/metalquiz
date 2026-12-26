import { FIREBASE_CONFIG } from "./firebase-config.js";

let auth = null, db = null, currentUser = null;
const $ = (id) => document.getElementById(id);

function setAuthButton(){
  const b = $("saveGlobalButton"), t = $("rankingPromptText");
  if(!b) return;
  if(!FIREBASE_CONFIG){ b.textContent = "RANKING GLOBAL EM CONFIGURAÇÃO"; b.disabled = true; return; }
  b.disabled = false;
  if(currentUser){
    b.textContent = "GRAVAR NO RANKING GLOBAL";
    if(t) t.textContent = `Você já está conectado como ${currentUser.displayName || "jogador"}. Toque para gravar esta pontuação no Top 20.`;
  }else{
    b.textContent = "ENTRAR COM GOOGLE E GRAVAR";
  }
}

async function init(){
  setAuthButton();
  if(!FIREBASE_CONFIG) return;
  const [{ initializeApp }, authMod, fsMod] = await Promise.all([
    import("https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js"),
    import("https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js"),
    import("https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js"),
  ]);
  const app = initializeApp(FIREBASE_CONFIG);
  auth = authMod.getAuth(app);
  db = fsMod.getFirestore(app);
  window.__mqFirestore = fsMod;
  window.__mqAuthMod = authMod;
  authMod.onAuthStateChanged(auth, (user)=>{ currentUser = user; setAuthButton(); loadGlobal(); });
}

async function saveScore(entry){
  if(!FIREBASE_CONFIG || !currentUser || !db) return false;
  const fs = window.__mqFirestore;
  await fs.addDoc(fs.collection(db, "rankings"), {
    uid: currentUser.uid,
    name: (currentUser.displayName || "Jogador").slice(0,80),
    photo: currentUser.photoURL || "",
    level: entry.level, size: entry.size, total: entry.total,
    correct: entry.correct, score: entry.score,
    createdAt: fs.serverTimestamp(),
  });
  return true;
}

async function loadGlobal(){
  const list = $("globalRankingList"); if(!list) return;
  if(!FIREBASE_CONFIG){ list.innerHTML = `<div class="ranking-item">Ranking global em configuração.</div>`; return; }
  if(!db){ list.innerHTML = `<div class="ranking-item">Carregando ranking global...</div>`; return; }
  try{
    const fs = window.__mqFirestore;
    const q = fs.query(fs.collection(db, "rankings"), fs.orderBy("score","desc"), fs.limit(20));
    const snap = await fs.getDocs(q);
    list.innerHTML = "";
    if(snap.empty){ list.innerHTML = `<div class="ranking-item">Ninguém pontuou ainda. Seja o primeiro do ranking global!</div>`; return; }
    let i = 0;
    snap.forEach(doc=>{
      const r = doc.data(); i++;
      const d = document.createElement("div"); d.className = "ranking-item";
      const left = document.createElement("span"); left.className = "ranking-main";
      if(r.photo){
        const avatar = document.createElement("img");
        avatar.className = "ranking-avatar";
        avatar.src = r.photo;
        avatar.alt = `Avatar de ${r.name}`;
        avatar.loading = "eager";
        avatar.referrerPolicy = "no-referrer";
        avatar.onerror = () => avatar.remove();
        left.appendChild(avatar);
      }
      const label = document.createElement("span");
      label.textContent = `#${i} · ${r.name} · Nível ${r.level} · ${r.correct}/${r.total} acertos`;
      left.appendChild(label);
      const right = document.createElement("strong"); right.textContent = `${r.score} pts`;
      d.append(left, right); list.appendChild(d);
    });
  }catch(e){
    console.warn("Ranking global:", e);
    list.innerHTML = `<div class="ranking-item">Não consegui carregar o ranking global agora.</div>`;
  }
}

async function saveScoreWithLogin(entry){
  if(!FIREBASE_CONFIG) return false;
  if(!currentUser){
    // Login só aqui, no fim do jogo e se o usuário quiser entrar no ranking.
    const cred = await window.__mqAuthMod.signInWithPopup(auth, new window.__mqAuthMod.GoogleAuthProvider());
    currentUser = cred.user; setAuthButton();
  }
  return saveScore(entry);
}
window.__mqSaveScore = saveScoreWithLogin;
window.__mqLoadGlobal = loadGlobal;
window.__mqUser = () => currentUser;
init();
