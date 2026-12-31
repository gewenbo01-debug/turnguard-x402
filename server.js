import http from "node:http";
import { PORT } from "./src/config.js";
import { routeRequest } from "./src/router.js";

const server = http.createServer((req, res) => {
  routeRequest(req, res).catch((err) => {
    if (!res.headersSent) {
      res.writeHead(500, { "Content-Type": "application/json; charset=utf-8" });
      res.end(JSON.stringify({ ok: false, error: err?.message || "Internal Server Error" }));
    }
  });
});

server.listen(PORT, () => {
  console.log(`TurnGuard x402 listening on http://localhost:${PORT}`);
});
