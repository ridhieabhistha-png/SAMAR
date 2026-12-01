
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const multer = require("multer");
const pdfParse = require("pdf-parse");
const mammoth = require("mammoth");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors({
  origin: process.env.FRONTEND_URL || "http://localhost:5173"
}));

app.use(express.json({ limit: "15mb" }));

// DOCUMENT UPLOAD CONFIGURATION

const uploadDirectory = path.join(__dirname, "uploads");

if (!fs.existsSync(uploadDirectory)) {
  fs.mkdirSync(uploadDirectory, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, callback) => {
    callback(null, uploadDirectory);
  },

  filename: (req, file, callback) => {
    const safeName = `${Date.now()}-${file.originalname.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
    callback(null, safeName);
  }
});

const upload = multer({
  storage,
  limits: {
    fileSize: 10 * 1024 * 1024
  },
  fileFilter: (req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();

    const allowed = [".pdf", ".docx", ".txt"];

    if (!allowed.includes(extension)) {
      return callback(
        new Error("Only PDF, DOCX and TXT files are supported.")
      );
    }

    callback(null, true);
  }
});

// LOCAL OLLAMA CONNECTION

async function askOllama(message) {
  const response = await fetch(
    "http://127.0.0.1:11434/api/chat",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "qwen2.5:1.5b",
        messages: [
          {
            role: "user",
            content: message
          }
        ],
        stream: false
      })
    }
  );

  if (!response.ok) {
    throw new Error(await response.text());
  }

  const data = await response.json();

  return data.message.content;
}

// ONLINE GEMINI CONNECTION

async function askGemini(message) {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    throw new Error("Gemini API key is missing.");
  }

  const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey
      },
      body: JSON.stringify({
        contents: [
          {
            role: "user",
            parts: [
              {
                text: message
              }
            ]
          }
        ]
      })
    }
  );

  const data = await response.json();

  if (!response.ok) {
    console.error("Gemini API Error:", data);
    throw new Error(
      data.error?.message || "Gemini API request failed."
    );
  }

  const reply = data.candidates?.[0]?.content?.parts
    ?.map((part) => part.text || "")
    .join("")
    .trim();

  if (!reply) {
    throw new Error("Gemini returned an empty response.");
  }

  return reply;
}

// SELECT AI PROVIDER

async function askAI(message) {
  const provider = (
    process.env.AI_PROVIDER || "ollama"
  ).toLowerCase();

  if (provider === "gemini") {
    return askGemini(message);
  }

  if (provider === "ollama") {
    return askOllama(message);
  }

  throw new Error("Unsupported AI provider.");
}

// DOCUMENT TEXT EXTRACTION

async function extractText(filePath, extension) {
  if (extension === ".txt") {
    return fs.readFileSync(filePath, "utf8");
  }

  if (extension === ".pdf") {
    const buffer = fs.readFileSync(filePath);
    const data = await pdfParse(buffer);
    return data.text;
  }

  if (extension === ".docx") {
    const result = await mammoth.extractRawText({
      path: filePath
    });

    return result.value;
  }

  throw new Error("Unsupported document format.");
}

// HOME ROUTE

app.get("/", (req, res) => {
  res.send("SAMAR AI Backend is running.");
});

// AI CHAT ROUTE

app.post("/api/chat", async (req, res) => {
  try {
    const { message } = req.body;

    if (!message || typeof message !== "string" || !message.trim()) {
      return res.status(400).json({
        error: "Message cannot be empty."
      });
    }

    const reply = await askAI(message);

    res.json({ reply });

  } catch (error) {
    console.error("AI Server Error:", error);

    res.status(500).json({
      error: "Could not generate an AI response. Check the backend terminal."
    });
  }
});

// DOCUMENT UPLOAD AND TEXT EXTRACTION

app.post(
  "/api/documents/extract",
  upload.single("document"),
  async (req, res) => {
    let filePath;

    try {
      if (!req.file) {
        return res.status(400).json({
          error: "Please upload a document."
        });
      }

      filePath = req.file.path;

      const extension = path.extname(
        req.file.originalname
      ).toLowerCase();

      const text = await extractText(filePath, extension);

      if (!text || !text.trim()) {
        return res.status(400).json({
          error: "No readable text was found in this document. Scanned PDFs are not supported yet."
        });
      }

      res.json({
        filename: req.file.originalname,
        text: text.trim()
      });

    } catch (error) {
      console.error("Document Extraction Error:", error);

      res.status(500).json({
        error: "Could not extract text from this document."
      });

    } finally {
      if (filePath && fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }
  }
);

// FLASHCARD GENERATION

app.post("/api/flashcards/generate", async (req, res) => {
  try {
    const { text, numberOfCards = 10 } = req.body;

    if (!text || typeof text !== "string" || !text.trim()) {
      return res.status(400).json({
        error: "Please provide some study material."
      });
    }

    const count = Math.min(
      30,
      Math.max(1, Number(numberOfCards) || 10)
    );

    const prompt = `
You are SAMAR AI, an academic flashcard generator.

Create ${count} useful flashcards from the study material below.

Rules:
1. Use only information supported by the material.
2. Focus on important definitions, concepts, principles and facts.
3. Each question must test one clear idea.
4. Answers must be concise but informative.
5. Avoid duplicate questions.
6. Do not invent information.

Return ONLY valid JSON in this exact format:

{
  "cards": [
    {
      "question": "Question here",
      "answer": "Answer here"
    }
  ]
}

STUDY MATERIAL:

${text.slice(0, 20000)}
`;

    const reply = await askAI(prompt);

    const cleanedReply = reply
      .replace(/```json/gi, "")
      .replace(/```/g, "")
      .trim();

    const parsed = JSON.parse(cleanedReply);

    if (!parsed || !Array.isArray(parsed.cards)) {
      throw new Error("Invalid flashcard format returned by AI.");
    }

    const cards = parsed.cards
      .filter((card) => {
        return (
          typeof card.question === "string" &&
          typeof card.answer === "string" &&
          card.question.trim() &&
          card.answer.trim()
        );
      })
      .map((card, index) => ({
        id: `${Date.now()}-${index}`,
        question: card.question.trim(),
        answer: card.answer.trim(),
        correctCount: 0,
        incorrectCount: 0,
        consecutiveCorrect: 0,
        nextReview: new Date().toISOString().slice(0, 10)
      }));

    if (cards.length === 0) {
      throw new Error("AI did not generate any valid flashcards.");
    }

    res.json({ cards });

  } catch (error) {
    console.error("Flashcard Generation Error:", error);

    res.status(500).json({
      error: "Could not generate flashcards. Check the backend terminal."
    });
  }
});

// ERROR HANDLER

app.use((error, req, res, next) => {
  console.error("Server Error:", error);

  res.status(400).json({
    error: error.message || "Something went wrong."
  });
});

// START SERVER

app.listen(PORT, () => {
  console.log(
    `SAMAR AI Backend running on port ${PORT}`
  );

  console.log(
    `AI Provider: ${(process.env.AI_PROVIDER || "ollama").toUpperCase()}`
  );
});
