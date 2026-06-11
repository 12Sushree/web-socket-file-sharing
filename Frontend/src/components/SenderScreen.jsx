import { useState } from "react";

const CHUNK_SIZE = 64 * 1024;

export default function SenderScreen({ socket, roomId }) {
  const [file, setFile] = useState(null);
  const [sendProgress, setSendProgress] = useState(0);
  const [transferComplete, setTransferComplete] = useState(false);

  const sendFile = async () => {
    if (!file) return;

    socket.send(
      JSON.stringify({
        type: "FILE_META",
        fileName: file.name,
        fileSize: file.size,
        mimeType: file.type,
      }),
    );

    let bytesSent = 0;

    for (let offset = 0; offset < file.size; offset += CHUNK_SIZE) {
      const chunk = file.slice(offset, offset + CHUNK_SIZE);
      const buffer = await chunk.arrayBuffer();
      socket.send(buffer);
      bytesSent += chunk.size;
      const progress = Math.round((bytesSent / file.size) * 100);
      setSendProgress(progress);
    }

    socket.send(
      JSON.stringify({
        type: "FILE_END",
      }),
    );

    setTransferComplete(true);

    setTimeout(() => {
      setSendProgress(0);
      setTransferComplete(false);
    }, 1500);
  };

  return (
    <div className="rounded-xl bg-white p-6 shadow-md">
      <h2 className="mb-4 text-2xl font-bold">Sender</h2>

      <div className="mb-4 rounded-lg bg-green-100 p-3 text-green-700">
        Connected to Room: {roomId}
      </div>

      <input type="file" onChange={(e) => setFile(e.target.files[0])} />

      {file && (
        <div className="mt-4">
          <p>{file.name}</p>

          {sendProgress > 0 ? (
            <div className="mt-4">
              <div className="flex justify-between mb-2">
                <span>
                  {transferComplete ? "Transfer Complete" : "Sending..."}
                </span>

                <span>{sendProgress}%</span>
              </div>

              <div className="h-3 w-full bg-gray-200 rounded-full">
                <div
                  className="h-full bg-blue-500 rounded-full"
                  style={{
                    width: `${sendProgress}%`,
                  }}
                />
              </div>
            </div>
          ) : (
            <button
              onClick={sendFile}
              className="mt-4 rounded-lg bg-blue-600 px-4 py-2 text-white"
            >
              Send File
            </button>
          )}
        </div>
      )}
    </div>
  );
}
