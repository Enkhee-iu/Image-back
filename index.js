import express from "express";
import dotenv from "dotenv";
import cors from "cors";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json({ limit: "10mb" }));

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
              {
                type: "input_image",
                image_url: image,
              },
            ],
          },
        ],
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      console.error("OPENAI RAW ERROR 👉", data);
      return res.status(500).json({
        error: data?.error?.message || "OpenAI request failed",
      });
    }

    const output = data.output_text || data.output?.[0]?.content?.[0]?.text;

    if (!output) {
      console.error("OPENAI INVALID RESPONSE 👉", data);
      return res.status(500).json({
        error: "Invalid response from OpenAI",
      });
    }

    res.json({ caption: output });
  } catch (err) {
    console.error("OPENAI CAPTION ERROR 👉", err);
    res.status(500).json({ error: "Image caption failed" });
  }
});

app.post("/ingredients", async (req, res) => {
  console.log("INGREDIENT REQ 👉", req.body);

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
                type: "input_text", // ✅ ЗӨВ
                text: "You are a food expert. Given a food name or description, list common ingredients as bullet points only.",
              },
            ],
          },
          {
            role: "user",
            content: [
              {
                type: "input_text", // ✅ ЗӨВ
                text,
              },
            ],
          },
        ],
      }),
    });

    const data = await response.json();
    console.log("OPENAI INGREDIENT RES 👉", data);

    const output =
      data.output_text || data.output?.[0]?.content?.[0]?.text || "";

    res.json({ ingredients: output });
  } catch (err) {
    console.error("INGREDIENT ERROR 👉", err);
    res.status(500).json({ error: "Ingredient recognition failed" });
  }
});

app.post("/chat", async (req, res) => {
  const { messages } = req.body;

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
                type: "output_text",
                text: "You are a helpful AI chat assistant.",
              },
            ],
          },
          ...messages.map((m) => ({
            role: m.role === "ai" ? "assistant" : "user",
            content: [{ type: "output_text", text: m.text }],
          })),
        ],
      }),
    });

    const data = await response.json();

    const output = data.output_text || data.output?.[0]?.content?.[0]?.text;

    if (!output) {
      return res.status(500).json({ error: "Invalid AI response" });
    }

    res.json({ reply: output });
  } catch (err) {
    console.error("CHAT ERROR 👉", err);
    res.status(500).json({ error: "Chat failed" });
  }
});

app.listen(999, () => {
  console.log("✅ Server running on http://localhost:999");
});
