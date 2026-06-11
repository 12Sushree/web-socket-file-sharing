import { useEffect, useState } from "react";
import ReceiverScreen from "./components/ReceiverScreen";
import SenderScreen from "./components/SenderScreen";

function App() {
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);

  const [roomId, setRoomId] = useState("");
  const [joinRoomId, setJoinRoomId] = useState("");

  const [role, setRole] = useState(null);
  const [senderConnected, setSenderConnected] = useState(false);

  useEffect(() => {
    const ws = new WebSocket("ws://localhost:8080");

    ws.onopen = () => {
      setConnected(true);
    };

    ws.onclose = () => {
      setConnected(false);
    };

    ws.onmessage = (event) => {
      if (event.data instanceof Blob) return;

      const message = JSON.parse(event.data);

      switch (message.type) {
        case "ROOM_CREATED":
          setRoomId(message.roomId);
          break;

        case "SENDER_JOINED":
          setSenderConnected(true);
          break;

        default:
          break;
      }
    };

    setSocket(ws);

    return () => {
      ws.close();
    };
  }, []);

  const createRoom = () => {
    if (!socket) return;

    setRole("receiver");

    socket.send(
      JSON.stringify({
        type: "CREATE_ROOM",
      }),
    );
  };

  const joinRoom = () => {
    if (!socket || !joinRoomId) return;

    setRole("sender");

    socket.send(
      JSON.stringify({
        type: "JOIN_ROOM",
        roomId: joinRoomId,
      }),
    );
  };

  return (
    <div className="min-h-screen bg-slate-100 p-6">
      <div className="mx-auto max-w-5xl">
        <h1 className="mb-6 text-center text-4xl font-bold">File Share</h1>

        <div className="mb-8 flex justify-center">
          <span
            className={`rounded-full px-4 py-2 text-sm font-semibold ${
              connected
                ? "bg-green-100 text-green-700"
                : "bg-red-100 text-red-700"
            }`}
          >
            {connected ? "Connected" : "Disconnected"}
          </span>
        </div>

        {!role && (
          <div className="mx-auto max-w-xl rounded-xl bg-white p-6 shadow-md">
            <h2 className="mb-6 text-center text-2xl font-bold">
              Join File Share
            </h2>

            <button
              onClick={createRoom}
              className="mb-6 w-full rounded-lg bg-blue-600 p-3 text-white"
            >
              Create Room
            </button>

            <div className="border-t pt-6">
              <input
                type="text"
                value={joinRoomId}
                onChange={(e) => setJoinRoomId(e.target.value.toUpperCase())}
                placeholder="Enter Room ID"
                className="mb-4 w-full rounded-lg border p-3"
              />

              <button
                onClick={joinRoom}
                className="w-full rounded-lg bg-green-600 p-3 text-white"
              >
                Join Room
              </button>
            </div>
          </div>
        )}

        {role === "receiver" && (
          <ReceiverScreen
            socket={socket}
            roomId={roomId}
            senderConnected={senderConnected}
          />
        )}

        {role === "sender" && (
          <SenderScreen socket={socket} roomId={joinRoomId} />
        )}
      </div>
    </div>
  );
}

export default App;
