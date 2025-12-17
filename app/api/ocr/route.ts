import type { NextApiRequest, NextApiResponse } from "next";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  const { image } = req.body;

  const response = await fetch(
    "https://api-inference.huggingface.co/models/allenai/olmOCR-2-7B-1025",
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
  res.status(200).json({ text: data?.[0]?.generated_text });
}
