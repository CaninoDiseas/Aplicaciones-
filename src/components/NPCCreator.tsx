/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { NPC, Story } from "../types";
import { generateContentAI, generateOfflineNPC } from "../lib/gemini";
import { motion } from "motion/react";
import { Sparkles, Save, Users, Trash2, ArrowRight, UserPlus, ShieldAlert } from "lucide-react";

interface NPCCreatorProps {
  stories: Story[];
  npcs: NPC[];
  onSaveNPC: (npc: NPC) => void;
  onDeleteNPC: (id: string) => void;
  activeStoryId?: string;
}

export default function NPCCreator({
  stories,
  npcs,
  onSaveNPC,
  onDeleteNPC,
  activeStoryId
}: NPCCreatorProps) {
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [fallbackMode, setFallbackMode] = useState(false);

  // Form states
  const [race, setRace] = useState("Humano");
  const [roleOccupation, setRoleOccupation] = useState("Tabernero");
  const [initialDisposition, setInitialDisposition] = useState("Neutral");
  const [storyWeight, setStoryWeight] = useState("Secundario");
  const [alignment, setAlignment] = useState("Neutral Auténtico");
  const [background, setBackground] = useState("Soldado veterano");
  const [feature, setFeature] = useState("Lleva un amuleto misterioso");
  const [selectedStoryId, setSelectedStoryId] = useState(activeStoryId || "");

  // Current NPC state
  const [currentNpc, setCurrentNpc] = useState<NPC | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [hitPoints, setHitPoints] = useState<number>(10);
  const [armorClass, setArmorClass] = useState<number>(10);
  const [damage, setDamage] = useState<string>("");
  const [activeAbilities, setActiveAbilities] = useState<string>("");
  const [passiveAbilities, setPassiveAbilities] = useState<string>("");

  const handleGenerate = async () => {
    setLoading(true);
    setErrorMsg("");
    setFallbackMode(false);

    const prompt = `Genera un personaje no jugador (NPC) para D&D en español con las siguientes características:
- Raza: ${race}
- Rol/Ocupación: ${roleOccupation}
- Disposición inicial hacia los jugadores: ${initialDisposition}
- Importancia en la historia (Story Weight): ${storyWeight}
- Alineamiento moral: ${alignment}
- Trasfondo/Origen del personaje: ${background}
- Rasgo distintivo/característica física: ${feature}

Por favor, formatea la respuesta en formato JSON puro con la siguiente estructura (sin rodeos ni bloques de código redundantes fuera de este objeto JSON):
{
  "name": "Nombre de fantasía adaptado a su raza",
  "description": "Descripción detallada del aspecto físico, rasgos de personalidad distintivos, secretos, miedos y objetivos personales del NPC.",
  "hitPoints": 12,
  "armorClass": 10,
  "damage": "Daga: +3 al golpear, daño 1d4+1 perforante",
  "activeAbilities": "Habilidades Especiales Activas con sus descripciones",
  "passiveAbilities": "Habilidades Especiales Pasivas con sus descripciones"
}`;

    const systemInstruction = "Eres un escritor de historias de fantasía y diseñador de mundos de rol experimentado, creando NPCs con motivaciones creíbles, secretos y descripciones inmersivas.";

    try {
      const responseText = await generateContentAI(prompt, systemInstruction, true);
      let cleaned = responseText.trim();
      if (cleaned.startsWith("```json")) {
        cleaned = cleaned.replace(/^```json\s*/, "").replace(/\s*```$/, "");
      } else if (cleaned.startsWith("```")) {
        cleaned = cleaned.replace(/^```\s*/, "").replace(/\s*```$/, "");
      }
      const data = JSON.parse(cleaned);

      const generated: NPC = {
        id: "npc_" + Math.random().toString(36).substring(2, 9),
        name: data.name || "Personaje Sin Nombre",
        race,
        roleOccupation,
        initialDisposition,
        storyWeight,
        description: data.description || "",
        hitPoints: data.hitPoints || 10,
        armorClass: data.armorClass || 10,
        damage: data.damage || "",
        activeAbilities: data.activeAbilities || "",
        passiveAbilities: data.passiveAbilities || "",
        storyId: selectedStoryId || undefined,
        createdAt: Date.now()
      };

      loadNpcToForm(generated);

    } catch (err: any) {
      console.warn("Utilizando generador offline para NPC...", err);
      const offlineNpc = generateOfflineNPC({
        race,
        roleOccupation,
        disposition: initialDisposition,
        storyWeight,
        alignment,
        background,
        feature
      });
      // Add mock fields for offline mode
      offlineNpc.hitPoints = 12;
      offlineNpc.armorClass = 11;
      offlineNpc.damage = "Daga: +3 al golpear, 1d4+1 perforante";
      offlineNpc.activeAbilities = "Invisibilidad Ligera (1/día): Se vuelve invisible por 1 minuto.";
      offlineNpc.passiveAbilities = "Paso Ágil: Ignora terreno difícil de origen vegetal.";
      setFallbackMode(true);
      loadNpcToForm(offlineNpc);
    } finally {
      setLoading(false);
    }
  };

  const loadNpcToForm = (npc: NPC) => {
    setCurrentNpc(npc);
    setName(npc.name);
    setRace(npc.race);
    setRoleOccupation(npc.roleOccupation);
    setInitialDisposition(npc.initialDisposition);
    setStoryWeight(npc.storyWeight);
    setDescription(npc.description);
    setSelectedStoryId(npc.storyId || "");
    setHitPoints(npc.hitPoints || 10);
    setArmorClass(npc.armorClass || 10);
    setDamage(npc.damage || "");
    setActiveAbilities(npc.activeAbilities || "");
    setPassiveAbilities(npc.passiveAbilities || "");
  };

  const handleSave = () => {
    if (!name.trim()) return;

    const npcToSave: NPC = {
      id: currentNpc?.id || "npc_" + Math.random().toString(36).substring(2, 9),
      name,
      race,
      roleOccupation,
      initialDisposition,
      storyWeight,
      description,
      hitPoints,
      armorClass,
      damage,
      activeAbilities,
      passiveAbilities,
      storyId: selectedStoryId || undefined,
      createdAt: currentNpc?.createdAt || Date.now()
    };

    onSaveNPC(npcToSave);

    // Reset current form
    setCurrentNpc(null);
    setName("");
    setDescription("");
    setHitPoints(10);
    setArmorClass(10);
    setDamage("");
    setActiveAbilities("");
    setPassiveAbilities("");
  };

  return (
    <div className="space-y-8 max-w-5xl mx-auto px-4 py-6">
      {/* Header section */}
      <div className="flex items-center justify-between border-b border-[#333] pb-5">
        <div>
          <h2 className="text-2xl font-serif font-bold text-white flex items-center gap-2">
            <Users className="text-[#D4AF37] w-7 h-7" />
            Generador de NPCs de D&D
          </h2>
          <p className="text-sm text-[#AAA] mt-1">
            Crea personajes ricos en personalidad, con trasfondos interesantes, secretos ocultos y pesos narrativos definidos.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left column: Generator configuration */}
        <div className="lg:col-span-5 bg-[#1A1A1A] p-6 rounded border border-[#333] shadow-sm space-y-5">
          <h3 className="font-semibold text-[#D4AF37] text-lg border-b border-[#333] pb-2 font-serif">Configuración del NPC</h3>

          <div className="space-y-4">
            {/* Race selection */}
            <div>
              <label className="block text-xs font-semibold text-[#888] uppercase tracking-wide mb-1">
                Raza del Personaje
              </label>
              <select
                value={race}
                onChange={(e) => setRace(e.target.value)}
                className="w-full bg-[#0F0F0F] border border-[#333] rounded p-2.5 text-sm text-[#E0E0E0] outline-none focus:border-[#D4AF37]"
              >
                <option>Humano</option>
                <option>Elfo</option>
                <option>Enano</option>
                <option>Mediano</option>
                <option>Tiflin</option>
                <option>Dracónido</option>
                <option>Orco</option>
                <option>Gnomo</option>
                <option>Goliath</option>
                <option>Semielfo</option>
                <option>Semi-orco</option>
                <option>Aasimar</option>
                <option>Genasí</option>
                <option>Kenku</option>
                <option>Tabaxi</option>
                <option>Aarakocra</option>
                <option>Licántropo</option>
              </select>
            </div>

            {/* Role / Occupation */}
            <div>
              <label className="block text-xs font-semibold text-[#888] uppercase tracking-wide mb-1">
                Rol u Ocupación
              </label>
              <select
                value={roleOccupation}
                onChange={(e) => setRoleOccupation(e.target.value)}
                className="w-full bg-[#0F0F0F] border border-[#333] rounded p-2.5 text-sm text-[#E0E0E0] outline-none focus:border-[#D4AF37]"
              >
                <option>Tabernero rústico</option>
                <option>Mago erudito</option>
                <option>Herrero gruñón</option>
                <option>Ladrón de guante blanco</option>
                <option>Guardia de la ciudad</option>
                <option>Noble arrogante</option>
                <option>Cazador de recompensas</option>
                <option>Clérigo sanador</option>
                <option>Bardo errante</option>
                <option>Mercenario retirado</option>
                <option>Alquimista de pociones</option>
                <option>Contrabandista astuto</option>
                <option>Campesino humilde</option>
                <option>Sacerdote del templo</option>
                <option>Líder de un gremio</option>
                <option>Erudito prohibido</option>
                <option>Informante de los bajos fondos</option>
                <option>Pescador del puerto</option>
              </select>
            </div>

            {/* Initial disposition */}
            <div>
              <label className="block text-xs font-semibold text-[#888] uppercase tracking-wide mb-1">
                Disposición Inicial
              </label>
              <select
                value={initialDisposition}
                onChange={(e) => setInitialDisposition(e.target.value)}
                className="w-full bg-[#0F0F0F] border border-[#333] rounded p-2.5 text-sm text-[#E0E0E0] outline-none focus:border-[#D4AF37]"
              >
                <option>Amistoso</option>
                <option>Neutral</option>
                <option>Desconfiado</option>
                <option>Hostil</option>
                <option>Asustado</option>
              </select>
            </div>

            {/* Alignment */}
            <div>
              <label className="block text-xs font-semibold text-[#888] uppercase tracking-wide mb-1">
                Alineamiento Moral
              </label>
              <select
                value={alignment}
                onChange={(e) => setAlignment(e.target.value)}
                className="w-full bg-[#0F0F0F] border border-[#333] rounded p-2.5 text-sm text-[#E0E0E0] outline-none focus:border-[#D4AF37]"
              >
                <option>Legal Bueno</option>
                <option>Neutral Bueno</option>
                <option>Caótico Bueno</option>
                <option>Legal Neutral</option>
                <option>Neutral Auténtico</option>
                <option>Caótico Neutral</option>
                <option>Legal Maligno</option>
                <option>Neutral Maligno</option>
                <option>Caótico Maligno</option>
              </select>
            </div>

            {/* Background */}
            <div>
              <label className="block text-xs font-semibold text-[#888] uppercase tracking-wide mb-1">
                Trasfondo u Origen
              </label>
              <select
                value={background}
                onChange={(e) => setBackground(e.target.value)}
                className="w-full bg-[#0F0F0F] border border-[#333] rounded p-2.5 text-sm text-[#E0E0E0] outline-none focus:border-[#D4AF37]"
              >
                <option>Soldado veterano</option>
                <option>Huérfano de la calle</option>
                <option>Sabio de la torre</option>
                <option>Noble desterrado</option>
                <option>Acólito del templo</option>
                <option>Hermitaño del bosque</option>
                <option>Criminal reformado</option>
                <option>Artesano del gremio</option>
                <option>Marinero de altamar</option>
              </select>
            </div>

            {/* Distinctive Feature */}
            <div>
              <label className="block text-xs font-semibold text-[#888] uppercase tracking-wide mb-1">
                Rasgo Distintivo
              </label>
              <select
                value={feature}
                onChange={(e) => setFeature(e.target.value)}
                className="w-full bg-[#0F0F0F] border border-[#333] rounded p-2.5 text-sm text-[#E0E0E0] outline-none focus:border-[#D4AF37]"
              >
                <option>Lleva un amuleto misterioso</option>
                <option>Cicatriz profunda en el rostro</option>
                <option>Ojo de vidrio de color inusual</option>
                <option>Habla susurrando de forma misteriosa</option>
                <option>Viste ropas lujosas pero desgastadas</option>
                <option>Tatuajes rúnicos brillantes</option>
                <option>Falta de un dedo en la mano izquierda</option>
                <option>Siempre juega con una moneda de oro</option>
                <option>Risa nerviosa incontrolable</option>
              </select>
            </div>

            {/* Story weight / Role */}
            <div>
              <label className="block text-xs font-semibold text-[#888] uppercase tracking-wide mb-1">
                Peso / Rol en la Historia
              </label>
              <select
                value={storyWeight}
                onChange={(e) => setStoryWeight(e.target.value)}
                className="w-full bg-[#0F0F0F] border border-[#333] rounded p-2.5 text-sm text-[#E0E0E0] outline-none focus:border-[#D4AF37]"
              >
                <option>Principal (Guía o Villano central)</option>
                <option>Secundario (Comerciante clave, dador de misiones)</option>
                <option>Relleno (Rumor temporal, ambiental)</option>
              </select>
            </div>

            {/* Link to story */}
            <div>
              <label className="block text-xs font-semibold text-[#888] uppercase tracking-wide mb-1">
                Asociar a Historia (Opcional)
              </label>
              <select
                value={selectedStoryId}
                onChange={(e) => setSelectedStoryId(e.target.value)}
                className="w-full bg-[#0F0F0F] border border-[#333] rounded p-2.5 text-sm text-[#E0E0E0] outline-none focus:border-[#D4AF37]"
              >
                <option value="">-- No asociar --</option>
                {stories.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title}
                  </option>
                ))}
              </select>
            </div>

            <button
              onClick={handleGenerate}
              disabled={loading}
              className="w-full bg-[#D4AF37] text-black font-bold py-3 px-4 rounded flex items-center justify-center space-x-2 hover:bg-[#b08e28] disabled:bg-[#222] disabled:text-[#555] transition shadow-sm active:scale-95 cursor-pointer"
            >
              <UserPlus className="w-5 h-5 text-black" />
              <span>{loading ? "Generando personalidad..." : "Generar NPC"}</span>
            </button>
          </div>
        </div>

        {/* Right column: Generated Sheet details */}
        <div className="lg:col-span-7 space-y-6">
          {fallbackMode && (
            <div className="bg-amber-950/20 border border-amber-900/50 text-amber-400 p-3 rounded text-xs flex items-center space-x-2">
              <ShieldAlert className="w-5 h-5 text-amber-500 flex-shrink-0" />
              <span>
                <strong>Modo Offline:</strong> NPC simulado cargado localmente debido a falta de conexión o clave.
              </span>
            </div>
          )}

          {errorMsg && (
            <div className="bg-red-950/20 border border-red-900/50 text-red-400 p-4 rounded text-sm">
              {errorMsg}
            </div>
          )}

          {name ? (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-[#1A1A1A] p-6 rounded border border-[#333] space-y-5"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-[#D4AF37] uppercase tracking-wider block mb-1">
                    Nombre del NPC
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full bg-[#0F0F0F] border border-[#333] rounded p-2.5 text-md font-bold text-white focus:border-[#D4AF37] outline-none"
                    placeholder="Escriba el nombre..."
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-[#D4AF37] uppercase tracking-wider block mb-1">
                    Información Base
                  </label>
                  <div className="text-sm font-medium text-white bg-[#0F0F0F] border border-[#222] p-2.5 rounded">
                    {race} • {roleOccupation}
                  </div>
                </div>
              </div>

              {/* Description */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#D4AF37] uppercase tracking-wider block">
                  Descripción, Secreto y Motivaciones
                </label>
                <textarea
                  rows={6}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full bg-[#0F0F0F] border border-[#333] rounded p-3 text-sm text-[#E0E0E0] leading-relaxed focus:border-[#D4AF37] outline-none"
                  placeholder="Detalles del NPC..."
                />
              </div>

              {/* Combat Stats: HP, AC, Damage */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-semibold text-[#D4AF37] uppercase tracking-wider block mb-1">
                    Puntos de Vida (PG)
                  </label>
                  <input
                    type="number"
                    value={hitPoints}
                    onChange={(e) => setHitPoints(parseInt(e.target.value) || 10)}
                    className="w-full bg-[#0F0F0F] border border-[#333] rounded p-2.5 text-xs text-white focus:border-[#D4AF37] outline-none font-mono"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#D4AF37] uppercase tracking-wider block mb-1">
                    Armadura (CA)
                  </label>
                  <input
                    type="number"
                    value={armorClass}
                    onChange={(e) => setArmorClass(parseInt(e.target.value) || 10)}
                    className="w-full bg-[#0F0F0F] border border-[#333] rounded p-2.5 text-xs text-white focus:border-[#D4AF37] outline-none font-mono"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#D4AF37] uppercase tracking-wider block mb-1">
                    Expresión de Daño
                  </label>
                  <input
                    type="text"
                    value={damage}
                    onChange={(e) => setDamage(e.target.value)}
                    className="w-full bg-[#0F0F0F] border border-[#333] rounded p-2.5 text-xs text-white focus:border-[#D4AF37] outline-none font-mono"
                    placeholder="Ej: Daga +3 (1d4+1)"
                  />
                </div>
              </div>

              {/* Special Abilities: Active and Passive */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-[#D4AF37] uppercase tracking-wider block mb-1">
                    Habilidades Especiales Activas
                  </label>
                  <textarea
                    rows={3}
                    value={activeAbilities}
                    onChange={(e) => setActiveAbilities(e.target.value)}
                    className="w-full bg-[#0F0F0F] border border-[#333] rounded p-2.5 text-xs text-white focus:border-[#D4AF37] outline-none font-sans"
                    placeholder="Efectos activos o habilidades en combate..."
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#D4AF37] uppercase tracking-wider block mb-1">
                    Habilidades Especiales Pasivas
                  </label>
                  <textarea
                    rows={3}
                    value={passiveAbilities}
                    onChange={(e) => setPassiveAbilities(e.target.value)}
                    className="w-full bg-[#0F0F0F] border border-[#333] rounded p-2.5 text-xs text-white focus:border-[#D4AF37] outline-none font-sans"
                    placeholder="Habilidades pasivas (resistencia, ventajas)..."
                  />
                </div>
              </div>

              {/* Save NPC */}
              <div className="pt-3 border-t border-[#333] flex justify-between items-center text-xs text-[#AAA]">
                <span>Disposición: <strong className="text-[#D4AF37]">{initialDisposition}</strong></span>
                <button
                  onClick={handleSave}
                  className="bg-[#D4AF37] hover:bg-[#b08e28] text-black font-bold py-2 px-5 rounded flex items-center space-x-2 transition active:scale-95 shadow cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>Guardar NPC</span>
                </button>
              </div>
            </motion.div>
          ) : (
            <div className="bg-[#1A1A1A] border border-[#333] border-dashed rounded p-12 text-center text-[#888]">
              <Users className="w-12 h-12 text-[#555] mx-auto mb-4" />
              <p className="font-medium text-white">Ningún NPC en edición</p>
              <p className="text-sm text-[#888] mt-1 max-w-xs mx-auto">
                Selecciona las características y genera un personaje único, o haz clic en Editar en alguno guardado abajo.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Saved NPCs section */}
      <div className="mt-12 space-y-4">
        <h3 className="font-bold text-[#D4AF37] text-lg border-b border-[#333] pb-2 font-serif">NPCs Guardados</h3>
        {npcs.length === 0 ? (
          <p className="text-sm text-[#888] italic">No hay NPCs guardados en el sistema local.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {npcs.map((npc) => (
              <div
                key={npc.id}
                className="bg-[#1A1A1A] border border-[#333] hover:border-[#555] p-4 rounded shadow-xs transition duration-150 flex flex-col justify-between"
              >
                <div>
                  <div className="flex justify-between items-start">
                    <span className="bg-[#252525] text-amber-400 border border-amber-900/50 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase">
                      {npc.race} • {npc.storyWeight}
                    </span>
                    <button
                      onClick={() => onDeleteNPC(npc.id)}
                      className="text-[#888] hover:text-red-400 hover:bg-red-900/20 rounded p-1 transition"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <h4 className="font-bold text-white mt-2 text-md">{npc.name}</h4>
                  <p className="text-xs text-[#888] font-medium font-sans mt-0.5">{npc.roleOccupation}</p>
                  
                  <div className="my-2 bg-[#0F0F0F] border border-[#222] p-2 rounded text-xs text-[#E0E0E0] font-medium flex items-center justify-between">
                    <span>Disposición:</span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      npc.initialDisposition === "Amistoso" ? "bg-emerald-950/20 text-emerald-400 border border-emerald-900/50" :
                      npc.initialDisposition === "Neutral" ? "bg-[#252525] text-[#AAA] border border-[#333]" :
                      npc.initialDisposition === "Hostil" ? "bg-red-950/20 text-red-400 border border-red-900/50" : "bg-amber-950/20 text-amber-400 border border-amber-900/50"
                    }`}>
                      {npc.initialDisposition}
                    </span>
                  </div>

                  {/* Compact DND stat block */}
                  <div className="grid grid-cols-3 gap-1 my-2.5 text-center bg-[#0F0F0F] border border-[#222] p-1.5 rounded text-[10px] font-mono text-white">
                    <div className="border-r border-[#222]">
                      <span className="block text-[8px] text-[#888] uppercase">CA</span>
                      <strong className="text-[#D4AF37]">{npc.armorClass || 10}</strong>
                    </div>
                    <div className="border-r border-[#222]">
                      <span className="block text-[8px] text-[#888] uppercase">PG</span>
                      <strong className="text-red-400">{npc.hitPoints || 10}</strong>
                    </div>
                    <div>
                      <span className="block text-[8px] text-[#888] uppercase">DAÑO</span>
                      <strong className="text-[#E0E0E0] truncate block max-w-[60px] mx-auto text-[9px]">{npc.damage || "N/A"}</strong>
                    </div>
                  </div>

                  {npc.activeAbilities && (
                    <p className="text-[10px] text-[#BBB] line-clamp-1 mt-1">
                      <strong className="text-[#D4AF37]">Activa:</strong> {npc.activeAbilities}
                    </p>
                  )}
                  {npc.passiveAbilities && (
                    <p className="text-[10px] text-[#BBB] line-clamp-1 mt-0.5">
                      <strong className="text-[#D4AF37]">Pasiva:</strong> {npc.passiveAbilities}
                    </p>
                  )}

                  <p className="text-xs text-[#CCC] line-clamp-2 mt-2">
                    {npc.description}
                  </p>
                </div>

                <div className="mt-4 pt-2 border-t border-[#333] flex items-center justify-between">
                  {npc.storyId ? (
                    <span className="text-[10px] text-[#D4AF37] font-medium">Asociado a Historia</span>
                  ) : (
                    <span className="text-[10px] text-[#888] italic">Standalone</span>
                  )}
                  <button
                    onClick={() => loadNpcToForm(npc)}
                    className="text-[#D4AF37] hover:text-[#f3d062] font-medium text-xs flex items-center gap-1 cursor-pointer"
                  >
                    <span>Editar / Ficha</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
