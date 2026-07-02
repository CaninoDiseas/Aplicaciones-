/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useCallback } from "react";
import { Adventure, Story } from "../types";
import { generateContentAI, generateOfflineAdventure } from "../lib/gemini";
import { motion } from "motion/react";
import { Sparkles, Save, BookOpen, Trash2, ArrowRight, Compass, ShieldAlert, Undo, Redo } from "lucide-react";

interface AdventureCreatorProps {
  stories: Story[];
  adventures: Adventure[];
  onSaveAdventure: (adv: Adventure) => void;
  onDeleteAdventure: (id: string) => void;
  activeStoryId?: string;
}

interface AdventureDraft {
  title: string;
  centralConflict: string;
  hooksAndMotivations: string;
  tensionEscalation: string;
  objectivesAndValues: string;
}

export default function AdventureCreator({
  stories,
  adventures,
  onSaveAdventure,
  onDeleteAdventure,
  activeStoryId
}: AdventureCreatorProps) {
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [fallbackMode, setFallbackMode] = useState(false);

  // Form states
  const [title, setTitle] = useState("");
  const [narrativeTone, setNarrativeTone] = useState("Misterioso");
  const [levelRange, setLevelRange] = useState("1-4");
  const [dungeonComplexity, setDungeonComplexity] = useState("Media");
  const [terrainType, setTerrainType] = useState("Bosque Ancestral");
  const [customTerrain, setCustomTerrain] = useState("");
  const [roomCount, setRoomCount] = useState(8);
  const [enemyCount, setEnemyCount] = useState(12);
  const [tutorialType, setTutorialType] = useState("Ninguno");

  // Loaded/Generated Adventure Details (editable)
  const [generatedAdv, setGeneratedAdv] = useState<Adventure | null>(null);
  const [centralConflict, setCentralConflict] = useState("");
  const [hooksAndMotivations, setHooksAndMotivations] = useState("");
  const [tensionEscalation, setTensionEscalation] = useState("");
  const [objectivesAndValues, setObjectivesAndValues] = useState("");
  const [selectedStoryId, setSelectedStoryId] = useState(activeStoryId || "");

  // Undo/Redo States for Draft Editor
  const [draftHistory, setDraftHistory] = useState<AdventureDraft[]>([]);
  const [draftPointer, setDraftPointer] = useState(-1);
  const isUndoRedoingRef = useRef(false);

  const saveSnapshot = useCallback((newDraft: AdventureDraft) => {
    setDraftHistory(prev => {
      const cleanHistory = prev.slice(0, draftPointer + 1);
      const last = cleanHistory[cleanHistory.length - 1];
      if (last &&
          last.title === newDraft.title &&
          last.centralConflict === newDraft.centralConflict &&
          last.hooksAndMotivations === newDraft.hooksAndMotivations &&
          last.tensionEscalation === newDraft.tensionEscalation &&
          last.objectivesAndValues === newDraft.objectivesAndValues) {
        return prev;
      }
      const updated = [...cleanHistory, newDraft];
      if (updated.length > 50) {
        updated.shift();
      }
      setDraftPointer(updated.length - 1);
      return updated;
    });
  }, [draftPointer]);

  // Debounced backup of draft as user types
  useEffect(() => {
    if (isUndoRedoingRef.current) {
      isUndoRedoingRef.current = false;
      return;
    }

    if (!title.trim() && !centralConflict.trim() && !hooksAndMotivations.trim() && !tensionEscalation.trim() && !objectivesAndValues.trim()) {
      return;
    }

    const timer = setTimeout(() => {
      saveSnapshot({
        title,
        centralConflict,
        hooksAndMotivations,
        tensionEscalation,
        objectivesAndValues
      });
    }, 800);

    return () => clearTimeout(timer);
  }, [title, centralConflict, hooksAndMotivations, tensionEscalation, objectivesAndValues, saveSnapshot]);

  const handleUndo = useCallback(() => {
    if (draftPointer > 0) {
      const prevPointer = draftPointer - 1;
      const prevDraft = draftHistory[prevPointer];
      if (prevDraft) {
        isUndoRedoingRef.current = true;
        setDraftPointer(prevPointer);
        setTitle(prevDraft.title);
        setCentralConflict(prevDraft.centralConflict);
        setHooksAndMotivations(prevDraft.hooksAndMotivations);
        setTensionEscalation(prevDraft.tensionEscalation);
        setObjectivesAndValues(prevDraft.objectivesAndValues);
      }
    }
  }, [draftHistory, draftPointer]);

  const handleRedo = useCallback(() => {
    if (draftPointer < draftHistory.length - 1) {
      const nextPointer = draftPointer + 1;
      const nextDraft = draftHistory[nextPointer];
      if (nextDraft) {
        isUndoRedoingRef.current = true;
        setDraftPointer(nextPointer);
        setTitle(nextDraft.title);
        setCentralConflict(nextDraft.centralConflict);
        setHooksAndMotivations(nextDraft.hooksAndMotivations);
        setTensionEscalation(nextDraft.tensionEscalation);
        setObjectivesAndValues(nextDraft.objectivesAndValues);
      }
    }
  }, [draftHistory, draftPointer]);

  const initHistory = (adv: AdventureDraft) => {
    isUndoRedoingRef.current = true;
    setDraftHistory([adv]);
    setDraftPointer(0);
  };

  // Keyboard shortcut listener (Ctrl+Z / Ctrl+Y)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!generatedAdv && !centralConflict) return;

      const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
      const isUndo = (isMac ? e.metaKey : e.ctrlKey) && e.key.toLowerCase() === 'z' && !e.shiftKey;
      const isRedo = 
        ((isMac ? e.metaKey : e.ctrlKey) && e.key.toLowerCase() === 'y') ||
        ((isMac ? e.metaKey : e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 'z');

      if (isUndo) {
        e.preventDefault();
        handleUndo();
      } else if (isRedo) {
        e.preventDefault();
        handleRedo();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleUndo, handleRedo, generatedAdv, centralConflict]);

  const handleGenerate = async () => {
    setLoading(true);
    setErrorMsg("");
    setFallbackMode(false);
    const finalTerrain = customTerrain.trim() !== "" ? customTerrain : terrainType;

    let prompt = "";
    if (tutorialType !== "Ninguno") {
      prompt = `Genera un módulo de aventura TUTORIAL de Dungeons and Dragons (D&D) en español con el siguiente enfoque: "${tutorialType}".
El objetivo principal es enseñar de forma didáctica y práctica las reglas de D&D 5e tanto a jugadores novatos como a un Dungeon Master primerizo durante el transcurso de la partida.
Parámetros adicionales:
- Tono narrativo: Didáctico, Explicativo e Intrincado
- Rango de Nivel: Nivel 1 (Ideal para aprender)
- Entorno/Región sugerido: ${finalTerrain}

Debes retornar los siguientes apartados con explicaciones narrativas detalladas y mecánicas explícitas de D&D 5e:
1. "Conflicto Central": Introduce el escenario de aprendizaje y explica claramente las reglas básicas de este tutorial específico.
2. "Ganchos y Motivaciones": Cómo guiar a los jugadores y dar instrucciones explícitas para el DM (ej: "Diles que tiren d20 y explica el modificador...").
3. "Escalado de Tensiones": Describe 3 fases o encuentros cronológicos de aprendizaje gradual (Encuentro 1, Encuentro 2, Encuentro 3) que integren las mecánicas seleccionadas paso a paso.
4. "Objetivos y valores": Qué conceptos mecánicos habrán aprendido al terminar y cuál es la recompensa en juego.

Por favor, formatea la respuesta en formato JSON puro con la siguiente estructura (no agregues texto fuera del JSON, solo el objeto JSON):
{
  "title": "Título sugerido para el Tutorial",
  "centralConflict": "Narrativa detallada con notas explicativas para el DM...",
  "hooksAndMotivations": "Instrucciones de introducción detalladas...",
  "tensionEscalation": "Los 3 encuentros de aprendizaje gradual detallados...",
  "objectivesAndValues": "Resumen de objetivos mecánicos aprendidos y metas..."
}`;
    } else {
      prompt = `Genera una aventura detallada de Dungeons and Dragons (D&D) en español con los siguientes parámetros:
- Tono narrativo: ${narrativeTone}
- Rango de Nivel: ${levelRange}
- Complejidad del calabozo: ${dungeonComplexity} (Habitaciones aproximadas: ${roomCount})
- Tipo de terreno/Región: ${finalTerrain}
- Enemigos aproximados: ${enemyCount}

Debes retornar los siguientes apartados con narrativas muy detalladas, épicas y listas para usar:
1. "Conflicto Central": Describe el problema principal, la amenaza y los villanos.
2. "Ganchos y Motivaciones": Cómo se introduce a los jugadores, qué los motiva.
3. "Escalado de Tensiones": 3 eventos cronológicos de cómo empeora la situación si los jugadores tardan.
4. "Objetivos y valores": El objetivo principal de la misión y qué valores éticos o recompensas se ponen en juego.

Por favor, formatea la respuesta en formato JSON puro con la siguiente estructura (no agregues texto fuera del JSON, solo el objeto JSON):
{
  "title": "Título sugerido para la aventura",
  "centralConflict": "Narrativa detallada...",
  "hooksAndMotivations": "Narrativa detallada...",
  "tensionEscalation": "Narrativa detallada...",
  "objectivesAndValues": "Narrativa detallada..."
}`;
    }

    const systemInstruction = "Eres un Dungeon Master experto con más de 20 años de experiencia redactando módulos de campaña épicos y detallados para D&D 5e.";

    try {
      const responseText = await generateContentAI(prompt, systemInstruction, true);
      // Try parsing JSON
      let cleaned = responseText.trim();
      if (cleaned.startsWith("```json")) {
        cleaned = cleaned.replace(/^```json\s*/, "").replace(/\s*```$/, "");
      } else if (cleaned.startsWith("```")) {
        cleaned = cleaned.replace(/^```\s*/, "").replace(/\s*```$/, "");
      }
      const data = JSON.parse(cleaned);

      const newAdventure: Adventure = {
        id: "adv_" + Math.random().toString(36).substring(2, 9),
        title: data.title || `Aventura en ${finalTerrain}`,
        centralConflict: data.centralConflict || "",
        hooksAndMotivations: data.hooksAndMotivations || "",
        tensionEscalation: data.tensionEscalation || "",
        objectivesAndValues: data.objectivesAndValues || "",
        environmentRegion: finalTerrain,
        narrativeTone: tutorialType !== "Ninguno" ? "Didáctico" : narrativeTone,
        levelRange: tutorialType !== "Ninguno" ? "Nivel 0 (Tutorial)" : levelRange,
        dungeonComplexity,
        roomCount,
        enemyCount,
        storyId: selectedStoryId || undefined,
        createdAt: Date.now()
      };

      setGeneratedAdv(newAdventure);
      setTitle(newAdventure.title);
      setCentralConflict(newAdventure.centralConflict);
      setHooksAndMotivations(newAdventure.hooksAndMotivations);
      setTensionEscalation(newAdventure.tensionEscalation);
      setObjectivesAndValues(newAdventure.objectivesAndValues);

      initHistory({
        title: newAdventure.title,
        centralConflict: newAdventure.centralConflict,
        hooksAndMotivations: newAdventure.hooksAndMotivations,
        tensionEscalation: newAdventure.tensionEscalation,
        objectivesAndValues: newAdventure.objectivesAndValues
      });

    } catch (err: any) {
      console.warn("Utilizando generador sin conexión para aventura...", err);
      // Fallback offline generator
      const offlineAdv = generateOfflineAdventure({
        narrativeTone,
        levelRange,
        dungeonComplexity,
        terrainType: finalTerrain,
        tutorialType: tutorialType !== "Ninguno" ? tutorialType : undefined
      });
      
      setFallbackMode(true);
      setGeneratedAdv(offlineAdv);
      setTitle(offlineAdv.title);
      setCentralConflict(offlineAdv.centralConflict);
      setHooksAndMotivations(offlineAdv.hooksAndMotivations);
      setTensionEscalation(offlineAdv.tensionEscalation);
      setObjectivesAndValues(offlineAdv.objectivesAndValues);

      initHistory({
        title: offlineAdv.title,
        centralConflict: offlineAdv.centralConflict,
        hooksAndMotivations: offlineAdv.hooksAndMotivations,
        tensionEscalation: offlineAdv.tensionEscalation,
        objectivesAndValues: offlineAdv.objectivesAndValues
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSave = () => {
    if (!title.trim()) return;
    const finalTerrain = customTerrain.trim() !== "" ? customTerrain : terrainType;

    const adventureToSave: Adventure = {
      id: generatedAdv?.id || "adv_" + Math.random().toString(36).substring(2, 9),
      title,
      centralConflict,
      hooksAndMotivations,
      tensionEscalation,
      objectivesAndValues,
      environmentRegion: finalTerrain,
      narrativeTone: tutorialType !== "Ninguno" ? "Didáctico" : narrativeTone,
      levelRange: tutorialType !== "Ninguno" ? "Nivel 0 (Tutorial)" : levelRange,
      dungeonComplexity,
      roomCount,
      enemyCount,
      storyId: selectedStoryId || undefined,
      createdAt: generatedAdv?.createdAt || Date.now()
    };

    onSaveAdventure(adventureToSave);
    
    // Reset or show success
    setGeneratedAdv(null);
    setTitle("");
    setCentralConflict("");
    setHooksAndMotivations("");
    setTensionEscalation("");
    setObjectivesAndValues("");
    setCustomTerrain("");
    
    // Clear history
    setDraftHistory([]);
    setDraftPointer(-1);
  };

  const loadAdventureToEdit = (adv: Adventure) => {
    setGeneratedAdv(adv);
    setTitle(adv.title);
    setCentralConflict(adv.centralConflict);
    setHooksAndMotivations(adv.hooksAndMotivations);
    setTensionEscalation(adv.tensionEscalation);
    setObjectivesAndValues(adv.objectivesAndValues);
    setNarrativeTone(adv.narrativeTone);
    setLevelRange(adv.levelRange);
    if (adv.levelRange === "Nivel 0 (Tutorial)" || adv.levelRange === "Nivel 1 (Aprendizaje)" || adv.narrativeTone === "Didáctico") {
      if (adv.title.includes("Combate")) {
        setTutorialType("Tutorial: Combate Básico, Movimiento e Iniciativa");
      } else if (adv.title.includes("Magia") || adv.title.includes("Conjuros")) {
        setTutorialType("Tutorial: Lanzamiento de Conjuros y Reglas de Magia");
      } else if (adv.title.includes("Habilidad") || adv.title.includes("Atributos") || adv.title.includes("Roleplay")) {
        setTutorialType("Tutorial: Pruebas de Habilidad, Atributos y Roleplay");
      } else if (adv.title.includes("Mazmorras") || adv.title.includes("Trampas") || adv.title.includes("Exploración")) {
        setTutorialType("Tutorial: Trampas, Puertas y Exploración de Mazmorras");
      } else {
        setTutorialType("Tutorial: Aventura Inicial Completa (Campaña Introductoria)");
      }
    } else {
      setTutorialType("Ninguno");
    }
    setDungeonComplexity(adv.dungeonComplexity);
    setTerrainType(adv.environmentRegion);
    setRoomCount(adv.roomCount);
    setEnemyCount(adv.enemyCount);
    setSelectedStoryId(adv.storyId || "");

    initHistory({
      title: adv.title,
      centralConflict: adv.centralConflict,
      hooksAndMotivations: adv.hooksAndMotivations,
      tensionEscalation: adv.tensionEscalation,
      objectivesAndValues: adv.objectivesAndValues
    });
  };

  return (
    <div className="space-y-8 max-w-5xl mx-auto px-4 py-6">
      {/* Header section */}
      <div className="flex items-center justify-between border-b border-[#333] pb-5">
        <div>
          <h2 className="text-2xl font-serif font-bold text-white flex items-center gap-2">
            <Compass className="text-[#D4AF37] w-7 h-7" />
            Creador de Aventuras de D&D
          </h2>
          <p className="text-sm text-[#AAA] mt-1">
            Genera arcos narrativos completos, calabozos y objetivos con inteligencia artificial o de forma local.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Settings Generator Form (Left/Top) */}
        <div className="lg:col-span-5 bg-[#1A1A1A] p-6 rounded border border-[#333] shadow-sm space-y-6">
          <h3 className="font-semibold text-[#D4AF37] text-lg border-b border-[#333] pb-2 font-serif">Configuración del Generador</h3>
          
          <div className="space-y-4">
            {/* Tone selector */}
            <div>
              <label className="block text-xs font-semibold text-[#888] uppercase tracking-wide mb-1">
                Tono Narrativo
              </label>
              <select
                value={narrativeTone}
                onChange={(e) => setNarrativeTone(e.target.value)}
                className="w-full bg-[#0F0F0F] border border-[#333] rounded p-2.5 text-sm text-[#E0E0E0] outline-none focus:border-[#D4AF37]"
              >
                <option>Alta Fantasía</option>
                <option>Misterioso</option>
                <option>Terror Gótico</option>
                <option>Fantasía Oscura</option>
                <option>Humorístico</option>
                <option>Épico</option>
              </select>
            </div>

            {/* Level range and Complexity */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#888] uppercase tracking-wide mb-1">
                  Rango de Nivel
                </label>
                <select
                  value={levelRange}
                  onChange={(e) => {
                    const selected = e.target.value;
                    setLevelRange(selected);
                    if (selected === "Nivel 0 (Tutorial)") {
                      setTutorialType("Tutorial: Aventura Inicial Completa (Campaña Introductoria)");
                    } else {
                      setTutorialType("Ninguno");
                    }
                  }}
                  className="w-full bg-[#0F0F0F] border border-[#333] rounded p-2.5 text-sm text-[#E0E0E0] outline-none focus:border-[#D4AF37]"
                >
                  <option>Nivel 0 (Tutorial)</option>
                  <option>1-4 (Principiante)</option>
                  <option>5-10 (Héroes)</option>
                  <option>11-16 (Maestros)</option>
                  <option>17-20 (Lendarios)</option>
                </select>
              </div>

              <div>
                {levelRange === "Nivel 0 (Tutorial)" ? (
                  <>
                    <label className="block text-xs font-semibold text-[#888] uppercase tracking-wide mb-1 text-[#D4AF37]">
                      Tutoriales Disponibles
                    </label>
                    <select
                      value={tutorialType}
                      onChange={(e) => setTutorialType(e.target.value)}
                      className="w-full bg-[#0F0F0F] border border-[#D4AF37] rounded p-2.5 text-sm text-[#E0E0E0] outline-none focus:border-[#D4AF37]"
                    >
                      <option value="Tutorial: Aventura Inicial Completa (Campaña Introductoria)">Tutorial General (Campaña Completa)</option>
                      <option value="Tutorial: Combate Básico, Movimiento e Iniciativa">Tutorial: Combate e Iniciativa</option>
                      <option value="Tutorial: Lanzamiento de Conjuros y Reglas de Magia">Tutorial: Magia y Hechizos</option>
                      <option value="Tutorial: Pruebas de Habilidad, Atributos y Roleplay">Tutorial: Habilidades y Roleplay</option>
                      <option value="Tutorial: Trampas, Puertas y Exploración de Mazmorras">Tutorial: Exploración y Trampas</option>
                    </select>
                  </>
                ) : (
                  <>
                    <label className="block text-xs font-semibold text-[#888] uppercase tracking-wide mb-1">
                      Complejidad del Calabozo
                    </label>
                    <select
                      value={dungeonComplexity}
                      onChange={(e) => setDungeonComplexity(e.target.value)}
                      className="w-full bg-[#0F0F0F] border border-[#333] rounded p-2.5 text-sm text-[#E0E0E0] outline-none focus:border-[#D4AF37]"
                    >
                      <option>Baja</option>
                      <option>Media</option>
                      <option>Alta</option>
                    </select>
                  </>
                )}
              </div>
            </div>

            {/* Region / Environment */}
            <div>
              <label className="block text-xs font-semibold text-[#888] uppercase tracking-wide mb-1">
                Entorno / Región
              </label>
              <select
                value={terrainType}
                onChange={(e) => setTerrainType(e.target.value)}
                className="w-full bg-[#0F0F0F] border border-[#333] rounded p-2.5 text-sm text-[#E0E0E0] outline-none focus:border-[#D4AF37]"
              >
                <option>Bosque Ancestral</option>
                <option>Montañas Gélidas</option>
                <option>Desierto Calcinante</option>
                <option>Cavernas de Subsuelo</option>
                <option>Pantano Susurrante</option>
                <option>Islas Celestiales</option>
                <option>Archipiélago Profundo</option>
              </select>
            </div>

            {/* Option to create a new one */}
            <div>
              <label className="block text-xs font-semibold text-[#888] uppercase tracking-wide mb-1">
                ¿Crear Entorno Nuevo? (Opcional)
              </label>
              <input
                type="text"
                placeholder="Ej: Ruinas Flotantes de Zephyria..."
                value={customTerrain}
                onChange={(e) => setCustomTerrain(e.target.value)}
                className="w-full bg-[#0F0F0F] border border-[#333] rounded p-2.5 text-sm text-[#E0E0E0] outline-none focus:border-[#D4AF37]"
              />
            </div>

            {/* Room Count & Enemy Count Sliders */}
            <div className="space-y-3 pt-2">
              <div>
                <div className="flex justify-between text-xs font-semibold text-[#888] uppercase tracking-wide mb-1">
                  <span>Habitaciones del Calabozo</span>
                  <span className="text-[#D4AF37] font-mono text-sm">{roomCount}</span>
                </div>
                <input
                  type="range"
                  min="3"
                  max="35"
                  value={roomCount}
                  onChange={(e) => setRoomCount(parseInt(e.target.value))}
                  className="w-full accent-[#D4AF37]"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs font-semibold text-[#888] uppercase tracking-wide mb-1">
                  <span>Número de Enemigos</span>
                  <span className="text-[#D4AF37] font-mono text-sm">{enemyCount}</span>
                </div>
                <input
                  type="range"
                  min="2"
                  max="80"
                  value={enemyCount}
                  onChange={(e) => setEnemyCount(parseInt(e.target.value))}
                  className="w-full accent-[#D4AF37]"
                />
              </div>
            </div>

            {/* Link to Story */}
            <div>
              <label className="block text-xs font-semibold text-[#888] uppercase tracking-wide mb-1">
                Asociar a Historia (Opcional)
              </label>
              <select
                value={selectedStoryId}
                onChange={(e) => setSelectedStoryId(e.target.value)}
                className="w-full bg-[#0F0F0F] border border-[#333] rounded p-2.5 text-sm text-[#E0E0E0] outline-none focus:border-[#D4AF37]"
              >
                <option value="">-- No asociar a ninguna historia --</option>
                {stories.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title}
                  </option>
                ))}
              </select>
            </div>

            {/* Generate Button */}
            <button
              onClick={handleGenerate}
              disabled={loading}
              className="w-full bg-[#D4AF37] text-black font-bold py-3 px-4 rounded flex items-center justify-center space-x-2 hover:bg-[#b08e28] disabled:bg-[#222] disabled:text-[#555] transition shadow-sm active:scale-95 cursor-pointer"
            >
              <Sparkles className="w-5 h-5 text-black" />
              <span>{loading ? "Generando narrativa..." : "Generar Aventura"}</span>
            </button>
          </div>
        </div>

        {/* Output Sheet Panel (Right/Bottom) */}
        <div className="lg:col-span-7 space-y-6">
          {fallbackMode && (
            <div className="bg-amber-950/20 border border-amber-900/50 text-amber-400 p-3 rounded text-xs flex items-center space-x-2">
              <ShieldAlert className="w-5 h-5 text-amber-500 flex-shrink-0" />
              <span>
                <strong>Modo Offline Activo:</strong> Se ha generado de forma local utilizando plantillas narrativas pre-configuradas. ¡La app funciona al 100% sin internet!
              </span>
            </div>
          )}

          {errorMsg && (
            <div className="bg-red-950/20 border border-red-900/50 text-red-400 p-4 rounded text-sm">
              {errorMsg}
            </div>
          )}

          {(generatedAdv || centralConflict) ? (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-[#1A1A1A] p-6 rounded border border-[#333] space-y-5"
            >
              {/* Undo/Redo Toolbar */}
              <div className="flex items-center justify-between bg-[#111] p-2.5 rounded border border-[#2d2d2d]">
                <div className="flex items-center gap-1.5 text-xs text-[#888]">
                  <span className="font-semibold text-[#D4AF37] uppercase tracking-wider font-mono text-[10px]">Historial de Borrador:</span>
                  <span className="font-mono">{draftPointer >= 0 ? `${draftPointer + 1} / ${draftHistory.length}` : "Vacío"}</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleUndo}
                    disabled={draftPointer <= 0}
                    className="p-1.5 px-3 rounded bg-[#222] hover:bg-[#333] text-white disabled:opacity-40 disabled:hover:bg-[#222] transition flex items-center gap-1.5 text-xs font-medium cursor-pointer"
                    title="Deshacer escritura (Ctrl+Z)"
                  >
                    <Undo className="w-3.5 h-3.5 text-[#D4AF37]" />
                    <span>Deshacer</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleRedo}
                    disabled={draftPointer >= draftHistory.length - 1}
                    className="p-1.5 px-3 rounded bg-[#222] hover:bg-[#333] text-white disabled:opacity-40 disabled:hover:bg-[#222] transition flex items-center gap-1.5 text-xs font-medium cursor-pointer"
                    title="Rehacer escritura (Ctrl+Y)"
                  >
                    <Redo className="w-3.5 h-3.5 text-[#D4AF37]" />
                    <span>Rehacer</span>
                  </button>
                </div>
              </div>

              <div className="flex flex-col space-y-2">
                <label className="text-xs font-semibold text-[#888] uppercase tracking-wider">
                  Título de la Aventura
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="bg-[#0F0F0F] border border-[#333] rounded p-3 text-lg font-bold text-white focus:border-[#D4AF37] outline-none"
                  placeholder="Título de la aventura..."
                />
              </div>

              {/* Central conflict */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#888] uppercase tracking-wider block">
                  1. Conflicto Central
                </label>
                <textarea
                  rows={4}
                  value={centralConflict}
                  onChange={(e) => setCentralConflict(e.target.value)}
                  className="w-full bg-[#0F0F0F] border border-[#333] rounded p-3 text-sm text-[#E0E0E0] focus:border-[#D4AF37] outline-none"
                  placeholder="Conflicto de la aventura..."
                />
              </div>

              {/* Hooks & motivations */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#888] uppercase tracking-wider block">
                  2. Ganchos y Motivaciones
                </label>
                <textarea
                  rows={4}
                  value={hooksAndMotivations}
                  onChange={(e) => setHooksAndMotivations(e.target.value)}
                  className="w-full bg-[#0F0F0F] border border-[#333] rounded p-3 text-sm text-[#E0E0E0] focus:border-[#D4AF37] outline-none"
                  placeholder="Ganchos para los jugadores..."
                />
              </div>

              {/* Tension escalation */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#888] uppercase tracking-wider block">
                  3. Escalado de Tensiones
                </label>
                <textarea
                  rows={4}
                  value={tensionEscalation}
                  onChange={(e) => setTensionEscalation(e.target.value)}
                  className="w-full bg-[#0F0F0F] border border-[#333] rounded p-3 text-sm text-[#E0E0E0] focus:border-[#D4AF37] outline-none"
                  placeholder="Cómo escala el peligro..."
                />
              </div>

              {/* Objectives and Values */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#888] uppercase tracking-wider block">
                  4. Objetivos y Valores
                </label>
                <textarea
                  rows={4}
                  value={objectivesAndValues}
                  onChange={(e) => setObjectivesAndValues(e.target.value)}
                  className="w-full bg-[#0F0F0F] border border-[#333] rounded p-3 text-sm text-[#E0E0E0] focus:border-[#D4AF37] outline-none"
                  placeholder="Qué buscan y qué está en juego..."
                />
              </div>

              {/* Save Panel */}
              <div className="pt-3 border-t border-[#333] flex justify-end">
                <button
                  onClick={handleSave}
                  className="bg-[#D4AF37] text-black font-bold py-2.5 px-6 rounded flex items-center space-x-2 hover:bg-[#b08e28] transition active:scale-95 shadow-sm"
                >
                  <Save className="w-5 h-5" />
                  <span>Guardar Aventura</span>
                </button>
              </div>
            </motion.div>
          ) : (
            <div className="bg-[#1A1A1A] border border-[#333] border-dashed rounded p-12 text-center text-[#888]">
              <Compass className="w-12 h-12 text-[#555] mx-auto mb-4" />
              <p className="font-medium text-white">Ninguna aventura generada aún</p>
              <p className="text-sm text-[#888] mt-1 max-w-sm mx-auto">
                Configura los parámetros a la izquierda y presiona el botón para dar vida a una nueva historia épica.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Saved Adventures List */}
      <div className="mt-12 space-y-4">
        <h3 className="font-bold text-[#D4AF37] text-lg border-b border-[#333] pb-2 font-serif">Aventuras Guardadas</h3>
        {adventures.length === 0 ? (
          <p className="text-sm text-[#888] italic">Aún no hay aventuras guardadas en el sistema local.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {adventures.map((adv) => (
              <div
                key={adv.id}
                className="bg-[#1A1A1A] border border-[#333] hover:border-[#555] p-5 rounded shadow-xs transition duration-150 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between">
                    <span className="bg-[#252525] text-[#D4AF37] border border-[#333] text-[10px] font-bold px-2 py-1 rounded uppercase tracking-wider">
                      Nivel {adv.levelRange} • {adv.narrativeTone}
                    </span>
                    <button
                      onClick={() => onDeleteAdventure(adv.id)}
                      className="text-[#888] hover:text-red-400 hover:bg-red-900/20 rounded p-1 transition"
                      title="Eliminar aventura"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <h4 className="font-bold text-white mt-2 text-md">{adv.title}</h4>
                  <p className="text-xs text-[#888] font-mono mt-1">Región: {adv.environmentRegion}</p>
                  <p className="text-sm text-[#CCC] mt-2 line-clamp-3">
                    <strong>Conflicto:</strong> {adv.centralConflict}
                  </p>
                  
                  <div className="grid grid-cols-3 gap-2 mt-4 text-center bg-[#0F0F0F] border border-[#222] p-2 rounded text-xs font-mono">
                    <div>
                      <span className="block text-[#888] text-[9px] uppercase">Salas</span>
                      <strong className="text-[#D4AF37]">{adv.roomCount}</strong>
                    </div>
                    <div>
                      <span className="block text-[#888] text-[9px] uppercase">Enemigos</span>
                      <strong className="text-amber-500">{adv.enemyCount}</strong>
                    </div>
                    <div>
                      <span className="block text-[#888] text-[9px] uppercase">Complejidad</span>
                      <strong className="text-[#E0E0E0]">{adv.dungeonComplexity}</strong>
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-[#333] flex items-center justify-between">
                  {adv.storyId ? (
                    <span className="text-[11px] text-[#D4AF37] font-medium flex items-center gap-1">
                      <BookOpen className="w-3.5 h-3.5" />
                      Asociada a Historia
                    </span>
                  ) : (
                    <span className="text-[11px] text-[#888] italic">Libre (Sin asociar)</span>
                  )}
                  <button
                    onClick={() => loadAdventureToEdit(adv)}
                    className="text-[#D4AF37] hover:text-[#f3d062] font-medium text-xs flex items-center gap-1 cursor-pointer"
                  >
                    <span>Editar / Ver</span>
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
