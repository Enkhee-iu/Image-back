import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import OpenAI from "openai";
import { InferenceClient } from "@huggingface/inference";

dotenv.config();

const app = express();
const PORT = 999;

app.use(cors());
app.use(express.json({ limit: "10mb" }));

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});
const client = new InferenceClient(process.env.HF_TOKEN);

/* ---------------- IMAGE CAPTION ---------------- */
app.post("/caption", async (req, res) => {
  const { image } = req.body;

  try {
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-4.1-mini",
        input: [
          {
            role: "user",
            content: [
              { type: "input_text", text: "Describe this image briefly." },
              { type: "input_image", image_url: image },
            ],
          },
        ],
      }),
    });

    const data = await response.json();
    const output = data.output_text || data.output?.[0]?.content?.[0]?.text;

    if (!output) {
      return res.status(500).json({ error: "Invalid response from OpenAI" });
    }

    res.json({ caption: output });
  } catch (err) {
    console.error("CAPTION ERROR 👉", err);
    res.status(500).json({ error: "Image caption failed" });
  }
});

/* ---------------- INGREDIENTS ---------------- */
app.post("/ingredients", async (req, res) => {
  const { text } = req.body;

  try {
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-4.1-mini",
        input: [
          {
            role: "system",
            content: [
              {
                type: "input_text",
                text: "You are a food expert. List common ingredients as bullet points only.",
              },
            ],
          },
          {
            role: "user",
            content: [{ type: "input_text", text }],
          },
        ],
      }),
    });

    const data = await response.json();
    const output = data.output_text || data.output?.[0]?.content?.[0]?.text;

    res.json({ ingredients: output });
  } catch (err) {
    console.error("INGREDIENT ERROR 👉", err);
    res.status(500).json({ error: "Ingredient recognition failed" });
  }
});

/* ---------------- CHAT ---------------- */
app.post("/chat", async (req, res) => {
  try {
    const { messages } = req.body;

    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-4.1-mini",
        input: messages.map((m) => ({
          role: m.role === "ai" ? "assistant" : "user",
          content: m.text, // ✅ ЭНЭ ЧУХАЛ
        })),
      }),
    });

    const data = await response.json();
    console.log("OPENAI CHAT RAW 👉", JSON.stringify(data, null, 2));

    const reply = data.output_text || data.output?.[0]?.content?.[0]?.text;

    if (!reply) {
      return res.status(500).json({ error: "AI returned no message" });
    }

    res.json({ reply });
  } catch (err) {
    console.error("CHAT ERROR 👉", err);
    res.status(500).json({ error: "Chat failed" });
  }
});

/* ---------------- IMAGE CREATE (TEXT → IMAGE) ---------------- */
app.post("/image-create", async (req, res) => {
  try {
    const { prompt } = req.body;

    if (!prompt) {
      return res.status(400).json({ message: "Prompt is required" });
    }

    const imageBlob = await client.textToImage({
      model: "black-forest-labs/FLUX.1-schnell",
      inputs: prompt,
    });

    // Blob → base64
    const buffer = Buffer.from(await imageBlob.arrayBuffer());
    const base64 = buffer.toString("base64");

    res.json({
      image: `data:image/png;base64,${base64}`,
    });
  } catch (err) {
    console.error("HF SDK IMAGE ERROR 👉", err);
    res.status(500).json({
      message: err?.message || "Image generation failed",
    });
  }
});

/* ---------------- START SERVER ---------------- */
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});
