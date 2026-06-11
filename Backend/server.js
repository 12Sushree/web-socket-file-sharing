const express = require("express");
const http = require("http");
const { WebSocketServer } = require("ws");

const app = express();

const server = http.createServer(app);

const wss = new WebSocketServer({ server });

app.get("/health", (req, res) => {
  res.json({
    status: "OK",
  });
});

const rooms = {};

function generateRoomId() {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

wss.on("connection", (socket) => {
  console.log("Client Connected");

  socket.on("message", (data, isBinary) => {
    if (isBinary) {
      const room = rooms[socket.roomId];

      if (!room) return;

      const target = socket.role === "sender" ? room.receiver : room.sender;

      target?.send(data, { binary: true });

      return;
    }

    const message = JSON.parse(data.toString());

    if (message.type === "CREATE_ROOM") {
      const roomId = generateRoomId();

      rooms[roomId] = {
        receiver: socket,
        sender: null,
      };

      socket.roomId = roomId;
      socket.role = "receiver";

      socket.send(
        JSON.stringify({
          type: "ROOM_CREATED",
          roomId,
        }),
      );
    }

    if (message.type === "JOIN_ROOM") {
      const room = rooms[message.roomId];

      if (!room) {
        socket.send(
          JSON.stringify({
            type: "ERROR",
            message: "Room not found",
          }),
        );

        return;
      }

      room.sender = socket;

      socket.roomId = message.roomId;
      socket.role = "sender";

      socket.send(
        JSON.stringify({
          type: "JOIN_SUCCESS",
        }),
      );

      room.receiver.send(
        JSON.stringify({
          type: "SENDER_JOINED",
        }),
      );
    }

    if (message.type === "CHAT") {
      const room = rooms[socket.roomId];

      if (!room) return;

      const target = socket.role === "sender" ? room.receiver : room.sender;

      target?.send(
        JSON.stringify({
          type: "CHAT",
          text: message.text,
        }),
      );
    }

    if (message.type === "FILE_META") {
      const room = rooms[socket.roomId];

      if (!room) return;

      const target = socket.role === "sender" ? room.receiver : room.sender;

      target?.send(
        JSON.stringify({
          type: "FILE_META",
          fileName: message.fileName,
          fileSize: message.fileSize,
          mimeType: message.mimeType,
        }),
      );
    }

    if (message.type === "FILE_END") {
      const room = rooms[socket.roomId];

      if (!room) return;

      const target = socket.role === "sender" ? room.receiver : room.sender;

      target?.send(
        JSON.stringify({
          type: "FILE_END",
        }),
      );
    }

    console.log(message);
  });

  socket.on("close", () => {
    console.log("Disconnected");
  });
});

server.listen(8080, () => {
  console.log("Server Running!");
});
