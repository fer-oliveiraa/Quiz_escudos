const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const fs = require("fs");
const path = require("path");

const app = express();
const server = http.createServer(app);
const io = new Server(server);


const escudosPath = path.join(__dirname, "data", "escudos.json");
const escudos = JSON.parse(fs.readFileSync(escudosPath, "utf8"));


app.use(express.static(path.join(__dirname, "public")));


let ranking = {};


let escudoAtual = null;


function normalizar(str = "") {
  return String(str)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}


function escolherEscudoAleatorio() {
  const idx = Math.floor(Math.random() * escudos.length);
  return escudos[idx];
}


function iniciarRotinaEscudos(intervalMs = 5000) {
  if (escudoAtual) return; 
  escudoAtual = escolherEscudoAleatorio();

  io.emit("escudo", escudoAtual);

  setInterval(() => {
    escudoAtual = escolherEscudoAleatorio();
    io.emit("escudo", escudoAtual);
    console.log("Enviado novo escudo:", escudoAtual.nome);
  }, intervalMs);
}


io.on("connection", (socket) => {
  console.log("Novo cliente conectado:", socket.id);

 
  iniciarRotinaEscudos(5000);

  
  ranking[socket.id] = {
    nome: `Jogador-${socket.id.slice(0, 4)}`,
    pontos: 0
  };

 
  socket.emit("escudo", escudoAtual);
  io.emit("ranking", ranking);

  
  socket.on("setNome", (nome) => {
    if (typeof nome === "string" && nome.trim().length > 0) {
      ranking[socket.id].nome = nome.trim();
      io.emit("ranking", ranking);
    }
  });


  socket.on("resposta", (respostaBruta) => {
    const resposta = typeof respostaBruta === "string" ? respostaBruta.trim() : "";
    if (!resposta || !escudoAtual) {
      socket.emit("resultado", { ok: false, msg: "Resposta inválida ou sem escudo atual." });
      return;
    }

    const respNorm = normalizar(resposta);
    const nomeNorm = normalizar(escudoAtual.nome);
    const alternativas = Array.isArray(escudoAtual.alternativas) ? escudoAtual.alternativas : [];
    const alternativasNorm = alternativas.map(a => normalizar(a));

    const acertou = (respNorm === nomeNorm) || alternativasNorm.includes(respNorm);

    if (acertou) {
      ranking[socket.id].pontos += 1;
      socket.emit("resultado", { ok: true, acertou: true, pontos: ranking[socket.id].pontos });
      io.emit("ranking", ranking);
    } else {
      socket.emit("resultado", { ok: true, acertou: false, pontos: ranking[socket.id].pontos });
    }
  });

  
  socket.on("disconnect", () => {
    console.log("Cliente desconectado:", socket.id);
    delete ranking[socket.id];
    io.emit("ranking", ranking);
  });
});


const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Servidor rodando em http://localhost:${PORT}`);
});
