import fs from "fs";
import path from "path";
import express from "express";
import cors from "cors";
import fetch from "node-fetch";
import dotenv from "dotenv";
import { fileURLToPath } from "url";

// Necesario para obtener rutas reales en ES Modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Cargar el archivo system-prompt.txt
const systemPrompt = fs.readFileSync(
  path.join(__dirname, "system-prompt.txt"),
  "utf8"
);

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

// Ruta principal del bot
app.post("/api/chat", async (req, res) => {
  try {
    const userMessage = req.body.message;

    if (!userMessage) {
      return res.status(400).json({
        reply: "⚠ Error: No enviaste ningún mensaje."
      });
    }

    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${process.env.OPENROUTER_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "kwaipilot/kat-coder-pro:free",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userMessage }
        ],
        temperature: 0.7,
        max_tokens: 4096
      })
    });

    const data = await response.json();

    console.log("Respuesta OpenRouter:", JSON.stringify(data, null, 2));

    // -------------------------------
    // LIMPIEZA DE RESPUESTA DEFINITIVA
    // -------------------------------
    let replyText = "Sin respuesta de la IA";

    if (data?.choices?.[0]?.message?.content) {
      replyText = data.choices[0].message.content;
    }
    else if (typeof data?.error === "object") {
      replyText = JSON.stringify(data.error, null, 2);
    }
    else if (data?.error) {
      replyText = data.error;
    }

    return res.json({ reply: replyText });

  } catch (error) {
    console.error("Error en backend:", error);

    return res.status(500).json({
      reply: "⚠ Error interno en el servidor."
    });
  }
});

// Puerto Render
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Servidor backend corriendo en puerto ${PORT}`);

});
