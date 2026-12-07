const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');

const app = express();
app.use(cors());

let PORT = 3000;

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

io.on('connection', (socket) => {
  console.log(`User connected: ${socket.id}`);

  socket.on("ping", (date: Date, callback) => {
    callback();
  });

  socket.on("host", (teams: number, maxUsers: Number, password: string, callback: any) => {
    let gID = generateGameID()
    socket.join(gID);
    callback({
      status: 200,
      gameID: gID
    });
  });
  
  socket.on("join", (gameID: string, username: string, password: string, callback: any) => {
    
    socket.join(gameID);
    callback({
      status: 200
    });
  });
});

server.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});

function generateGameID() {
  let gID: string = ""
  let characters: string = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

  for (let i = 0; i < 3; i++) { gID += getRandomInt(9); }
  for (let i = 0; i < 3; i++) { gID += characters.charAt(Math.floor(Math.random() * characters.length)); }

  return gID
}

function getRandomInt(max: number) {
  return Math.floor(Math.random() * max);
}