import { useEffect, useRef, useState } from "react";

export default function ReceiverScreen({ socket, roomId, senderConnected }) {
  const [incomingFile, setIncomingFile] = useState(null);
  const [receivedFiles, setReceivedFiles] = useState([]);
  const [receiveProgress, setReceiveProgress] = useState(0);

  const receivedChunksRef = useRef([]);
  const receivedBytesRef = useRef(0);
  const incomingFileRef = useRef(null);

  useEffect(() => {
    if (!socket) return;

    const handleMessage = (event) => {
      if (event.data instanceof Blob) {
        receivedChunksRef.current.push(event.data);

        receivedBytesRef.current += event.data.size;

        if (incomingFileRef.current) {
          const progress = Math.round(
            (receivedBytesRef.current / incomingFileRef.current.size) * 100,
          );

          setReceiveProgress(progress);
        }

        return;
      }

      const message = JSON.parse(event.data);

      switch (message.type) {
        case "FILE_META": {
          receivedBytesRef.current = 0;
          setReceiveProgress(0);
          const fileInfo = {
            name: message.fileName,
            size: message.fileSize,
            type: message.mimeType,
          };
          incomingFileRef.current = fileInfo;
          setIncomingFile(fileInfo);
          break;
        }

        case "FILE_END": {
          const fileInfo = incomingFileRef.current;
          if (!fileInfo) return;
          const blob = new Blob(receivedChunksRef.current, {
            type: fileInfo.type,
          });
          const url = URL.createObjectURL(blob);
          setReceivedFiles((prev) => [
            {
              id: crypto.randomUUID(),
              name: fileInfo.name,
              size: fileInfo.size,
              url,
              receivedAt: new Date(),
            },
            ...prev,
          ]);
          receivedChunksRef.current = [];
          receivedBytesRef.current = 0;
          setReceiveProgress(0);
          setIncomingFile(null);
          incomingFileRef.current = null;
          break;
        }

        default:
          break;
      }
    };

    socket.addEventListener("message", handleMessage);

    return () => {
      socket.removeEventListener("message", handleMessage);
    };
  }, [socket]);

  useEffect(() => {
    return () => {
      receivedFiles.forEach((file) => {
        URL.revokeObjectURL(file.url);
      });
    };
  }, [receivedFiles]);

  return (
    <div className="rounded-xl bg-white p-6 shadow-md">
      <h2 className="mb-4 text-2xl font-bold">Receiver</h2>

      <div className="mb-4 rounded-lg bg-blue-100 p-3 text-blue-700">
        Room ID: {roomId}
      </div>

      <div
        className={`mb-6 rounded-lg p-3 ${
          senderConnected
            ? "bg-green-100 text-green-700"
            : "bg-yellow-100 text-yellow-700"
        }`}
      >
        {senderConnected ? "Sender Connected" : "Waiting For Sender"}
      </div>

      {incomingFile && (
        <div className="mb-6 rounded-lg border p-4">
          <p className="font-medium">Receiving:</p>

          <p>{incomingFile.name}</p>

          <div className="mt-4">
            <div className="mb-2 flex justify-between">
              <span>Progress</span>
              <span>{receiveProgress}%</span>
            </div>

            <div className="h-3 overflow-hidden rounded-full bg-gray-200">
              <div
                className="h-full bg-green-500 transition-all"
                style={{
                  width: `${receiveProgress}%`,
                }}
              />
            </div>
          </div>
        </div>
      )}

      {receivedFiles.length > 0 && (
        <div>
          <h3 className="mb-4 text-lg font-semibold">Received Files</h3>

          <div className="space-y-3">
            {receivedFiles.map((file) => (
              <div
                key={file.id}
                className="flex items-center justify-between rounded-lg border p-4"
              >
                <div>
                  <p className="font-medium">{file.name}</p>
                  <p className="text-sm text-gray-500">
                    {(file.size / 1024 / 1024).toFixed(2)} MB
                  </p>
                </div>

                <a
                  href={file.url}
                  download={file.name}
                  className="rounded-lg bg-green-600 px-4 py-2 text-white"
                >
                  Download
                </a>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
