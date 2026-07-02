/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { Story, Adventure, NPC } from "../types";
import { 
  Sparkles, Globe, MapPin, Compass, Skull, ShieldAlert, CheckCircle, 
  HelpCircle, UserPlus, FilePlus, ChevronRight, Loader2, ArrowRight,
  BookOpen, Heart, Landmark, HelpCircle as HelpIcon, Users, MessageSquare
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface AICampaignGeneratorProps {
  onSaveStory: (story: Story) => void;
  onSaveAdventure: (adv: Adventure) => void;
  onSaveNPC: (npc: NPC) => void;
}

interface GeneratedCampaign {
  setting: {
    name: string;
    description: string;
    geography: string;
    atmosphere: string;
  };
  questHook: {
    title: string;
    description: string;
    reward: string;
    threat: string;
  };
  npcs: Array<{
    name: string;
    role: string;
    demeanor: string;
    secret: string;
  }>;
}

const PRESETS = [
  {
    title: "Reino Coral & Kraken",
    prompt: "Un reino submarino de elfos acuáticos donde los corales mágicos mueren lentamente y un Kraken de vapor antiguo despierta en las profundidades abisales."
  },
  {
    title: "Oasis Flotantes",
    prompt: "Un desierto infinito de arena de cristal donde los oasis flotan en el cielo y las tormentas de arena borran los recuerdos de quienes las atraviesan."
  },
  {
    title: "Metrópolis Gótica Flotante",
    prompt: "Un misterio gótico y conspiración criminal dentro de una metrópolis colosal suspendida de un super-dirigible que nunca aterriza."
  },
  {
    title: "Druidas Tecnomantes",
    prompt: "Una isla selvática prehistórica donde dinosaurios colosales son entrenados por una orden de druidas tecnomantes que protegen un meteorito de antimateria."
  }
];

export default function AICampaignGenerator({
  onSaveStory,
  onSaveAdventure,
  onSaveNPC
}: AICampaignGeneratorProps) {
  const [prompt, setPrompt] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [campaign, setCampaign] = useState<GeneratedCampaign | null>(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [warningMsg, setWarningMsg] = useState("");

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) {
      setErrorMsg("Por favor, introduce una idea o selecciona un preset para inspirar la campaña.");
      return;
    }

    setIsLoading(true);
    setErrorMsg("");
    setSuccessMsg("");
    setWarningMsg("");
    setCampaign(null);

    try {
      const res = await fetch("/api/campaign/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: prompt.trim() })
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || "Error al conectar con el servidor de IA.");
      }

      const data = await res.json();
      if (data.campaign) {
        setCampaign(data.campaign);
        if (data.warning) {
          setWarningMsg(data.warning);
        }
      } else {
        throw new Error("No se devolvió un formato de campaña válido.");
      }
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || "Error al procesar la campaña con Gemini. Inténtalo de nuevo.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleImportToDatabase = () => {
    if (!campaign) return;

    try {
      const storyId = `ai_story_${Date.now()}`;
      
      // 1. Save Story (Setting metadata)
      const newStory: Story = {
        id: storyId,
        title: campaign.setting.name,
        summary: `Ambientación: ${campaign.setting.description}\n\nGeografía: ${campaign.setting.geography}\n\nAtmósfera: ${campaign.setting.atmosphere}`,
        progressPercent: 0,
        status: "Activa",
        events: [
          {
            id: `ai_evt_${Date.now()}`,
            timestamp: Date.now(),
            title: "Inicio de Campaña AI",
            choices: "Los aventureros se reúnen para atender el llamado de auxilio.",
            aiResponse: `¡Campaña iniciada en ${campaign.setting.name}! El gancho principal: "${campaign.questHook.title}" ya está activo. Amenaza identificada: ${campaign.questHook.threat}.`
          }
        ],
        createdAt: Date.now(),
        updatedAt: Date.now()
      };
      onSaveStory(newStory);

      // 2. Save Adventure
      const newAdventure: Adventure = {
        id: `ai_adv_${Date.now()}`,
        title: campaign.questHook.title,
        centralConflict: campaign.questHook.description,
        hooksAndMotivations: "Catalizador inicial sugerido por la IA para el grupo de aventureros.",
        tensionEscalation: `Amenaza principal: ${campaign.questHook.threat}`,
        objectivesAndValues: `Recompensa prometida: ${campaign.questHook.reward}`,
        environmentRegion: campaign.setting.geography,
        narrativeTone: campaign.setting.atmosphere,
        levelRange: "Nivel 1-3",
        dungeonComplexity: "Media",
        roomCount: 6,
        enemyCount: 10,
        storyId: storyId,
        createdAt: Date.now()
      };
      onSaveAdventure(newAdventure);

      // 3. Save NPCs
      campaign.npcs.forEach((npc, index) => {
        const newNpc: NPC = {
          id: `ai_npc_${Date.now()}_${index}`,
          name: npc.name,
          race: npc.role.split(" / ")[0] || "Desconocida",
          roleOccupation: npc.role,
          initialDisposition: "Neutral",
          storyWeight: "Principal",
          description: `Personalidad: ${npc.demeanor}\n\nSecreto / Motivación: ${npc.secret}`,
          storyId: storyId,
          createdAt: Date.now()
        };
        onSaveNPC(newNpc);
      });

      setSuccessMsg(`¡Campaña "${campaign.setting.name}" importada con éxito! Se ha creado una Historia de Campaña activa, un Gancho de Aventura y ${campaign.npcs.length} NPCs en tu base de datos.`);
    } catch (err) {
      console.error(err);
      setErrorMsg("Ocurrió un error al importar los datos a la base de datos.");
    }
  };

  return (
    <div className="space-y-8 max-w-5xl mx-auto px-4 py-6">
      
      {/* Header Banner */}
      <div className="border-b border-[#333] pb-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-serif font-bold text-white flex items-center gap-2">
            <Sparkles className="text-[#D4AF37] w-7 h-7" />
            Generador de Campañas por IA
          </h2>
          <p className="text-sm text-[#AAA] mt-1">
            Utiliza la IA de Gemini para esbozar mundos fantásticos con ganchos de aventura apasionantes e intrigantes PNJs listos para jugar.
          </p>
        </div>
      </div>

      {/* Notifications */}
      {successMsg && (
        <div className="bg-emerald-950/20 border border-emerald-900/50 text-emerald-400 p-4 rounded text-sm flex items-center space-x-2">
          <CheckCircle className="w-5 h-5 text-emerald-500 flex-shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="bg-red-950/20 border border-red-900/50 text-red-400 p-4 rounded text-sm flex items-center space-x-2">
          <ShieldAlert className="w-5 h-5 text-red-500 flex-shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {warningMsg && (
        <div className="bg-amber-950/20 border border-amber-900/50 text-amber-400 p-4 rounded text-xs leading-relaxed font-mono">
          <span>⚠️ {warningMsg}</span>
        </div>
      )}

      {/* Inputs & Preset Selector Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Prompt Input Form */}
        <div className="lg:col-span-2 bg-[#1A1A1A] p-5 rounded border border-[#333] space-y-4">
          <form onSubmit={handleGenerate} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-[#888] uppercase tracking-wider mb-2 flex items-center justify-between">
                <span>¿Cuál es la idea de tu campaña?</span>
                <span className="text-[10px] text-[#D4AF37] font-semibold font-mono">Gemini 3.5 Flash</span>
              </label>
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Ej. Un pueblo maldito rodeado por un bosque de cristal donde los aldeanos se convierten lentamente en estatuas al anochecer..."
                rows={4}
                className="w-full bg-[#0F0F0F] border border-[#333] rounded p-3 text-sm text-[#E0E0E0] outline-none focus:border-[#D4AF37] placeholder-[#555] resize-none leading-relaxed"
                disabled={isLoading}
              />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-[#D4AF37] hover:bg-[#b08e28] text-black font-bold py-3 px-4 rounded text-sm transition flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer active:scale-95"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Esculpiendo Crónicas de Campaña...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Generar Campaña Temática Completa</span>
                </>
              )}
            </button>
          </form>
        </div>

        {/* Presets Grid */}
        <div className="bg-[#1A1A1A] p-5 rounded border border-[#333] space-y-3.5 flex flex-col justify-between">
          <div>
            <h3 className="text-xs font-bold text-[#888] uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
              <Compass className="w-4 h-4 text-[#D4AF37]" />
              Semillas de Inspiración
            </h3>
            <p className="text-[11px] text-[#888] leading-normal mb-3">
              Pulsa en cualquiera de estas ideas prefabricadas para rellenar el prompt de inmediato y descubrir qué te depara el destino.
            </p>
          </div>
          
          <div className="grid grid-cols-1 gap-2 flex-1">
            {PRESETS.map((preset, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setPrompt(preset.prompt)}
                disabled={isLoading}
                className="text-left bg-[#0F0F0F] hover:bg-[#222] border border-[#222] hover:border-[#444] rounded p-2.5 transition text-xs flex flex-col justify-center space-y-1 group disabled:opacity-50 cursor-pointer"
              >
                <span className="font-bold text-white group-hover:text-[#D4AF37] flex items-center gap-1">
                  {preset.title}
                  <ChevronRight className="w-3 h-3 text-[#555] group-hover:text-[#D4AF37] transition-transform group-hover:translate-x-0.5" />
                </span>
                <span className="text-[10px] text-[#666] line-clamp-1">{preset.prompt}</span>
              </button>
            ))}
          </div>
        </div>

      </div>

      {/* Generated Content Presentation */}
      <AnimatePresence mode="wait">
        {isLoading && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="bg-[#1A1A1A] p-12 rounded border border-[#333] flex flex-col items-center justify-center space-y-4 text-center"
          >
            <div className="relative flex items-center justify-center">
              <div className="w-16 h-16 border-4 border-t-[#D4AF37] border-r-transparent border-b-transparent border-l-transparent rounded-full animate-spin absolute" />
              <div className="w-12 h-12 border-4 border-b-emerald-500 border-t-transparent border-r-transparent border-l-transparent rounded-full animate-spin absolute" />
              <Sparkles className="w-6 h-6 text-[#D4AF37] animate-pulse" />
            </div>
            <div className="space-y-1 pt-2">
              <h4 className="font-serif text-lg font-bold text-white">Consultando el Oráculo...</h4>
              <p className="text-xs text-[#888] max-w-sm">
                Gemini está redactando la geografía, el gancho central del conflicto y los secretos oscuros de los lugareños. Por favor, espera.
              </p>
            </div>
          </motion.div>
        )}

        {campaign && !isLoading && (
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            className="space-y-6"
          >
            {/* Call to action: Save / Import campaign */}
            <div className="bg-[#242118] border border-[#D4AF37]/40 p-4 rounded flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h4 className="text-sm font-bold text-[#D4AF37] flex items-center gap-1.5 font-serif">
                  <BookOpen className="w-4 h-4 text-[#D4AF37]" />
                  ¿Te gusta esta aventura?
                </h4>
                <p className="text-[11px] text-[#AAA] mt-0.5">
                  Puedes guardarla automáticamente como la historia activa, con su respectiva misión y los PNJs importados en tus listas.
                </p>
              </div>
              <button
                onClick={handleImportToDatabase}
                className="bg-[#D4AF37] hover:bg-[#b08e28] text-black font-bold py-2 px-4 rounded text-xs flex items-center justify-center gap-1.5 transition active:scale-95 cursor-pointer self-start sm:self-center"
              >
                <FilePlus className="w-4 h-4" />
                <span>Importar a mi Campaña Activa</span>
              </button>
            </div>

            {/* Campaign Setting & Quest Hook Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* Setting Column */}
              <div className="bg-[#1A1A1A] p-6 rounded border border-[#333] space-y-4">
                <div className="flex items-center justify-between border-b border-[#333] pb-2.5">
                  <div className="flex items-center gap-2">
                    <Globe className="w-5 h-5 text-[#D4AF37]" />
                    <h3 className="font-serif font-bold text-white text-md">Ambientación y Mundo</h3>
                  </div>
                  <span className="text-[10px] bg-[#2A2A2A] border border-[#444] px-2 py-0.5 rounded text-[#D4AF37] font-semibold uppercase tracking-wider">
                    {campaign.setting.atmosphere}
                  </span>
                </div>

                <div className="space-y-3.5 text-xs text-[#E0E0E0] leading-relaxed">
                  <div>
                    <h4 className="font-bold text-[#888] text-[10px] uppercase tracking-wider mb-1">Nombre del Lugar</h4>
                    <p className="text-sm font-bold text-[#D4AF37] font-serif">{campaign.setting.name}</p>
                  </div>

                  <div>
                    <h4 className="font-bold text-[#888] text-[10px] uppercase tracking-wider mb-1">Descripción</h4>
                    <p className="text-[#CCC] bg-[#0F0F0F] p-3 rounded border border-[#222]">{campaign.setting.description}</p>
                  </div>

                  <div>
                    <h4 className="font-bold text-[#888] text-[10px] uppercase tracking-wider mb-1">Geografía y Clave Físicos</h4>
                    <p className="text-[#CCC]">{campaign.setting.geography}</p>
                  </div>
                </div>
              </div>

              {/* Quest Hook Column */}
              <div className="bg-[#1A1A1A] p-6 rounded border border-[#333] space-y-4">
                <div className="flex items-center justify-between border-b border-[#333] pb-2.5">
                  <div className="flex items-center gap-2">
                    <Compass className="w-5 h-5 text-emerald-400" />
                    <h3 className="font-serif font-bold text-white text-md">Misión Principal</h3>
                  </div>
                  <span className="text-[10px] bg-red-950/20 border border-red-900/50 px-2 py-0.5 rounded text-red-400 font-semibold uppercase tracking-wider flex items-center gap-1">
                    <Skull className="w-3 h-3 text-red-400" />
                    {campaign.questHook.title ? "Amenaza Activa" : "Misión"}
                  </span>
                </div>

                <div className="space-y-3.5 text-xs text-[#E0E0E0] leading-relaxed">
                  <div>
                    <h4 className="font-bold text-[#888] text-[10px] uppercase tracking-wider mb-1">Nombre de la Misión</h4>
                    <p className="text-sm font-bold text-emerald-400 font-serif">{campaign.questHook.title}</p>
                  </div>

                  <div>
                    <h4 className="font-bold text-[#888] text-[10px] uppercase tracking-wider mb-1">Gancho / Detonante</h4>
                    <p className="text-[#CCC] bg-[#0F0F0F] p-3 rounded border border-[#222]">{campaign.questHook.description}</p>
                  </div>

                  <div className="grid grid-cols-2 gap-3.5">
                    <div>
                      <h4 className="font-bold text-[#888] text-[10px] uppercase tracking-wider mb-1">Amenaza Inminente</h4>
                      <p className="text-red-400 font-semibold">{campaign.questHook.threat}</p>
                    </div>
                    <div>
                      <h4 className="font-bold text-[#888] text-[10px] uppercase tracking-wider mb-1">Recompensa Sugerida</h4>
                      <p className="text-emerald-400 font-semibold">{campaign.questHook.reward}</p>
                    </div>
                  </div>
                </div>
              </div>

            </div>

            {/* Starting NPCs Section */}
            <div className="bg-[#1A1A1A] p-6 rounded border border-[#333] space-y-4">
              <div className="flex items-center gap-2 border-b border-[#333] pb-2.5">
                <Users className="w-5 h-5 text-[#D4AF37]" />
                <h3 className="font-serif font-bold text-white text-md">Personajes No Jugadores (PNJs) Iniciales</h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {campaign.npcs.map((npc, index) => (
                  <div 
                    key={index}
                    className="bg-[#0F0F0F] border border-[#222] rounded p-4 flex flex-col justify-between space-y-4"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between">
                        <div>
                          <h4 className="font-serif font-bold text-white text-sm">{npc.name}</h4>
                          <p className="text-[10px] text-[#888] font-semibold">{npc.role}</p>
                        </div>
                        <span className="p-1 bg-[#222] rounded text-[#D4AF37]">
                          <MessageSquare className="w-3.5 h-3.5" />
                        </span>
                      </div>
                      
                      <div className="text-xs space-y-2">
                        <div>
                          <span className="font-bold text-[#666] text-[10px] uppercase block">Personalidad y Conducta</span>
                          <p className="text-[#BBB] mt-0.5">{npc.demeanor}</p>
                        </div>
                      </div>
                    </div>

                    <div className="bg-red-950/10 border border-red-900/35 p-2.5 rounded text-[11px] text-red-300">
                      <span className="font-bold text-red-400 uppercase tracking-wider text-[9px] block mb-0.5">Secreto / Motivación</span>
                      <p className="italic leading-normal">{npc.secret}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
