import { QUESTIONS, LEVELS } from "./questions.js?v=3.10";

const $ = (id) => document.getElementById(id);
const screens = ["homeScreen","gameScreen","resultScreen","rankingScreen","reviewScreen"];
let selectedLevel = 1, gameSize = 15;
let deck = [], current = 0, score = 0, lives = 3, correct = 0, wrong = 0;
let timer = 20, timerId = null, locked = false, soundOn = true, audioCtx = null;
let answersLog = [], hintUsed = false, pendingGlobalScore = null;

const seenKey = (level) => `metalquiz_seen_level_${level}`;
function getSeen(level){ try{ return new Set(JSON.parse(localStorage.getItem(seenKey(level))||"[]")); }catch(e){ return new Set(); } }
function saveSeen(level,set){ try{ localStorage.setItem(seenKey(level), JSON.stringify([...set])); }catch(e){} }

function showScreen(id){ screens.forEach(s=>$(s).classList.toggle("active",s===id)); window.scrollTo({top:0}); }
function shuffle(arr){ const a=[...arr]; for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];} return a; }
function toast(msg){ const t=$("toast"); t.textContent=msg; t.classList.add("show"); setTimeout(()=>t.classList.remove("show"),2600); }
function playTone(freq=180,duration=.12,type="triangle",volume=.035){
  if(!soundOn) return;
  try{ audioCtx ||= new (window.AudioContext||window.webkitAudioContext)();
    const osc=audioCtx.createOscillator(), gain=audioCtx.createGain();
    osc.type=type; osc.frequency.setValueAtTime(freq,audioCtx.currentTime);
    gain.gain.setValueAtTime(volume,audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(.001,audioCtx.currentTime+duration);
    osc.connect(gain); gain.connect(audioCtx.destination); osc.start(); osc.stop(audioCtx.currentTime+duration);
  }catch(e){}
}

function renderLevels(){
  const grid = $("levelGrid"); grid.innerHTML = "";
  LEVELS.forEach(lv=>{
    const pool = QUESTIONS.filter(q=>q.level===lv.level);
    const seen = getSeen(lv.level);
    const seenCount = pool.filter(q=>seen.has(q.id)).length;
    const b = document.createElement("button");
    b.className = "level-card" + (lv.level===selectedLevel ? " selected" : "");
    b.innerHTML = `<div class="num">${lv.level}</div><h3>${lv.name}</h3><p>${lv.description}</p><span class="seen">${pool.length} perguntas · ${seenCount} já vistas</span>`;
    b.addEventListener("click",()=>{ selectedLevel = lv.level; renderLevels(); });
    grid.appendChild(b);
  });
  $("totalQuestions").textContent = QUESTIONS.length;
  $("bankStatus").textContent = `BANCO ONLINE · ${QUESTIONS.length} PERGUNTAS`;
}

function pickDeck(){
  const pool = QUESTIONS.filter(q=>q.level===selectedLevel);
  let seen = getSeen(selectedLevel);
  let fresh = pool.filter(q=>!seen.has(q.id));
  if(fresh.length < gameSize){
    // Banco do nível esgotando: recicla, mas mantém as últimas vistas fora da primeira leva quando possível.
    const lastSeen = [...seen].slice(-Math.min(seen.size, gameSize));
    seen = new Set(lastSeen);
    fresh = pool.filter(q=>!seen.has(q.id));
    toast("Banco do nível reciclado: novas combinações liberadas.");
  }
  const chosen = shuffle(fresh).slice(0, Math.min(gameSize, fresh.length));
  chosen.forEach(q=>seen.add(q.id));
  saveSeen(selectedLevel, seen);
  return chosen.map(q=>({...q, options: shuffle(q.a.map((label,index)=>({label, correct:index===q.correct})))}));
}

function startGame(){
  clearInterval(timerId);
  deck = pickDeck();
  current=0; score=0; lives=3; correct=0; wrong=0; answersLog=[];
  showScreen("gameScreen"); renderQuestion();
}

function renderQuestion(){
  clearInterval(timerId); locked=false; hintUsed=false;
  const q = deck[current];
  const lv = LEVELS.find(l=>l.level===selectedLevel);
  $("levelName").textContent = `NÍVEL ${selectedLevel} // ${lv.name.toUpperCase()}`;
  $("scoreValue").textContent = String(score).padStart(4,"0");
  $("livesValue").textContent = "♥ ".repeat(lives).trim() || "—";
  $("questionCounter").textContent = `PERGUNTA ${String(current+1).padStart(2,"0")} / ${deck.length}`;
  $("genreLabel").textContent = (q.genre||"").toUpperCase();
  $("categoryLabel").textContent = (q.category||"").toUpperCase();
  $("questionText").textContent = q.q;
  $("progressBar").style.width = `${(current/deck.length)*100}%`;
  $("feedbackBox").className = "feedback-box"; $("feedbackBox").textContent = "";
  $("nextButton").disabled = true;
  $("nextButton").textContent = current===deck.length-1 ? "VER RESULTADO ▶" : "PRÓXIMA ▶";
  $("hintButton").disabled = false;
  const grid = $("answerGrid"); grid.innerHTML = "";
  q.options.forEach((opt,i)=>{
    const b=document.createElement("button"); b.className="answer-button";
    b.innerHTML = `<span class="letter">${String.fromCharCode(65+i)}</span><span></span>`;
    b.querySelector("span:last-child").textContent = opt.label;
    b.addEventListener("click",()=>chooseAnswer(i));
    grid.appendChild(b);
  });
  timer = 20; $("timerValue").textContent = timer; $("timerValue").style.color = "";
  timerId = setInterval(()=>{
    timer--; $("timerValue").textContent = timer;
    if(timer<=5){ $("timerValue").style.color = "#ef3340"; playTone(260,.045,"square",.012); }
    if(timer<=0){ clearInterval(timerId); chooseAnswer(-1); }
  },1000);
}

function chooseAnswer(index){
  if(locked) return;
  locked = true; clearInterval(timerId);
  const q = deck[current], buttons = [...$("answerGrid").querySelectorAll("button")];
  const selected = index>=0 ? q.options[index] : null;
  const isCorrect = !!selected?.correct;
  buttons.forEach((b,i)=>{
    b.disabled = true;
    if(q.options[i].correct) b.classList.add("correct");
    else if(i===index) b.classList.add("wrong");
  });
  if(isCorrect){
    const base = 100 + selectedLevel*50;
    const gained = Math.max(25, base + Math.max(0,timer)*5 - (hintUsed ? Math.floor(base*.25) : 0));
    score += gained; correct++; playTone(520,.1,"sine"); setTimeout(()=>playTone(740,.16,"sine"),90);
    $("feedbackBox").className = "feedback-box visible good";
    $("feedbackBox").innerHTML = `<strong>RESPOSTA CORRETA · +${gained} PTS</strong><br>`;
    $("feedbackBox").append(document.createTextNode(q.explanation));
  }else{
    lives--; wrong++; playTone(110,.24,"sawtooth",.045);
    $("feedbackBox").className = "feedback-box visible";
    $("feedbackBox").innerHTML = `<strong>${index<0?"TEMPO ESGOTADO":"RESPOSTA INCORRETA"}</strong><br>Resposta correta: <strong></strong>. `;
    $("feedbackBox").querySelector("strong:last-child").textContent = q.options.find(o=>o.correct).label;
    $("feedbackBox").append(document.createTextNode(q.explanation));
  }
  $("scoreValue").textContent = String(score).padStart(4,"0");
  $("livesValue").textContent = "♥ ".repeat(lives).trim() || "—";
  answersLog.push({question:q.q, genre:q.genre, chosen:selected?.label||"Tempo esgotado", answer:q.options.find(o=>o.correct).label, correct:isCorrect, explanation:q.explanation});
  $("nextButton").disabled = false;
  if(lives<=0) $("nextButton").textContent = "FIM DE JOGO ▶";
}

function useHint(){
  if(locked || hintUsed) return;
  hintUsed = true; $("hintButton").disabled = true;
  const q = deck[current];
  const wrongIdx = shuffle(q.options.map((o,i)=>i).filter(i=>!q.options[i].correct)).slice(0,2);
  const buttons = [...$("answerGrid").querySelectorAll("button")];
  wrongIdx.forEach(i=>{ buttons[i].disabled = true; buttons[i].classList.add("eliminated"); });
  toast("Dica usada: 2 alternativas eliminadas (-25% dos pontos da pergunta).");
}

function nextQuestion(){
  if(!locked) return;
  if(lives<=0 || current===deck.length-1){ finishGame(); return; }
  current++; renderQuestion();
}

function saveRanking(){
  let ranking = [];
  try{ ranking = JSON.parse(localStorage.getItem("metalquiz_ranking")||"[]"); }catch(e){}
  ranking.push({score, correct, total:deck.length, level:selectedLevel, size:gameSize, date:new Date().toISOString()});
  ranking.sort((a,b)=>b.score-a.score);
  ranking = ranking.slice(0,20);
  try{ localStorage.setItem("metalquiz_ranking", JSON.stringify(ranking)); }catch(e){}
}

function finishGame(){
  clearInterval(timerId); saveRanking(); showScreen("resultScreen");
  pendingGlobalScore = {score, correct, total:deck.length, level:selectedLevel, size:gameSize};
  const saveBtn = $("saveGlobalButton");
  if(saveBtn){ saveBtn.disabled = false; }
  $("finalScore").textContent = String(score).padStart(4,"0");
  $("correctCount").textContent = correct; $("wrongCount").textContent = wrong;
  $("accuracyValue").textContent = `${Math.round(correct/Math.max(1,correct+wrong)*100)}%`;
  const ratio = correct/Math.max(1,deck.length);
  $("resultTitle").textContent = lives<=0 ? "FIM DA LINHA" : ratio>=.9 ? "LENDA DO UNDERGROUND" : ratio>=.7 ? "HEADBANGER DE RESPEITO" : ratio>=.5 ? "NO CAMINHO DO PALCO" : "VOLTE PARA O ENSAIO";
  $("resultMessage").textContent = lives<=0
    ? "Suas 3 vidas acabaram, mas o banco guardou o que você já viu: a próxima partida traz perguntas novas."
    : "Partida completa. As perguntas desta rodada ficam marcadas como vistas neste aparelho.";
  const pool = QUESTIONS.filter(q=>q.level===selectedLevel);
  const seen = getSeen(selectedLevel);
  const seenCount = pool.filter(q=>seen.has(q.id)).length;
  $("bankProgress").textContent = `Banco do nível ${selectedLevel}: ${seenCount} de ${pool.length} perguntas já vistas neste aparelho (${pool.length-seenCount} inéditas restantes).`;
  renderLevels();
}

function renderRanking(){
  let ranking = [];
  try{ ranking = JSON.parse(localStorage.getItem("metalquiz_ranking")||"[]"); }catch(e){}
  const list = $("rankingList"); list.innerHTML = "";
  const clearBtn = $("clearLocalRankingButton"); if(clearBtn) clearBtn.hidden = !ranking.length;
  if(!ranking.length){ list.innerHTML = `<div class="ranking-item">Nenhuma partida registrada neste aparelho ainda. Jogue a primeira!</div>`; return; }
  ranking.forEach((r,i)=>{
    const d = document.createElement("div"); d.className = "ranking-item";
    const date = new Date(r.date).toLocaleDateString("pt-BR");
    d.innerHTML = `<span><strong>#${i+1}</strong> · Nível ${r.level} · ${r.correct}/${r.total} acertos · ${date}</span><strong>${r.score} pts</strong>`;
    list.appendChild(d);
  });
}

function renderReview(){
  const list = $("reviewList"); list.innerHTML = "";
  answersLog.forEach((a,i)=>{
    const d = document.createElement("div"); d.className = "review-item";
    d.innerHTML = `<span class="${a.correct?"ok":"no"}">${a.correct?"✓":"✗"} ${i+1}.</span> <strong></strong><br>Sua resposta: <span class="chosen"></span> · Correta: <span class="ans"></span><br><small></small>`;
    d.querySelector("strong").textContent = a.question;
    d.querySelector(".chosen").textContent = a.chosen;
    d.querySelector(".ans").textContent = a.answer;
    d.querySelector("small").textContent = a.explanation;
    list.appendChild(d);
  });
}

$("startButton").addEventListener("click", startGame);
$("againButton").addEventListener("click", startGame);
$("saveGlobalButton").addEventListener("click", async ()=>{
  if(!pendingGlobalScore || !window.__mqSaveScore) return;
  const btn = $("saveGlobalButton"); btn.disabled = true; btn.textContent = "GRAVANDO...";
  try{
    const saved = await window.__mqSaveScore(pendingGlobalScore);
    if(saved){ btn.textContent = "PONTUAÇÃO GRAVADA ✓"; pendingGlobalScore = null; toast("Você entrou para o ranking global!"); if(window.__mqLoadGlobal) window.__mqLoadGlobal(); }
    else { btn.disabled = false; btn.textContent = "ENTRAR COM GOOGLE E GRAVAR"; }
  }catch(e){
    console.warn("Ranking global:", e);
    btn.disabled = false; btn.textContent = "ENTRAR COM GOOGLE E GRAVAR";
    toast("Login cancelado ou falhou. Sua pontuação local está salva.");
  }
});
$("nextButton").addEventListener("click", nextQuestion);
$("hintButton").addEventListener("click", useHint);
$("rankingButton").addEventListener("click", ()=>{ renderRanking(); if(window.__mqLoadGlobal) window.__mqLoadGlobal(); showScreen("rankingScreen"); });
let clearConfirmTimer = null;
$("clearLocalRankingButton").addEventListener("click", ()=>{
  const btn = $("clearLocalRankingButton");
  if(!btn.classList.contains("confirming")){
    btn.classList.add("confirming");
    btn.textContent = "TEM CERTEZA? CLIQUE PARA APAGAR";
    clearTimeout(clearConfirmTimer);
    clearConfirmTimer = setTimeout(()=>{
      btn.classList.remove("confirming");
      btn.textContent = "APAGAR MINHAS MARCAS DESTE APARELHO";
    }, 5000);
    return;
  }
  clearTimeout(clearConfirmTimer);
  btn.classList.remove("confirming");
  btn.textContent = "APAGAR MINHAS MARCAS DESTE APARELHO";
  try{ localStorage.removeItem("metalquiz_ranking"); }catch(e){}
  renderRanking();
  toast("Marcas deste aparelho apagadas.");
});
$("reviewButton").addEventListener("click", ()=>{ renderReview(); showScreen("reviewScreen"); });
$("homeButton").addEventListener("click", ()=>showScreen("homeScreen"));
$("brandHome").addEventListener("click", (e)=>{ e.preventDefault(); clearInterval(timerId); showScreen("homeScreen"); });
document.querySelectorAll("[data-home]").forEach(b=>b.addEventListener("click",()=>showScreen("homeScreen")));
document.querySelectorAll(".mode-button").forEach(b=>b.addEventListener("click",()=>{
  gameSize = Number(b.dataset.size);
  document.querySelectorAll(".mode-button").forEach(x=>x.classList.toggle("selected", x===b));
}));
$("soundToggle").addEventListener("click", ()=>{ soundOn = !soundOn; toast(soundOn ? "Som ligado" : "Som desligado"); });

renderLevels();
