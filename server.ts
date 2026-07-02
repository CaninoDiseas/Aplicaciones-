import express from "express";
import path from "path";
import fs from "fs";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "15mb" }));

// Initialize Gemini safely
let ai: GoogleGenAI | null = null;
const initGemini = () => {
  if (!ai) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey && apiKey !== "MY_GEMINI_API_KEY" && apiKey.trim() !== "") {
      ai = new GoogleGenAI({ apiKey });
    }
  }
  return ai;
};

// In-memory multi-device synchronization storage
// Maps RoomID -> { data: any, updatedAt: number }
const syncRooms = new Map<string, { data: any; updatedAt: number }>();

// API Endpoint to push data for synchronization
app.post("/api/sync/push", (req, res) => {
  const { roomId, data } = req.body;
  if (!roomId || !data) {
    res.status(400).json({ error: "Falta roomId o data" });
    return;
  }
  
  syncRooms.set(roomId.toLowerCase().trim(), {
    data,
    updatedAt: Date.now()
  });
  
  res.json({ success: true, message: "Datos sincronizados correctamente." });
});

// API Endpoint to pull data for synchronization
app.get("/api/sync/pull", (req, res) => {
  const roomId = req.query.roomId as string;
  if (!roomId) {
    res.status(400).json({ error: "Falta roomId" });
    return;
  }
  
  const room = syncRooms.get(roomId.toLowerCase().trim());
  if (!room) {
    res.status(404).json({ error: "Sala de sincronización no encontrada" });
    return;
  }
  
  res.json({ data: room.data, updatedAt: room.updatedAt });
});

// API Endpoint to interact with Gemini API
app.post("/api/gemini/generate", async (req, res) => {
  const { prompt, systemInstruction, forceJson } = req.body;
  
  const genAI = initGemini();
  if (!genAI) {
    // Elegant fallback prompt templates so that users can still test the app fully offline
    // or if the API key isn't provided!
    res.status(500).json({ 
      error: "API Key de Gemini no configurada",
      fallback: true
    });
    return;
  }
  
  try {
    const config: any = {};
    if (systemInstruction) {
      config.systemInstruction = systemInstruction;
    }
    if (forceJson) {
      config.responseMimeType = "application/json";
    }
    
    const response = await genAI.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: config
    });
    
    res.json({ text: response.text });
  } catch (error: any) {
    console.error("Error calling Gemini API:", error);
    res.status(500).json({ error: error.message || "Error al generar contenido" });
  }
});

// API Endpoint to fetch and parse Nivel 20 sheets or other external D&D characters
app.post("/api/nivel20/parse", async (req, res) => {
  const { url } = req.body;
  if (!url || typeof url !== "string") {
    res.status(400).json({ error: "Falta la URL del personaje" });
    return;
  }

  try {
    new URL(url);
  } catch (e) {
    res.status(400).json({ error: "La URL proporcionada no es válida" });
    return;
  }

  const genAI = initGemini();
  if (!genAI) {
    res.status(500).json({ 
      error: "API Key de Gemini no configurada en el servidor. Por favor, asocia tu clave API en Ajustes." 
    });
    return;
  }

  try {
    // Fetch character page
    const response = await fetch(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/115.0.0.0 Safari/537.36",
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8",
        "Accept-Language": "es-ES,es;q=0.8,en-US;q=0.5,en;q=0.3"
      }
    });

    if (!response.ok) {
      throw new Error(`Error de conexión con el enlace externo (${response.status} ${response.statusText})`);
    }

    const html = await response.text();
    const cleanedText = html
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
      .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, "")
      .replace(/<svg\b[^<]*(?:(?!<\/svg>)<[^<]*)*<\/svg>/gi, "")
      .replace(/\s+/g, " ")
      .substring(0, 60000)
      .trim();

    // Call Gemini to parse using responseSchema
    const parseResponse = await genAI.models.generateContent({
      model: "gemini-3.5-flash",
      contents: `Extrae de forma precisa todos los campos de la ficha de personaje de D&D 5e a partir del siguiente contenido de texto. Traduce nombres, razas, clases, trasfondo y notas al español para mantener consistencia con la aplicación.

Texto del personaje:
${cleanedText}`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING, description: "Nombre del personaje (ej. Elminster, Bruenor)" },
            race: { type: Type.STRING, description: "Raza del personaje en español (ej. Humano, Elfo de los Bosques, Tiflin)" },
            charClass: { type: Type.STRING, description: "Clase del personaje en español (ej. Mago, Pícaro, Guerrero)" },
            level: { type: Type.INTEGER, description: "Nivel del personaje (número entero)" },
            hp: { type: Type.INTEGER, description: "Puntos de golpe máximos (número entero)" },
            ac: { type: Type.INTEGER, description: "Clase de armadura o CA (número entero)" },
            abilityScores: {
              type: Type.OBJECT,
              properties: {
                str: { type: Type.INTEGER, description: "Fuerza (puntuación base del atributo, ej. 15)" },
                dex: { type: Type.INTEGER, description: "Destreza (puntuación base del atributo, ej. 14)" },
                con: { type: Type.INTEGER, description: "Constitución (puntuación base del atributo, ej. 13)" },
                int: { type: Type.INTEGER, description: "Inteligencia (puntuación base del atributo, ej. 12)" },
                wis: { type: Type.INTEGER, description: "Sabiduría (puntuación base del atributo, ej. 10)" },
                cha: { type: Type.INTEGER, description: "Carisma (puntuación base del atributo, ej. 8)" }
              },
              required: ["str", "dex", "con", "int", "wis", "cha"]
            },
            background: { type: Type.STRING, description: "Trasfondo en español (ej. Héroe del pueblo, Acólito, Noble)" },
            notes: { type: Type.STRING, description: "Resumen breve en español de los rasgos, equipo, conjuros o rasgos de rol destacados" }
          },
          required: ["name", "race", "charClass", "level", "hp", "ac", "abilityScores"]
        }
      }
    });

    const resultText = parseResponse.text;
    if (!resultText) {
      throw new Error("No se pudo extraer ninguna información estruturada de la página con Gemini.");
    }

    const characterData = JSON.parse(resultText);
    res.json({ character: characterData });

  } catch (error: any) {
    console.error("Error al procesar el enlace de personaje:", error);
    res.status(500).json({ error: error.message || "Error interno al procesar el personaje" });
  }
});

// API Endpoint to generate an entire thematic campaign setting, primary quest hook and starting NPCs with Gemini
app.post("/api/campaign/generate", async (req, res) => {
  const { prompt } = req.body;
  if (!prompt || typeof prompt !== "string") {
    res.status(400).json({ error: "Falta la idea o prompt para la campaña" });
    return;
  }

  const genAI = initGemini();
  if (!genAI) {
    // Elegant fallback simulation
    const fallbackCampaign = {
      setting: {
        name: "Valle del Viento Helado (Simulado)",
        description: "Un páramo helado donde la ventisca nunca cesa. Una extraña aurora mágica brilla en el cielo y ha empezado a derretir los glaciares antiguos, revelando ruinas olvidadas.",
        geography: "Montañas escarpadas cubiertas de nieve perpetua, lagos congelados y pequeños asentamientos de madera llamados las Diez Ciudades.",
        atmosphere: "Fría, misteriosa, de supervivencia extrema y aislamiento."
      },
      questHook: {
        title: "El Despertar de la Aurora de Hielo",
        description: "Los glaciares derretidos han revelado la entrada a la tumba del Rey del Invierno. Se rumorea que un amuleto capaz de controlar las tormentas de nieve se encuentra en su interior, pero criaturas de hielo han empezado a atacar las caravanas que pasan cerca.",
        reward: "Un mapa de tierras vírgenes doradas y 500 piezas de oro de cada una de las Diez Ciudades.",
        threat: "Un culto de druidas del hielo que intentan despertar por completo al Rey del Invierno."
      },
      npcs: [
        {
          name: "Hildur Hombrosucios",
          role: "Enana Exploradora / Veterana",
          demeanor: "Ruda y desconfiada, pero sumamente leal una vez que se gana su confianza.",
          secret: "Vio morir a su patrulla entera a manos del culto y busca venganza, pero tiene miedo de volver al glaciar sola."
        },
        {
          name: "Vaelen Hojasusurrante",
          role: "Elfo de los Bosques / Erudito",
          demeanor: "Pensativo, siempre apuntando notas en su pergamino húmedo.",
          secret: "El amuleto de la tormenta le pertenece por derecho de linaje a su familia y desea recuperarlo a toda costa, ocultando su ambición."
        },
        {
          name: "Zora la Calva",
          role: "Tabernera / Informante local",
          demeanor: "Alegre y ruidosa, siempre sabe quién entra y sale de la ciudad.",
          secret: "Recibe sobornos de un contrabandista local que trafica con el hielo mágico que gotea del glaciar."
        }
      ],
      fallback: true
    };
    res.json({ campaign: fallbackCampaign, warning: "API Key de Gemini no configurada, usando campaña generativa simulada de ejemplo." });
    return;
  }

  try {
    const parseResponse = await genAI.models.generateContent({
      model: "gemini-3.5-flash",
      contents: `Crea una campaña de D&D 5e altamente temática y detallada a partir de la siguiente idea o prompt del usuario. Asegúrate de responder estrictamente en español para mantener la consistencia del juego. No omitas detalles narrativos cautivadores y mantén la atmósfera fantástica o de misterio.

Idea del usuario:
"${prompt}"`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            setting: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING, description: "Nombre evocador y original de la región, reino o ambientación." },
                description: { type: Type.STRING, description: "Descripción detallada del entorno, la situación social/política o el misterio principal." },
                geography: { type: Type.STRING, description: "Descripción física de la geografía, clima, biomas notables y lugares clave." },
                atmosphere: { type: Type.STRING, description: "Atmósfera o tono general de la ambientación (ej. Gótico, fantasía heróica, misterio detectivesco, supervivencia)." }
              },
              required: ["name", "description", "geography", "atmosphere"]
            },
            questHook: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING, description: "Título llamativo y aventurero para la misión o gancho inicial." },
                description: { type: Type.STRING, description: "Descripción de la misión, el catalizador que junta a los aventureros y qué deben resolver." },
                reward: { type: Type.STRING, description: "Recompensas prometidas, riqueza, favores políticos o reliquias antiguas." },
                threat: { type: Type.STRING, description: "La amenaza principal de la misión (antagonistas, monstruos, desastres inminentes o maldiciones)." }
              },
              required: ["title", "description", "reward", "threat"]
            },
            npcs: {
              type: Type.ARRAY,
              description: "Una lista de al menos 3 personajes no jugadores (PNJ) iniciales clave en la ambientación.",
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING, description: "Nombre completo y evocador del PNJ." },
                  role: { type: Type.STRING, description: "Raza y profesión/rol del PNJ (ej. Humano Paladín, Elfo Alquimista)." },
                  demeanor: { type: Type.STRING, description: "Personalidad, modales, forma de hablar y cómo trata a los extraños." },
                  secret: { type: Type.STRING, description: "Secreto oculto, motivación profunda, miedo o agenda personal del PNJ." }
                },
                required: ["name", "role", "demeanor", "secret"]
              }
            }
          },
          required: ["setting", "questHook", "npcs"]
        }
      }
    });

    const resultText = parseResponse.text;
    if (!resultText) {
      throw new Error("No se pudo extraer ninguna campaña estructurada de Gemini.");
    }

    const campaignData = JSON.parse(resultText);
    res.json({ campaign: campaignData });

  } catch (error: any) {
    console.error("Error al generar la campaña:", error);
    res.status(500).json({ error: error.message || "Error interno al generar la campaña temática" });
  }
});

// API Endpoint to generate images via Gemini API
app.post("/api/gemini/generate-image", async (req, res) => {
  const { prompt } = req.body;
  if (!prompt) {
    res.status(400).json({ error: "Falta el prompt para generar la imagen" });
    return;
  }

  const genAI = initGemini();
  if (!genAI) {
    // Graceful fallback to seed images if API key is not configured
    const fallbackUrl = `https://picsum.photos/seed/${encodeURIComponent(prompt)}/512/512`;
    res.json({ imageUrl: fallbackUrl, fallback: true, warning: "API Key de Gemini no configurada, usando imagen generativa simulada." });
    return;
  }

  try {
    const response = await genAI.models.generateContent({
      model: "gemini-3.1-flash-lite-image",
      contents: prompt,
      config: {
        imageConfig: {
          aspectRatio: "1:1"
        }
      }
    });

    let imageUrl: string | null = null;
    const candidates = response.candidates;
    if (candidates && candidates.length > 0 && candidates[0].content && candidates[0].content.parts) {
      for (const part of candidates[0].content.parts) {
        if (part.inlineData) {
          const base64EncodeString = part.inlineData.data;
          imageUrl = `data:image/png;base64,${base64EncodeString}`;
          break;
        }
      }
    }

    if (imageUrl) {
      res.json({ imageUrl });
    } else {
      // If no inlineData, use fallback but report warning
      const fallbackUrl = `https://picsum.photos/seed/${encodeURIComponent(prompt)}/512/512`;
      res.json({ imageUrl: fallbackUrl, fallback: true, warning: "Respuesta de Gemini no contuvo datos de imagen, usando imagen simulada." });
    }
  } catch (error: any) {
    console.error("Error generating image via Gemini:", error);
    // Gracefully fallback to seed image so that user flow never breaks
    const fallbackUrl = `https://picsum.photos/seed/${encodeURIComponent(prompt)}/512/512`;
    res.json({ imageUrl: fallbackUrl, fallback: true, warning: `Error de API: ${error.message || error}. Usando imagen simulada.` });
  }
});

// Vite middleware and routing
async function setupVite() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }
}

setupVite().then(() => {
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
});
export default app;
