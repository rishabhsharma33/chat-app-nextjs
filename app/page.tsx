"use client";
import { useEffect, useRef, useState } from "react";
import { Toaster } from "react-hot-toast";

interface ChatMessage {
  user?: string;
  text?: string;
  time?: string;
  system?: boolean;
  type?: string;
  count?: number;
}

export default function ChatPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [userCount, setUserCount] = useState(0);
  const [typingUsers, setTypingUsers] = useState<string[]>([]);
  const wsRef = useRef<WebSocket | null>(null);
  const chatBoxRef = useRef<HTMLDivElement>(null);
  const username = useRef("User-" + Math.floor(Math.random() * 1000));
  const typingTimeout = useRef<NodeJS.Timeout | null>(null);

  const handleTyping = () => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(
        JSON.stringify({ type: "typing", user: username.current })
      );
    }
  };

  useEffect(() => {
    const ws = new WebSocket("ws://localhost:8080");
    wsRef.current = ws;

    ws.onopen = () => {
      ws.send(
        JSON.stringify({
          system: true,
          text: `${username.current} joined the chat.`,
        })
      );
    };

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.type === "message") {
        setMessages((prev) => [...prev, data]);
      } else if (data.type === "typing") {
        setTypingUsers((prev) =>
          prev.includes(data.user) ? prev : [...prev, data.user]
        );
        if (typingTimeout.current) clearTimeout(typingTimeout.current);
        typingTimeout.current = setTimeout(() => {
          setTypingUsers((prev) => prev.filter((u) => u !== data.user));
        }, 2000);
      } else if (data.type === "userCount") {
        setUserCount(data.count || 0);
      }
    };

    ws.onclose = () => {
      wsRef.current?.send(
        JSON.stringify({
          system: true,
          text: `${username.current} left the chat.`,
        })
      );
    };

    return () => ws.close();
  }, []);

  useEffect(() => {
    chatBoxRef.current?.scrollTo(0, chatBoxRef.current.scrollHeight);
  }, [messages]);

  const sendMessage = () => {
    if (!input.trim()) return;
    const msg = {
      user: username.current,
      text: input,
      time: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
    };
    wsRef.current?.send(JSON.stringify(msg));
    setInput("");
  };

  return (
    <>
      <Toaster position="top-right" />
    <div className="flex flex-col items-center justify-center h-screen bg-gradient-to-br from-slate-100 to-blue-50">
      <div className="w-full max-w-md bg-white shadow-2xl rounded-2xl overflow-hidden">
        {/* Header */}
        <div className="bg-blue-600 text-white py-3 px-4 flex justify-between items-center">
          <h2 className="font-semibold">💬 Real-Time Chat</h2>
          <span className="bg-white text-blue-600 font-semibold text-sm px-3 py-1 rounded-full">
            👥 {userCount} online
          </span>
        </div>

        {/* Chat Box */}
        <div
          ref={chatBoxRef}
          className="h-[450px] overflow-y-auto p-4 space-y-2 bg-gray-50"
        >
          {messages.map((msg, index) => (
            <div key={index} className="flex flex-col">
              {msg.system ? (
                <p className="text-center text-gray-400 text-sm italic">
                  {msg.text}
                </p>
              ) : (
                <div
                  className={`flex ${
                    msg.user === username.current
                      ? "justify-end"
                      : "justify-start"
                  }`}
                >
                  <div
                    className={`rounded-2xl px-3 py-2 max-w-[70%] ${
                      msg.user === username.current
                        ? "bg-blue-500 text-white"
                        : "bg-gray-200 text-gray-800"
                    }`}
                  >
                    <p className="text-xs font-semibold opacity-80">
                      {msg.user}
                    </p>
                    <p className="text-sm">{msg.text}</p>
                    <p className="text-[10px] opacity-70 text-right">
                      {msg.time}
                    </p>
                  </div>
                </div>
              )}
            </div>
          ))}

          {typingUsers.length > 0 && (
            <div className="text-sm text-gray-500 italic mt-1">
              {typingUsers.join(", ")} {typingUsers.length > 1 ? "are" : "is"}{" "}
              typing...
            </div>
          )}
        </div>

        {/* Input Box */}
        <div className="flex border-t">
          <input
            type="text"
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              handleTyping();
            }}
            placeholder="Type your message..."
            className="flex-1 px-3 py-2 outline-none text-gray-700"
            onKeyDown={(e) => e.key === "Enter" && sendMessage()}
          />
          <button
            onClick={sendMessage}
            className="bg-blue-600 text-white px-4 hover:bg-blue-700 transition"
          >
            Send
          </button>
        </div>
      </div>
    </div>
    </>
  );
}
