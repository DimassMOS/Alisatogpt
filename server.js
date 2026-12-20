import http from "node:http";

const PORT = process.env.PORT || 10000;
const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
const MODEL = process.env.OPENAI_MODEL || "gpt-6.3-astra";

function aliceResponse(text, sessionState = {}) {
  return {
    version: "1.0",
    response: {
      text: String(text || "Не получилось сформировать ответ. Попробуй ещё раз.").slice(0, 1024),
      end_session: false
    },
    session_state: sessionState
  };
}

const server = http.createServer(async (req, res) => {
  res.setHeader("Content-Type", "application/json; charset=utf-8");

  if (req.method === "GET" && req.url === "/") {
    res.writeHead(200);
    return res.end(JSON.stringify({ status: "ok", service: "Alice-ChatGPT bridge" }));
  }

  if (req.method !== "POST" || req.url !== "/alice") {
    res.writeHead(404);
    return res.end(JSON.stringify({ error: "Not found" }));
  }

  let raw = "";
  req.on("data", chunk => raw += chunk);
  req.on("end", async () => {
    try {
      if (!OPENAI_API_KEY) {
        res.writeHead(500);
        return res.end(JSON.stringify(aliceResponse("На сервере ещё не настроен ключ OpenAI.")));
      }

      const body = JSON.parse(raw || "{}");
      const message = body?.request?.original_utterance?.trim()
        || body?.request?.command?.trim()
        || "";

      if (!message) {
        res.writeHead(200);
        return res.end(JSON.stringify(aliceResponse("Напиши или скажи, что тебя интересует.")));
      }

      const oldState = body.session_state || {};
      const history = Array.isArray(oldState.history) ? oldState.history.slice(-10) : [];

      const input = [
        { role: "system", content: "Ты ChatGPT внутри навыка Яндекс Алисы. Отвечай по-русски, кратко и по делу. Не утверждай, что являешься самой Алисой." },
        ...history,
        { role: "user", content: message }
      ];

      const apiResponse = await fetch("https://api.openai.com/v1/responses", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${OPENAI_API_KEY}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ model: MODEL, input: input })
      });

      const data = await apiResponse.json();
      if (!apiResponse.ok) {
        console.error("OpenAI API error:", data);
        res.writeHead(200);
        return res.end(JSON.stringify(aliceResponse("Ошибка обращения к ChatGPT. Проверь API-ключ и доступ к модели.")));
      }

      const answer = (data.output_text || "").trim() || "Не удалось получить текстовый ответ.";
      const nextHistory = [
        ...history,
        { role: "user", content: message },
        { role: "assistant", content: answer }
      ].slice(-10);

      res.writeHead(200);
      res.end(JSON.stringify(aliceResponse(answer, { history: nextHistory })));
    } catch (error) {
      console.error(error);
      res.writeHead(200);
      res.end(JSON.stringify(aliceResponse("Произошла ошибка. Попробуй повторить запрос.")));
    }
  });
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`Alice-ChatGPT bridge listening on ${PORT}`);
});
