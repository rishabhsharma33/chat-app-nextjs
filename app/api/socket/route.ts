import { NextRequest } from "next/server";
import { WebSocketServer } from "ws";

let wss: WebSocketServer | null = null;

export const GET = async (req: NextRequest) => {
  if (!wss) {
    wss = new WebSocketServer({ port: 8080 });
    console.log("✅ WebSocket server running at ws://localhost:8080");

    // Broadcast user count
    const broadcastUserCount = () => {
      const count = wss?.clients.size || 0;
      const countMsg = JSON.stringify({
        type: "userCount",
        count,
      });

      wss?.clients.forEach((client) => {
        if (client.readyState === 1) client.send(countMsg);
      });
    };

    wss.on("connection", (ws) => {
      console.log("🟢 New client connected");
      broadcastUserCount();

      ws.on("message", (msg) => {
        try {
          const parsed = JSON.parse(msg.toString());

          // Handle typing messages
          if (parsed.type === "typing") {
            // Broadcast typing event to all other clients except sender
            wss?.clients.forEach((client) => {
              if (client !== ws && client.readyState === 1) {
                client.send(JSON.stringify({
                  type: "typing",
                  user: parsed.user,
                }));
              }
            });
            return; // Don't broadcast as a normal chat message
          }

          // Handle normal chat messages
          const broadcastMsg = JSON.stringify({
            user: parsed.user || "",
            text: parsed.text,
            time: parsed.time || new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
            system: parsed.system || false,
            type: "message",
          });

          wss?.clients.forEach((client) => {
            if (client.readyState === ws.OPEN) client.send(broadcastMsg);
          });

        } catch (e) {
          console.error("Invalid message:", e);
        }
      });

      ws.on("close", () => {
        console.log("🔴 Client disconnected");
        broadcastUserCount();
      });
    });
  }

  return new Response("WebSocket server active");
};
