import express from "express";
import dotenv from "dotenv";
import cors from "cors";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json({ limit: "10mb" }));

// ✅ OCR ROUTE
app.post("/ocr", async (req, res) => {
  const { image } = req.body;

  try {
    const response = await fetch(
      "https://router.huggingface.co/hf-inference/models/allenai/olmOCR-2-7B-1025",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.HF_TOKEN}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ inputs: image }),
      }
    );

    const data = await response.json();
    console.log("HF RESPONSE 👉", data);

    res.json({
      text: data?.[0]?.generated_text || "No text detected",
    });
  } catch (error) {
    console.error("OCR ERROR 👉", error);
    res.status(500).json({ error: "OCR failed" });
  }
});

// ✅ SERVER LISTEN — ЗААВАЛ ГАДНА БАЙРЛАНА
app.listen(999, () => {
  console.log("✅ OCR server running on http://localhost:999");
});
