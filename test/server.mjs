// Stands in for a blog and for GenMagic, so the action is tested without a key and without paying for a video.
import { createServer } from "node:http";

const at = "http://127.0.0.1:8787";
const items = [2, 1].map((n) => `<item><title>Post ${n}</title><link>https://blog.example/${n}</link><guid>${n}</guid><description>Fact ${n}.</description></item>`).join("");
createServer((request, response) => {
  let body = "";
  request.on("data", (part) => (body += part)).on("end", () => {
    if (request.url === "/feed.xml") return response.end(`<rss><channel>${items}</channel></rss>`);
    if (request.url === "/short.mp4") return response.end("film");
    response.setHeader("Content-Type", "application/json");
    if (request.method === "POST" && JSON.parse(body).estimate_only) return response.end(JSON.stringify({ object: "short.estimate", estimated_cost_cents: 140 }));
    response.end(JSON.stringify({ id: "s1", status: "completed", title: "A short | with a bar", url: `${at}/short.mp4`, cost_cents: 138 }));
  });
}).listen(8787, "127.0.0.1", () => console.log(`listening on ${at}`));
