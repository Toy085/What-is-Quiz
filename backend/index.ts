const express = require('express');
const jwt = require('jsonwebtoken');
const dotenv = require('dotenv');
const http = require('http');
const { Server } = require('socket.io');
const { DatabaseSync } = require('node:sqlite');
const cors = require('cors');
const bcrypt = require('bcryptjs');

const app = express();
app.use(cors());

dotenv.config();

let PORT = process.env.PORT || 3000;

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: process.env.ALLOWED_ORIGINS,
    methods: ["GET", "POST"]
  }
});

  // Database
const db = new DatabaseSync('app.db');
db.exec('CREATE TABLE IF NOT EXISTS games (gameID TEXT NOT NULL, quiz TEXT NOT NULL, password TEXT, users BLOB NOT NULL, MaxPlayers NUMBER NOT NULL, maxTeams TEXT, expire_date DATE)');
db.exec("CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY NOT NULL, gameID TEXT, token TEXT NOT NULL UNIQUE, username TEXT, role TEXT NOT NULL CHECK (role IN ('host', 'player')), expire_date DATE)");

// Database functions
const add_game = db.prepare('INSERT INTO games (gameID, quiz, password, users, MaxPlayers, maxTeams, expire_date) VALUES (?, ?, ?, ?, ?, ?, ?)');
const add_user = db.prepare('INSERT INTO users (gameID, token, username, role, expire_date) VALUES (?, ?, ?, ?, ?)');

const get_quiz = db.prepare('SELECT quiz FROM games WHERE gameID = ?');
const get_game_exisits = db.prepare('SELECT EXISTS(SELECT 1 FROM games WHERE gameID = ?) AS game_exists');
const get_game = db.prepare('SELECT * FROM games WHERE gameID = ?');
const get_game_pwd = db.prepare('SELECT password FROM games WHERE gameID = ?');
const get_user_by_token = db.prepare('SELECT * FROM users WHERE token = ?');

const del_game = db.prepare('DELETE FROM games WHERE gameID = ?');
const del_old_games = db.prepare('DELETE FROM games WHERE expire_date < ?');
const del_old_users = db.prepare('DELETE FROM users WHERE expire_date < ?');

let activeBuzzes = new Map<string, number>(); // GameID, User ID
let gameStarted = new Map<string, boolean>(); // GameID, started?
let disabledCells = new Map<string, Array<number>>(); // GamID, CellID(s)

const player = {
  username: "",
  id: 0,
}

let teamsInGames = new Map<string, Array<Array<typeof player>>>(); // GameID -> Teams -> Players

io.on('connection', (socket: any) => {
  console.log(`User connected: ${socket.id}`);

  socket.on("host", async (quiz: string, maxTeams: number, maxUsers: Number, password: string, callback: any) => {
    try {
      const gID = generateGameID();

      del_old_games.run(new Date().toISOString());
      del_old_users.run(new Date().toISOString());

      const expireDate = new Date();
      expireDate.setDate(expireDate.getDate() + 1);

      const hashedPassword = password ? await bcrypt.hash(password, 10) : "";

      add_game.run(gID, quiz, hashedPassword, "", maxUsers, maxTeams, expireDate.toISOString());
      const token = addUser("host", socket.id, gID, "host");
      if (!token) {
        console.log("Fix ", token);
      }

      gameStarted.set(gID, false);
      socket.join(gID);
      activeBuzzes.set(gID, -1);
      teamsInGames.set(gID, [[]]);
      disabledCells.set(gID, []);

      callback?.({
        status: 200,
        token: token,
        gameID: gID
      });
    } catch (error) {
      console.error("Could not create game:", error);
      callback?.({
        status: 500,
        error: "Could not create game"
      });
    }
  });
  
  socket.on("join", async (gameID: string, username: string, password: string, callback: any) => {
    if (get_game_exisits.get(gameID).game_exists == 0) {
      callback?.({
        status: 404,
        error: "Game does not exist"
      });
      
      return;
    }

    if (!await bcrypt.compare(password, get_game_pwd.get(gameID).password) && get_game_pwd.get(gameID).password != "") {
      callback?.({
        status: 401,
        error: "Invaild password"
      });
      
      return;
    }
    
    del_old_users.run(new Date().toISOString());

    const game = get_game.get(gameID);
    const playerCount = -1 // Replace with Game player count

    if (playerCount >= game.MaxPlayers) {
      callback?.({
        status: 403,
        error: "Full game"
      });

      return;
    }

    const token = addUser(username, socket.id, gameID, "player");

    socket.join(gameID);

    const team = teamsInGames.get(gameID) ?? [[]];
    team[0].push({
      username,
      id: get_user_by_token.get(token).id
    });
    teamsInGames.set(gameID, team);

    io.to(gameID).emit("newPlayer");

    callback?.({
      status: 200,
      quiz: get_quiz.get(gameID).quiz,
      token: token,
      lockBuzzer: activeBuzzes.has(gameID) ? true : false
    });
  });
  
  socket.on("rejoin", (gameID: string, token: string, callback: any) => {
    if (get_game_exisits.get(gameID).game_exists == 0) {
      callback?.({
        status: 404,
        error: "Game does not exist"
      });
      
      return;
    }

    const verify = validateToken(token);
    const user = get_user_by_token.get(token);

    if (!verify || !user) {
      callback?.({
        status: 401,
        error: "Failed authentication"
      });

      return;
    }

    if (user.gameID != verify.gameID) {
      callback?.({
        status: 401,
        error: "Wrong GameID"
      });

      return;
    }
    
    if (user.gameID != gameID || verify.gameID != gameID) {
      callback?.({
        status: 401,
        error: "Wrong GameID"
      });

      return;
    }

    socket.join(gameID);
    
    callback?.({
      status: 200,
      quiz: get_quiz.get(gameID).quiz,
      playerState: verify.role,
      lockBuzzer: activeBuzzes.has(gameID) ? true : false
    });
  });

  socket.on("startGame", (gameID: string, token: string, callback: any) => {
    if (!verifyTokenWithRole(gameID, token, "host")) {
      callback?.({
        status: 401,
        error: "User is not a Host"
      });
      return;
    }

    gameStarted.set(gameID, true);
    io.to(gameID).emit("sGame");

    callback?.({
      status: 200
    });
  });

  socket.on("getGameStatus", (gameID: string, callback: any) => {
    const game = get_game.get(gameID);

    if (!game) {
      callback?.({
        status: 404,
        error: "Game does not exist"
      });

      return;
    }

    callback?.({
      status: 200,
      maxTeams: game.maxTeams,
      disabledCells: disabledCells.get(gameID) ?? [],
      inGame: gameStarted.get(gameID) ?? false
    })
  });

  // Teams functions
  socket.on("setTeams", (gameID: string, token: string, teams: Array<Array<typeof player>>, callback: any) => {
    if (!verifyTokenWithRole(gameID, token, "host")) {
      callback?.({
        status: 401,
        error: "User is not a Host"
      });
      return;
    }

    teamsInGames.set(gameID, teams);
    io.to(gameID).emit("updateTeams");
    
    callback?.({
      status: 200
    })
  });

  socket.on("getTeams", (gameID: string, callback: any) => {
    callback?.({
      status: 200,
      teams: teamsInGames.get(gameID) ?? [[]]
    });
  });

  // Cell functions
  socket.on("openCell", (gameID: string, token: string, index: number, cellType: number, callback: any) => {
    if (!verifyTokenWithRole(gameID, token, "host")) {
      callback?.({
        status: 401,
        error: "User is not a Host"
      });
      return;
    }

    io.to(gameID).emit("oCell", index, cellType);

    callback?.({
      status: 200
    });
  });

  socket.on("closeCell", (gameID: string, token: string, index: number, callback: any) => {
    if (!verifyTokenWithRole(gameID, token, "host")) {
      callback?.({
        status: 401,
        error: "User is not a Host"
      });
      return;
    }

    let dCells = disabledCells.get(gameID) ?? [];
    dCells?.push(index)
    disabledCells.set(gameID, dCells);
    
    io.to(gameID).emit("cCell", index);

    callback?.({
      status: 200
    });
  });

  // Buzzer functions
  socket.on("buzz", (token: string, gameID: string, callback: any) => {
    if ( activeBuzzes.has(gameID) ) {
      callback?.({
        status: 429,
        error: "Buzzer locked!"
      });

      return; 
    }

    const verify = validateToken(token);
    const user = get_user_by_token.get(token);

    if (!verify || !user) {
      callback?.({
        status: 401,
        error: "Failed authentication"
      });

      return;
    }

    if (verify.gameID != gameID || user.gameID != gameID || verify.gameID != user.gameID) {
      callback?.({
        status: 401,
        error: "Wrong GameID"
      });

      return;
    }

    io.to(gameID).emit("lockBuzzer", user.id);
    activeBuzzes.set(gameID, user.id);
    callback?.({
      status: 200
    });
  });

  socket.on("resetBuzzers", (gameID: string, token: string, callback: any) => {
    if (!verifyTokenWithRole(gameID, token, "host")) {
      callback?.({
        status: 401,
        error: "User is not a Host"
      });
      return;
    }

    activeBuzzes.delete(gameID);
    io.to(gameID).emit("unlockBuzzer");
    callback?.({
      status: 200
    });
  });
});

server.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});

// Token functions
function validateToken(token: string) {
  const secret = process.env.JWT_SECRET_KEY;

  if (!secret || !token) return null;

  try {
    const payload = jwt.verify(token, secret, {
      algorithms: ["HS256"]
    });

    if (typeof payload === "string") return null;
    if (typeof payload.gameID !== "string") return null;
    if (payload.role !== "host" && payload.role !== "player") return null;

    return payload;
  } catch {
    return null;
  }
}

function verifyTokenWithRole(gameID: string, token: string, role: 'host' | 'player' | 'any') {
  const verify = validateToken(token);

    if (!verify) {
      return false;
    }

    if (verify.gameID != gameID || verify.role != role && role != 'any') {
      return false;
    }

  return true;
}

// Other functions

function addUser(username: string, socketID: string, gameID: string, role: 'host' | 'player') {
  let jwtSecretKey = process.env.JWT_SECRET_KEY;
  let data = {
    time: Date(),
    gameID,
    username,
    role,
    userId: socketID,
  }

  const token = jwt.sign(data, jwtSecretKey, { expiresIn: "1d" });

  const expireDate = new Date();
  expireDate.setDate(expireDate.getDate() + 1);

  add_user.run(gameID, token, username, role, expireDate.toISOString());

  return token
}

function generateGameID() {
  let gID: string = "";
  let characters: string = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

  for (let i = 0; i < 3; i++) { gID += getRandomInt(10); }
  for (let i = 0; i < 3; i++) { gID += characters.charAt(Math.floor(Math.random() * characters.length)); }

  if (get_game_exisits.get(gID).game_exists == 1) {
    return generateGameID();
  }

  return gID
}

function getRandomInt(max: number) {
  return Math.floor(Math.random() * max);
}