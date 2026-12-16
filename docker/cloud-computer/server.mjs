import http from "node:http";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);
const PORT = 7070;
const SESSION_TOKEN = process.env.KOLLITE_COMPUTER_TOKEN || "";

const server = http.createServer(async (req, res) => {
  if (req.method === "GET" && req.url === "/health") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ status: "ok", display: process.env.DISPLAY || ":99" }));
    return;
  }

  if (req.method === "POST" && req.url === "/action") {
    if (SESSION_TOKEN && req.headers["x-kollite-computer-token"] !== SESSION_TOKEN) {
      res.writeHead(401, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: "Unauthorized internal control request" }));
      return;
    }

    let body = "";
    req.on("data", (chunk) => (body += chunk));
    req.on("end", async () => {
      try {
        const action = JSON.parse(body);
        if (action.type === "click") {
          const x = Math.round(action.x * 1280);
          const y = Math.round(action.y * 800);
          await execFileAsync("xdotool", ["mousemove", String(x), String(y), "click", "1"]);
        } else if (action.type === "type" && typeof action.text === "string") {
          await execFileAsync("xdotool", ["type", "--delay", "20", action.text]);
        }
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ executed: true }));
      } catch (err) {
        res.writeHead(500, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: String(err) }));
      }
    });
    return;
  }

  res.writeHead(404);
  res.end();
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`[KOLLITE Cloud Computer] Control API listening on :${PORT}`);
});
