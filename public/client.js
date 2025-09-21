
const socket = io();


const img = document.getElementById("escudo");
const inputResposta = document.getElementById("resposta");
const btnEnviar = document.getElementById("enviar");
const rankingList = document.getElementById("ranking");
const feedback = document.getElementById("feedback");
const nomeJogadorInput = document.getElementById("nomeJogador");
const setNomeBtn = document.getElementById("setNomeBtn");

let escudoAtual = null;

// Recebe escudo do servidor
socket.on("escudo", (data) => {
  escudoAtual = data;
  if (!data || !data.url) {
    img.src = "";
    img.alt = "Nenhum escudo";
    return;
  }
  img.src = data.url;
  img.alt = data.nome || "Escudo";
  feedback.textContent = ""; 
});


btnEnviar.addEventListener("click", () => {
  const resposta = inputResposta.value.trim();
  if (!resposta) {
    feedback.textContent = "Escreva uma resposta antes de enviar.";
    return;
  }

  socket.emit("resposta", resposta);
  inputResposta.value = "";
});


inputResposta.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    btnEnviar.click();
  }
});


socket.on("resultado", (data) => {
  if (!data || !data.ok) {
    feedback.textContent = data && data.msg ? data.msg : "Erro ao processar resposta.";
    return;
  }
  if (data.acertou) {
    feedback.textContent = `Acertou! +1 ponto (Total: ${data.pontos})`;
  } else {
    feedback.textContent = `Errou. Tente na próxima! (Total: ${data.pontos})`;
  }
});


socket.on("ranking", (ranking) => {
 
  const arr = Object.entries(ranking).map(([id, info]) => ({
    id,
    nome: info.nome || `Jogador-${id.slice(0,4)}`,
    pontos: info.pontos || 0
  }));

  arr.sort((a, b) => b.pontos - a.pontos);

  rankingList.innerHTML = "";
  arr.forEach((p, idx) => {
    const li = document.createElement("li");
    li.innerHTML = `<strong>#${idx + 1}</strong> ${p.nome} — ${p.pontos} pt${p.pontos !== 1 ? "s" : ""}`;
    rankingList.appendChild(li);
  });
});


setNomeBtn.addEventListener("click", () => {
  const nome = nomeJogadorInput.value.trim();
  if (!nome) {
    feedback.textContent = "Digite um nome válido antes de definir.";
    return;
  }
  socket.emit("setNome", nome);
  feedback.textContent = `Nome definido: ${nome}`;
});
