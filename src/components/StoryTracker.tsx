/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useCallback } from "react";
import { Story, StoryEvent, Adventure, Monster, NPC, DndMap } from "../types";
import { generateContentAI } from "../lib/gemini";
import { motion, AnimatePresence } from "motion/react";
import { 
  BookOpen, Plus, Trash2, Calendar, Lightbulb, Play, AlertCircle, 
  CheckCircle2, Compass, Skull, Users, Map as MapIcon, ChevronRight, 
  ArrowRight, FileText, BarChart2, ShieldAlert, Undo, Redo, HelpCircle, X, Info, Trophy, UserCheck
} from "lucide-react";

interface StoryTrackerProps {
  stories: Story[];
  adventures: Adventure[];
  monsters: Monster[];
  npcs: NPC[];
  maps: DndMap[];
  onSaveStory: (story: Story) => void;
  onDeleteStory: (id: string) => void;
}

export default function StoryTracker({
  stories,
  adventures,
  monsters,
  npcs,
  maps,
  onSaveStory,
  onDeleteStory
}: StoryTrackerProps) {
  // Navigation inside Story Tracker
  const [activeStoryId, setActiveStoryId] = useState<string | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [showQuickGuide, setShowQuickGuide] = useState(false);

  // Form states for New Story
  const [newTitle, setNewTitle] = useState("");
  const [newSummary, setNewSummary] = useState("");

  // Story Journal input states
  const [eventTitle, setEventTitle] = useState("");
  const [eventChoices, setEventChoices] = useState("");
  const [eventLocation, setEventLocation] = useState("");
  const [eventInGameDate, setEventInGameDate] = useState("");
  const [loadingAI, setLoadingAI] = useState(false);
  const [aiSuggestion, setAiSuggestion] = useState("");
  const [aiOfflineWarn, setAiOfflineWarn] = useState(false);

  // Dedicated progress screen states
  const [activeStorySubTab, setActiveStorySubTab] = useState<"diario" | "progreso">("progreso");
  const [newGoalInput, setNewGoalInput] = useState("");
  const [newMilestoneInput, setNewMilestoneInput] = useState("");

  // --- Create Story Undo/Redo States ---
  const [storyDraftHistory, setStoryDraftHistory] = useState<{ newTitle: string; newSummary: string }[]>([]);
  const [storyDraftPointer, setStoryDraftPointer] = useState(-1);
  const isStoryUndoRedoingRef = useRef(false);

  const saveStorySnapshot = useCallback((newDraft: { newTitle: string; newSummary: string }) => {
    setStoryDraftHistory(prev => {
      const cleanHistory = prev.slice(0, storyDraftPointer + 1);
      const last = cleanHistory[cleanHistory.length - 1];
      if (last && last.newTitle === newDraft.newTitle && last.newSummary === newDraft.newSummary) {
        return prev;
      }
      const updated = [...cleanHistory, newDraft];
      if (updated.length > 30) updated.shift();
      setStoryDraftPointer(updated.length - 1);
      return updated;
    });
  }, [storyDraftPointer]);

  useEffect(() => {
    if (isStoryUndoRedoingRef.current) {
      isStoryUndoRedoingRef.current = false;
      return;
    }
    if (!newTitle.trim() && !newSummary.trim()) return;

    const timer = setTimeout(() => {
      saveStorySnapshot({ newTitle, newSummary });
    }, 800);
    return () => clearTimeout(timer);
  }, [newTitle, newSummary, saveStorySnapshot]);

  const handleStoryUndo = useCallback(() => {
    if (storyDraftPointer > 0) {
      const prevPointer = storyDraftPointer - 1;
      const prevDraft = storyDraftHistory[prevPointer];
      if (prevDraft) {
        isStoryUndoRedoingRef.current = true;
        setStoryDraftPointer(prevPointer);
        setNewTitle(prevDraft.newTitle);
        setNewSummary(prevDraft.newSummary);
      }
    }
  }, [storyDraftHistory, storyDraftPointer]);

  const handleStoryRedo = useCallback(() => {
    if (storyDraftPointer < storyDraftHistory.length - 1) {
      const nextPointer = storyDraftPointer + 1;
      const nextDraft = storyDraftHistory[nextPointer];
      if (nextDraft) {
        isStoryUndoRedoingRef.current = true;
        setStoryDraftPointer(nextPointer);
        setNewTitle(nextDraft.newTitle);
        setNewSummary(nextDraft.newSummary);
      }
    }
  }, [storyDraftHistory, storyDraftPointer]);


  // --- Event Journal Undo/Redo States ---
  const [eventDraftHistory, setEventDraftHistory] = useState<{
    eventTitle: string;
    eventChoices: string;
    eventLocation: string;
    eventInGameDate: string;
  }[]>([]);
  const [eventDraftPointer, setEventDraftPointer] = useState(-1);
  const isEventUndoRedoingRef = useRef(false);

  const saveEventSnapshot = useCallback((newDraft: {
    eventTitle: string;
    eventChoices: string;
    eventLocation: string;
    eventInGameDate: string;
  }) => {
    setEventDraftHistory(prev => {
      const cleanHistory = prev.slice(0, eventDraftPointer + 1);
      const last = cleanHistory[cleanHistory.length - 1];
      if (last &&
          last.eventTitle === newDraft.eventTitle &&
          last.eventChoices === newDraft.eventChoices &&
          last.eventLocation === newDraft.eventLocation &&
          last.eventInGameDate === newDraft.eventInGameDate) {
        return prev;
      }
      const updated = [...cleanHistory, newDraft];
      if (updated.length > 30) updated.shift();
      setEventDraftPointer(updated.length - 1);
      return updated;
    });
  }, [eventDraftPointer]);

  useEffect(() => {
    if (isEventUndoRedoingRef.current) {
      isEventUndoRedoingRef.current = false;
      return;
    }
    if (!eventTitle.trim() && !eventChoices.trim() && !eventLocation.trim() && !eventInGameDate.trim()) {
      return;
    }

    const timer = setTimeout(() => {
      saveEventSnapshot({ eventTitle, eventChoices, eventLocation, eventInGameDate });
    }, 800);
    return () => clearTimeout(timer);
  }, [eventTitle, eventChoices, eventLocation, eventInGameDate, saveEventSnapshot]);

  const handleEventUndo = useCallback(() => {
    if (eventDraftPointer > 0) {
      const prevPointer = eventDraftPointer - 1;
      const prevDraft = eventDraftHistory[prevPointer];
      if (prevDraft) {
        isEventUndoRedoingRef.current = true;
        setEventDraftPointer(prevPointer);
        setEventTitle(prevDraft.eventTitle);
        setEventChoices(prevDraft.eventChoices);
        setEventLocation(prevDraft.eventLocation);
        setEventInGameDate(prevDraft.eventInGameDate);
      }
    }
  }, [eventDraftHistory, eventDraftPointer]);

  const handleEventRedo = useCallback(() => {
    if (eventDraftPointer < eventDraftHistory.length - 1) {
      const nextPointer = eventDraftPointer + 1;
      const nextDraft = eventDraftHistory[nextPointer];
      if (nextDraft) {
        isEventUndoRedoingRef.current = true;
        setEventDraftPointer(nextPointer);
        setEventTitle(nextDraft.eventTitle);
        setEventChoices(nextDraft.eventChoices);
        setEventLocation(nextDraft.eventLocation);
        setEventInGameDate(nextDraft.eventInGameDate);
      }
    }
  }, [eventDraftHistory, eventDraftPointer]);

  // Keyboard listeners for both undo/redo states based on which form is currently focused/active
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
      const isUndo = (isMac ? e.metaKey : e.ctrlKey) && e.key.toLowerCase() === 'z' && !e.shiftKey;
      const isRedo = 
        ((isMac ? e.metaKey : e.ctrlKey) && e.key.toLowerCase() === 'y') ||
        ((isMac ? e.metaKey : e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 'z');

      if (isUndo) {
        if (showCreateForm) {
          e.preventDefault();
          handleStoryUndo();
        } else if (activeStoryId && activeStorySubTab === "diario") {
          e.preventDefault();
          handleEventUndo();
        }
      } else if (isRedo) {
        if (showCreateForm) {
          e.preventDefault();
          handleStoryRedo();
        } else if (activeStoryId && activeStorySubTab === "diario") {
          e.preventDefault();
          handleEventRedo();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    showCreateForm, activeStoryId, activeStorySubTab,
    handleStoryUndo, handleStoryRedo, handleEventUndo, handleEventRedo
  ]);

  const activeStory = stories.find(s => s.id === activeStoryId);

  // Related assets filtered by active story
  const storyAdventures = adventures.filter(a => a.storyId === activeStoryId);
  const storyMonsters = monsters.filter(m => m.storyId === activeStoryId);
  const storyNpcs = npcs.filter(n => n.storyId === activeStoryId);
  const storyMaps = maps.filter(m => m.storyId === activeStoryId);

  const handleCreateStory = () => {
    if (!newTitle.trim()) return;

    const newStory: Story = {
      id: "story_" + Math.random().toString(36).substring(2, 9),
      title: newTitle,
      summary: newSummary,
      progressPercent: 10, // Starts at 10% progress
      status: "Activa",
      events: [],
      createdAt: Date.now(),
      updatedAt: Date.now()
    };

    onSaveStory(newStory);
    setActiveStoryId(newStory.id);
    setShowCreateForm(false);
    setNewTitle("");
    setNewSummary("");
    setStoryDraftHistory([]);
    setStoryDraftPointer(-1);
  };

  // Get dynamic DM response from Gemini API or Offline Engine
  const handleAskLightbulb = async () => {
    if (!eventChoices.trim()) return;
    setLoadingAI(true);
    setAiSuggestion("");
    setAiOfflineWarn(false);

    const context = `Estamos jugando una campaña de D&D llamada "${activeStory?.title}".
Resumen de la campaña: "${activeStory?.summary}".
Los jugadores acaban de tomar la siguiente decisión/acción: "${eventChoices}".
¿Qué pasa a continuación?`;

    const systemInstruction = "Eres un Dungeon Master auxiliar ingenioso. Ofrece una respuesta narrativa emocionante, describe consecuencias inmediatas y sugiere 2 posibles complicaciones o desafíos mecánicos de D&D 5e.";

    try {
      const response = await generateContentAI(context, systemInstruction, false);
      setAiSuggestion(response);
    } catch (err) {
      console.warn("Utilizando generador de respuestas offline...");
      // Awesome offline simulation generator
      const options = [
        `¡Una consecuencia inesperada! La acción de los jugadores llama la atención de guardias locales o patrullas enemigas en la región de ${eventLocation || "los calabozos"}. Se sugiere realizar una tirada de iniciativa o una prueba de Carisma (Engaño) CD 13 para evitar el combate inmediato.`,
        `¡Excelente elección táctica! Logran desestabilizar la defensa enemiga. Un cofre o compartimento oculto se revela debido al movimiento brusco. No obstante, una trampa de gas rúnico (CD 12 Constitución) se activa si abren el contenedor sin antes inspeccionar de forma meticulosa (Percepción CD 14).`,
        `La tensión escala. Un NPC de peso en el área reacciona a su osadía. Si es amigable, les brindará una advertencia crucial sobre el monstruo del área; si es neutral u hostil, intentará chantajearlos o avisar a la horda.`,
        `¡Un giro del destino! Sus decisiones fracturan el equilibrio mágico del calabozo. Una criatura del plano elemental de la tierra o sombras surge del lodo, obstaculizando su avance directo y forzándolos a buscar una ruta alterna o combatir.`
      ];
      setAiOfflineWarn(true);
      setAiSuggestion(options[Math.floor(Math.random() * options.length)]);
    } finally {
      setLoadingAI(false);
    }
  };

  // Save new event to timeline/journal
  const handleAddEvent = () => {
    if (!activeStory) return;
    if (!eventTitle.trim() || !eventChoices.trim()) return;

    const newEvent: StoryEvent = {
      id: "evt_" + Math.random().toString(36).substring(2, 9),
      timestamp: Date.now(),
      title: eventTitle,
      choices: eventChoices,
      aiResponse: aiSuggestion || "El Dungeon Master tomó nota de las acciones y continuó la aventura.",
      location: eventLocation || undefined,
      dateInGame: eventInGameDate || undefined
    };

    // Calculate new progress percent based on events length (caps at 100%)
    const newProgress = Math.min(100, Math.max(10, (activeStory.events.length + 1) * 15));

    const updatedStory: Story = {
      ...activeStory,
      progressPercent: newProgress,
      events: [...activeStory.events, newEvent],
      updatedAt: Date.now()
    };

    onSaveStory(updatedStory);

    // Reset journal inputs
    setEventTitle("");
    setEventChoices("");
    setEventLocation("");
    setEventInGameDate("");
    setAiSuggestion("");
    
    // Clear event history
    setEventDraftHistory([]);
    setEventDraftPointer(-1);
  };

  // Change Story Status or Progress manually
  const handleUpdateStatusAndProgress = (status: "Activa" | "Completada" | "Pausada", progress: number) => {
    if (!activeStory) return;
    onSaveStory({
      ...activeStory,
      status,
      progressPercent: progress,
      updatedAt: Date.now()
    });
  };

  const handleAddGoal = () => {
    if (!activeStory || !newGoalInput.trim()) return;
    const currentGoals = activeStory.achievedGoals || [];
    onSaveStory({
      ...activeStory,
      achievedGoals: [...currentGoals, newGoalInput.trim()],
      updatedAt: Date.now()
    });
    setNewGoalInput("");
  };

  const handleRemoveGoal = (index: number) => {
    if (!activeStory) return;
    const currentGoals = activeStory.achievedGoals || [];
    onSaveStory({
      ...activeStory,
      achievedGoals: currentGoals.filter((_, idx) => idx !== index),
      updatedAt: Date.now()
    });
  };

  const handleAddMilestone = () => {
    if (!activeStory || !newMilestoneInput.trim()) return;
    const currentMilestones = activeStory.nextMilestones || [];
    onSaveStory({
      ...activeStory,
      nextMilestones: [...currentMilestones, newMilestoneInput.trim()],
      updatedAt: Date.now()
    });
    setNewMilestoneInput("");
  };

  const handleRemoveMilestone = (index: number) => {
    if (!activeStory) return;
    const currentMilestones = activeStory.nextMilestones || [];
    onSaveStory({
      ...activeStory,
      nextMilestones: currentMilestones.filter((_, idx) => idx !== index),
      updatedAt: Date.now()
    });
  };

  const handleConvertMilestoneToGoal = (milestoneText: string, milestoneIndex: number) => {
    if (!activeStory) return;
    const currentGoals = activeStory.achievedGoals || [];
    const currentMilestones = activeStory.nextMilestones || [];
    onSaveStory({
      ...activeStory,
      nextMilestones: currentMilestones.filter((_, idx) => idx !== milestoneIndex),
      achievedGoals: [...currentGoals, milestoneText],
      updatedAt: Date.now()
    });
  };

  return (
    <div className="space-y-8 max-w-5xl mx-auto px-4 py-6">
      {/* Header section */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between border-b border-[#333] pb-5 gap-4">
        <div>
          <h2 className="text-2xl font-serif font-bold text-white flex items-center gap-2">
            <BookOpen className="text-[#D4AF37] w-7 h-7" />
            Seguidor de Historias (Campañas)
          </h2>
          <p className="text-sm text-[#AAA] mt-1">
            Crea campañas completas, sigue las decisiones de los jugadores, genera resoluciones con IA y asocia monstruos, aventuras y mapas.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setShowQuickGuide(true)}
            className="border border-[#D4AF37] text-[#D4AF37] hover:bg-[#D4AF37]/15 font-semibold py-2 px-4 rounded flex items-center space-x-1.5 transition active:scale-95 shadow cursor-pointer text-sm"
          >
            <HelpCircle className="w-4 h-4" />
            <span>Guía Rápida</span>
          </button>

          {!showCreateForm && !activeStoryId && (
            <button
              onClick={() => setShowCreateForm(true)}
              className="bg-[#D4AF37] text-black font-bold py-2 px-4 rounded flex items-center space-x-1 hover:bg-[#b08e28] transition active:scale-95 shadow cursor-pointer text-sm font-sans"
            >
              <Plus className="w-5 h-5" />
              <span>Crear Historia</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Grid View */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left list of stories / New Story creation form */}
        <div className="lg:col-span-4 space-y-4">
          {showCreateForm ? (
            <div className="bg-[#1A1A1A] p-5 rounded border border-[#333] shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b border-[#333] pb-2">
                <h3 className="font-bold text-[#D4AF37] text-md">Crear Historia Nueva</h3>
                {storyDraftHistory.length > 0 && (
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={handleStoryUndo}
                      disabled={storyDraftPointer <= 0}
                      className="p-1 px-2 rounded bg-[#222] hover:bg-[#333] text-white disabled:opacity-40 transition cursor-pointer"
                      title="Deshacer (Ctrl+Z)"
                    >
                      <Undo className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={handleStoryRedo}
                      disabled={storyDraftPointer >= storyDraftHistory.length - 1}
                      className="p-1 px-2 rounded bg-[#222] hover:bg-[#333] text-white disabled:opacity-40 transition cursor-pointer"
                      title="Rehacer (Ctrl+Y)"
                    >
                      <Redo className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
              
              <div className="space-y-3 text-sm">
                <div>
                  <label className="block text-xs font-semibold text-[#888] uppercase tracking-wide mb-1">Título de la Campaña</label>
                  <input
                    type="text"
                    placeholder="Ej: El Despertar de Tiamat..."
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    className="w-full bg-[#0F0F0F] border border-[#333] rounded p-2 text-[#E0E0E0] outline-none focus:border-[#D4AF37]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#888] uppercase tracking-wide mb-1">Resumen Inicial</label>
                  <textarea
                    rows={4}
                    placeholder="Describe de qué trata la campaña, quién es el villano o cuál es el misterio a resolver..."
                    value={newSummary}
                    onChange={(e) => setNewSummary(e.target.value)}
                    className="w-full bg-[#0F0F0F] border border-[#333] rounded p-2 text-[#E0E0E0] outline-none focus:border-[#D4AF37]"
                  />
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    onClick={handleCreateStory}
                    className="flex-1 bg-[#D4AF37] hover:bg-[#b08e28] text-black font-bold py-2 px-3 rounded text-xs"
                  >
                    Crear Historia
                  </button>
                  <button
                    onClick={() => setShowCreateForm(false)}
                    className="bg-[#252525] border border-[#333] text-[#AAA] hover:bg-[#333] hover:text-white py-2 px-3 rounded text-xs"
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <h3 className="font-semibold text-[#888] text-xs uppercase tracking-wider">Tus Historias</h3>
              {stories.length === 0 ? (
                <div className="text-center p-6 border border-dashed border-[#333] rounded bg-[#1A1A1A]">
                  <BookOpen className="w-8 h-8 text-[#555] mx-auto mb-2" />
                  <p className="text-xs text-[#888]">No hay historias creadas.</p>
                </div>
              ) : (
                stories.map((story) => {
                  const isActive = activeStoryId === story.id;
                  return (
                    <button
                      key={story.id}
                      onClick={() => {
                        setActiveStoryId(story.id);
                        setAiSuggestion("");
                      }}
                      className={`w-full text-left p-4 rounded border transition flex flex-col justify-between ${
                        isActive
                          ? "border-[#D4AF37] bg-[#222] shadow-xs"
                          : "border-[#333] hover:border-[#555] bg-[#1A1A1A]"
                      }`}
                    >
                      <div className="flex justify-between items-start w-full">
                        <h4 className="font-bold text-[#E0E0E0] text-sm truncate">{story.title}</h4>
                        <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded border ${
                          story.status === "Activa" ? "bg-emerald-950/40 text-emerald-400 border-emerald-900/50" :
                          story.status === "Pausada" ? "bg-amber-950/40 text-amber-400 border-amber-900/50" :
                          "bg-[#252525] text-[#AAA] border-[#333]"
                        }`}>
                          {story.status}
                        </span>
                      </div>
                      
                      <p className="text-xs text-[#888] mt-1 line-clamp-2">{story.summary}</p>
                      
                      {/* Progress bar visualizer */}
                      <div className="mt-3 w-full">
                        <div className="flex justify-between text-[9px] text-[#555] mb-1">
                          <span>Progreso de Campaña</span>
                          <span className="text-[#D4AF37] font-mono">{story.progressPercent}%</span>
                        </div>
                        <div className="w-full bg-[#222] border border-[#333] rounded-full h-1.5">
                          <div 
                            className="bg-[#D4AF37] h-full rounded-full transition-all duration-300"
                            style={{ width: `${story.progressPercent}%` }}
                          />
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          )}
        </div>

        {/* Right Details: Inside an Active Story campaign */}
        <div className="lg:col-span-8">
          {activeStory ? (
            <div className="space-y-6">
              {/* Story Header Summary Card */}
              <div className="bg-[#1A1A1A] border border-[#333] rounded p-5 relative overflow-hidden">
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-[#D4AF37] tracking-wider">Campaña Activa</span>
                    <h3 className="font-serif font-extrabold text-white text-xl mt-1">{activeStory.title}</h3>
                  </div>
                  <button
                    onClick={() => {
                      if (confirm("¿Estás seguro de borrar esta campaña? No se perderán las aventuras de manera independiente.")) {
                        onDeleteStory(activeStory.id);
                        setActiveStoryId(null);
                      }
                    }}
                    className="text-[#888] hover:text-red-400 p-1.5 rounded hover:bg-red-900/20 transition"
                    title="Borrar historia"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>

                <p className="text-sm text-[#CCC] mt-2 italic leading-relaxed">{activeStory.summary}</p>

                {/* Progress Screen Actions & Controls */}
                <div className="mt-5 pt-4 border-t border-[#333] grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Status buttons */}
                  <div>
                    <label className="block text-[10px] font-bold text-[#888] uppercase mb-1.5">Estado</label>
                    <div className="flex gap-2">
                      {(["Activa", "Pausada", "Completada"] as const).map((st) => (
                        <button
                          key={st}
                          onClick={() => handleUpdateStatusAndProgress(st, activeStory.progressPercent)}
                          className={`text-xs px-2.5 py-1.5 rounded border font-medium transition ${
                            activeStory.status === st
                              ? "bg-[#2A2A2A] border-[#D4AF37] text-white"
                              : "bg-[#1A1A1A] border-[#333] hover:border-[#555] text-[#AAA]"
                          }`}
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Manual Progress Slider */}
                  <div>
                    <div className="flex justify-between text-[10px] font-bold text-[#888] uppercase mb-1.5">
                      <span>Progreso de Historia</span>
                      <span className="text-[#D4AF37] font-mono font-bold">{activeStory.progressPercent}%</span>
                    </div>
                    <div className="flex items-center space-x-3">
                      <input
                        type="range"
                        min="0"
                        max="100"
                        value={activeStory.progressPercent}
                        onChange={(e) => handleUpdateStatusAndProgress(activeStory.status, parseInt(e.target.value))}
                        className="w-full accent-[#D4AF37]"
                      />
                      <span className="text-xs bg-[#222] text-[#D4AF37] px-2 py-0.5 rounded border border-[#333] font-mono font-bold">
                        {activeStory.progressPercent}%
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Tab Selector for Progress Screen vs Journal */}
              <div className="flex border-b border-[#333] gap-2">
                <button
                  onClick={() => setActiveStorySubTab("progreso")}
                  className={`px-4 py-2 text-xs font-bold border-b-2 transition flex items-center gap-2 uppercase tracking-wider cursor-pointer ${
                    activeStorySubTab === "progreso"
                      ? "border-[#D4AF37] text-white bg-[#222]/30"
                      : "border-transparent text-[#888] hover:text-[#CCC]"
                  }`}
                >
                  <BarChart2 className="w-3.5 h-3.5" />
                  <span>Pantalla de Progreso</span>
                </button>
                <button
                  onClick={() => setActiveStorySubTab("diario")}
                  className={`px-4 py-2 text-xs font-bold border-b-2 transition flex items-center gap-2 uppercase tracking-wider cursor-pointer ${
                    activeStorySubTab === "diario"
                      ? "border-[#D4AF37] text-white bg-[#222]/30"
                      : "border-transparent text-[#888] hover:text-[#CCC]"
                  }`}
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Bitácora y Sucesos</span>
                </button>
              </div>

              {activeStorySubTab === "progreso" ? (
                <div className="space-y-6">
                  {/* Campaign Progress Dashboard status */}
                  <div className="bg-[#1A1A1A] p-5 rounded border border-[#333] space-y-4">
                    <h4 className="font-bold text-[#D4AF37] text-sm flex items-center gap-1.5 border-b border-[#333] pb-2 font-serif uppercase tracking-wider">
                      <Compass className="w-4 h-4 text-[#D4AF37]" />
                      Estado General de la Campaña
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="bg-[#0F0F0F] border border-[#222] p-4 rounded text-center">
                        <span className="block text-[10px] font-bold text-[#888] uppercase tracking-wide">Completado</span>
                        <div className="mt-2 text-2xl font-mono font-extrabold text-[#D4AF37]">
                          {activeStory.progressPercent}%
                        </div>
                        <div className="mt-2 w-full bg-[#1A1A1A] rounded-full h-2 overflow-hidden border border-[#333]">
                          <div 
                            className="bg-[#D4AF37] h-full rounded-full transition-all duration-300" 
                            style={{ width: `${activeStory.progressPercent}%` }}
                          />
                        </div>
                      </div>

                      <div className="bg-[#0F0F0F] border border-[#222] p-4 rounded text-center">
                        <span className="block text-[10px] font-bold text-[#888] uppercase tracking-wide">Fichas Vinculadas</span>
                        <div className="mt-2.5 flex justify-center gap-3 text-[#AAA] text-xs font-mono">
                          <div className="flex items-center gap-1">
                            <Users className="w-3.5 h-3.5 text-blue-400" />
                            <span>{storyNpcs.length} NPCs</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <Skull className="w-3.5 h-3.5 text-amber-500" />
                            <span>{storyMonsters.length} Mons</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <MapIcon className="w-3.5 h-3.5 text-emerald-400" />
                            <span>{storyMaps.length} Maps</span>
                          </div>
                        </div>
                      </div>

                      <div className="bg-[#0F0F0F] border border-[#222] p-4 rounded text-center flex flex-col justify-center items-center">
                        <span className="block text-[10px] font-bold text-[#888] uppercase tracking-wide">Diario de Sucesos</span>
                        <div className="mt-2 text-lg font-mono font-bold text-white">
                          {activeStory.events.length} Registrados
                        </div>
                        <span className="text-[9px] text-[#888] mt-1 uppercase font-bold">
                          Estado: <strong className="text-emerald-400">{activeStory.status}</strong>
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Sub-grid of Achieved Goals vs Next Milestones */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Achieved Goals Section */}
                    <div className="bg-[#1A1A1A] p-5 rounded border border-[#333] space-y-4 flex flex-col justify-between">
                      <div>
                        <h4 className="font-bold text-[#D4AF37] text-sm flex items-center gap-1.5 border-b border-[#333] pb-2 font-serif uppercase tracking-wider">
                          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                          Objetivos Logrados
                        </h4>

                        <div className="mt-3 space-y-2">
                          {(!activeStory.achievedGoals || activeStory.achievedGoals.length === 0) ? (
                            <p className="text-xs text-[#888] italic py-2">Ningún objetivo alcanzado todavía. Agrega uno o cumple hitos para mostrarlos aquí.</p>
                          ) : (
                            activeStory.achievedGoals.map((goal, idx) => (
                              <div key={idx} className="flex justify-between items-start bg-[#0F0F0F] border border-emerald-950/20 p-2.5 rounded text-xs text-[#E0E0E0]">
                                <div className="flex items-start gap-2">
                                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0 mt-0.5" />
                                  <span>{goal}</span>
                                </div>
                                <button
                                  onClick={() => handleRemoveGoal(idx)}
                                  className="text-[#666] hover:text-red-400 font-bold transition ml-2 text-[10px] cursor-pointer"
                                >
                                  Eliminar
                                </button>
                              </div>
                            ))
                          )}
                        </div>
                      </div>

                      <div className="pt-3 border-t border-[#222] mt-4">
                        <label className="block text-[9px] font-bold text-[#888] uppercase mb-1">Lograr Objetivo Manualmente</label>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            placeholder="Ej: Destruir el nido de Arpías..."
                            value={newGoalInput}
                            onChange={(e) => setNewGoalInput(e.target.value)}
                            onKeyDown={(e) => e.key === "Enter" && handleAddGoal()}
                            className="flex-1 bg-[#0F0F0F] border border-[#333] rounded p-1.5 text-xs text-white outline-none focus:border-[#D4AF37]"
                          />
                          <button
                            onClick={handleAddGoal}
                            className="bg-[#D4AF37] text-black font-bold px-3 py-1.5 rounded text-xs active:scale-95 transition cursor-pointer"
                          >
                            Lograr
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Upcoming Milestones Section */}
                    <div className="bg-[#1A1A1A] p-5 rounded border border-[#333] space-y-4 flex flex-col justify-between">
                      <div>
                        <h4 className="font-bold text-[#D4AF37] text-sm flex items-center gap-1.5 border-b border-[#333] pb-2 font-serif uppercase tracking-wider">
                          <Play className="w-4 h-4 text-amber-400" />
                          Próximos Hitos (Milestones)
                        </h4>

                        <div className="mt-3 space-y-2">
                          {(!activeStory.nextMilestones || activeStory.nextMilestones.length === 0) ? (
                            <p className="text-xs text-[#888] italic py-2">No hay hitos pendientes registrados en la planificación actual.</p>
                          ) : (
                            activeStory.nextMilestones.map((ms, idx) => (
                              <div key={idx} className="flex justify-between items-center bg-[#0F0F0F] border border-[#222] p-2.5 rounded text-xs text-[#E0E0E0]">
                                <div className="flex items-center gap-2">
                                  <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse flex-shrink-0" />
                                  <span className="truncate max-w-[120px] md:max-w-[200px]">{ms}</span>
                                </div>
                                <div className="flex gap-1.5">
                                  <button
                                    onClick={() => handleConvertMilestoneToGoal(ms, idx)}
                                    className="text-emerald-400 hover:text-emerald-300 font-bold text-[9px] bg-emerald-950/20 px-1.5 py-0.5 rounded border border-emerald-900/40 cursor-pointer"
                                    title="Cumplir hito y pasar a Objetivos"
                                  >
                                    Cumplir
                                  </button>
                                  <button
                                    onClick={() => handleRemoveMilestone(idx)}
                                    className="text-[#666] hover:text-red-400 font-bold text-[9px] cursor-pointer"
                                  >
                                    Eliminar
                                  </button>
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      </div>

                      <div className="pt-3 border-t border-[#222] mt-4">
                        <label className="block text-[9px] font-bold text-[#888] uppercase mb-1">Registrar Nuevo Hito Planeado</label>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            placeholder="Ej: Rescatar al Alquimista..."
                            value={newMilestoneInput}
                            onChange={(e) => setNewMilestoneInput(e.target.value)}
                            onKeyDown={(e) => e.key === "Enter" && handleAddMilestone()}
                            className="flex-1 bg-[#0F0F0F] border border-[#333] rounded p-1.5 text-xs text-white outline-none focus:border-[#D4AF37]"
                          />
                          <button
                            onClick={handleAddMilestone}
                            className="bg-[#D4AF37] text-black font-bold px-3 py-1.5 rounded text-xs active:scale-95 transition cursor-pointer"
                          >
                            Planear
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Progress & Timeline milestones visualization */}
                  <div className="bg-[#1A1A1A] p-6 rounded border border-[#333] space-y-4">
                    <h4 className="font-bold text-[#D4AF37] text-md flex items-center gap-1.5 border-b border-[#333] pb-2">
                      <BarChart2 className="w-5 h-5" />
                      Línea Temporal de Sucesos
                    </h4>

                    {activeStory.events.length === 0 ? (
                      <p className="text-xs text-[#888] italic">No hay sucesos en la línea temporal todavía. Añade un evento del diario abajo para construir la cronología.</p>
                    ) : (
                      <div className="relative border-l-2 border-[#333] pl-4 ml-2 space-y-5">
                        {activeStory.events.map((evt, idx) => (
                          <div key={evt.id} className="relative">
                            {/* Dot */}
                            <span className="absolute -left-[21px] top-1 w-2.5 h-2.5 rounded-full bg-[#D4AF37] ring-4 ring-[#1A1A1A]" />
                            <div className="bg-[#0F0F0F] p-4 rounded border border-[#222] text-sm">
                              <div className="flex justify-between items-start flex-wrap gap-1">
                                <span className="font-bold text-white">{evt.title}</span>
                                <div className="flex gap-2 text-[10px] font-mono text-[#888] uppercase">
                                  {evt.dateInGame && <span>📅 {evt.dateInGame}</span>}
                                  {evt.location && <span>📍 {evt.location}</span>}
                                </div>
                              </div>
                              
                              <p className="text-xs text-[#CCC] mt-1.5">
                                <strong className="text-[#888]">Decisiones de los Jugadores:</strong> {evt.choices}
                              </p>
                              <div className="mt-2 bg-[#222]/60 p-2.5 rounded text-xs text-[#EEE] border border-[#333] italic">
                                <strong className="text-[#D4AF37] not-italic">Respuesta del DM (IA):</strong> {evt.aiResponse}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Add New Event (DM Diario) with AI Lightbulb Helper */}
                  <div className="bg-[#1A1A1A] p-6 rounded border border-[#333] space-y-4">
                    <div className="flex items-center justify-between border-b border-[#333] pb-2">
                      <h4 className="font-bold text-[#D4AF37] text-md">Diario del Dungeon Master</h4>
                      {eventDraftHistory.length > 0 && (
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] text-[#888] font-mono mr-1">Borrador:</span>
                          <button
                            type="button"
                            onClick={handleEventUndo}
                            disabled={eventDraftPointer <= 0}
                            className="p-1 px-2.5 rounded bg-[#222] hover:bg-[#333] text-white disabled:opacity-40 transition flex items-center gap-1 text-xs cursor-pointer"
                            title="Deshacer (Ctrl+Z)"
                          >
                            <Undo className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={handleEventRedo}
                            disabled={eventDraftPointer >= eventDraftHistory.length - 1}
                            className="p-1 px-2.5 rounded bg-[#222] hover:bg-[#333] text-white disabled:opacity-40 transition flex items-center gap-1 text-xs cursor-pointer"
                            title="Rehacer (Ctrl+Y)"
                          >
                            <Redo className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                    
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-[10px] font-bold text-[#888] uppercase mb-1">Título del Evento / Hito</label>
                          <input
                            type="text"
                            placeholder="Ej: El Asalto a las Puertas..."
                            value={eventTitle}
                            onChange={(e) => setEventTitle(e.target.value)}
                            className="w-full bg-[#0F0F0F] border border-[#333] rounded p-2 text-xs text-[#E0E0E0] outline-none focus:border-[#D4AF37]"
                          />
                        </div>
                        
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block text-[10px] font-bold text-[#888] uppercase mb-1">Localización (O dónde)</label>
                            <input
                              type="text"
                              placeholder="Ej: Calabozo Fila 3..."
                              value={eventLocation}
                              onChange={(e) => setEventLocation(e.target.value)}
                              className="w-full bg-[#0F0F0F] border border-[#333] rounded p-2 text-xs text-[#E0E0E0] outline-none"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold text-[#888] uppercase mb-1">Fecha In-game (Cuándo)</label>
                            <input
                              type="text"
                              placeholder="Ej: Día 4, Noche..."
                              value={eventInGameDate}
                              onChange={(e) => setEventInGameDate(e.target.value)}
                              className="w-full bg-[#0F0F0F] border border-[#333] rounded p-2 text-xs text-[#E0E0E0] outline-none"
                            />
                          </div>
                        </div>
                      </div>

                      <div>
                        <div className="flex justify-between items-center mb-1">
                          <label className="block text-[10px] font-bold text-[#888] uppercase">¿Qué deciden hacer los jugadores?</label>
                          
                          {/* AI Lightbulb Helper button */}
                          <button
                            onClick={handleAskLightbulb}
                            disabled={loadingAI || !eventChoices.trim()}
                            className="flex items-center space-x-1 text-xs text-amber-400 font-bold bg-amber-950/20 hover:bg-amber-900/30 py-1 px-2.5 rounded border border-amber-900/50 transition disabled:opacity-50 cursor-pointer"
                          >
                            <Lightbulb className="w-3.5 h-3.5" />
                            <span>{loadingAI ? "Pensando..." : "Consejo de DM (IA)"}</span>
                          </button>
                        </div>

                        <textarea
                          rows={3}
                          placeholder="DM, describe las acciones de los jugadores. Por ejemplo: 'Los jugadores decidieron derribar la puerta con fuerza de fuerza, ignorando las rúnas mágicas'..."
                          value={eventChoices}
                          onChange={(e) => setEventChoices(e.target.value)}
                          className="w-full bg-[#0F0F0F] border border-[#333] rounded p-2.5 text-xs text-[#E0E0E0] outline-none focus:border-[#D4AF37] font-sans"
                        />
                      </div>

                      {/* AI Response Display inside helper */}
                      {aiSuggestion && (
                        <div className="bg-[#2A2315]/40 border border-amber-900/50 p-4 rounded space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-amber-300 uppercase flex items-center gap-1">
                              <Lightbulb className="w-4 h-4 text-amber-400" />
                              Sugerencia de DM auxiliar
                            </span>
                            {aiOfflineWarn && (
                              <span className="text-[10px] text-amber-400 italic bg-amber-950/60 px-1.5 py-0.5 rounded border border-amber-900/30">Offline Fallback</span>
                            )}
                          </div>
                          <p className="text-xs text-amber-200 font-sans whitespace-pre-line leading-relaxed italic">
                            {aiSuggestion}
                          </p>
                        </div>
                      )}

                      {/* Add Event button */}
                      <div className="flex justify-end pt-2">
                        <button
                          onClick={handleAddEvent}
                          disabled={!eventTitle.trim() || !eventChoices.trim()}
                          className="bg-[#D4AF37] text-black font-bold py-2 px-6 rounded text-xs flex items-center space-x-1.5 hover:bg-[#b08e28] disabled:bg-[#222] disabled:text-[#555] transition cursor-pointer"
                        >
                          <Plus className="w-4 h-4" />
                          <span>Registrar Sucesos en Campaña</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Story Complete View (Assets related to this story) */}
              <div className="border border-[#333] rounded p-5 bg-[#1A1A1A] space-y-4">
                <h4 className="font-bold text-[#D4AF37] text-md border-b border-[#333] pb-2">Fichas & Elementos de la Campaña</h4>
                <p className="text-xs text-[#888]">Crea fichas en sus respectivas pantallas y selecciona asociarlos a esta campaña para agrupar todo.</p>
                
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  {/* Adventures */}
                  <div className="bg-[#0F0F0F] p-3.5 rounded border border-[#222] text-center">
                    <Compass className="w-6 h-6 text-[#D4AF37] mx-auto" />
                    <span className="block font-bold text-white text-sm mt-1">{storyAdventures.length}</span>
                    <span className="text-[10px] text-[#888] uppercase font-bold mt-0.5 block">Aventuras</span>
                  </div>

                  {/* Monsters */}
                  <div className="bg-[#0F0F0F] p-3.5 rounded border border-[#222] text-center">
                    <Skull className="w-6 h-6 text-amber-500 mx-auto" />
                    <span className="block font-bold text-white text-sm mt-1">{storyMonsters.length}</span>
                    <span className="text-[10px] text-[#888] uppercase font-bold mt-0.5 block">Monstruos</span>
                  </div>

                  {/* NPCs */}
                  <div className="bg-[#0F0F0F] p-3.5 rounded border border-[#222] text-center">
                    <Users className="w-6 h-6 text-emerald-400 mx-auto" />
                    <span className="block font-bold text-white text-sm mt-1">{storyNpcs.length}</span>
                    <span className="text-[10px] text-[#888] uppercase font-bold mt-0.5 block">NPCs</span>
                  </div>

                  {/* Maps */}
                  <div className="bg-[#0F0F0F] p-3.5 rounded border border-[#222] text-center">
                    <MapIcon className="w-6 h-6 text-blue-400 mx-auto" />
                    <span className="block font-bold text-white text-sm mt-1">{storyMaps.length}</span>
                    <span className="text-[10px] text-[#888] uppercase font-bold mt-0.5 block">Mapas</span>
                  </div>
                </div>

                {/* Show detailed linked assets names list */}
                {(storyAdventures.length > 0 || storyMonsters.length > 0 || storyNpcs.length > 0 || storyMaps.length > 0) && (
                  <div className="bg-[#0F0F0F] p-4 rounded border border-[#222] space-y-3 text-xs text-[#CCC]">
                    <h5 className="font-bold border-b border-[#333] pb-1 text-[#D4AF37]">Inventario del Master en esta historia:</h5>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {storyAdventures.length > 0 && (
                        <div>
                          <strong className="text-[#D4AF37] font-mono">Aventuras:</strong>
                          <ul className="list-disc pl-4 mt-1 space-y-0.5 text-[#AAA]">
                            {storyAdventures.map(a => <li key={a.id}>{a.title}</li>)}
                          </ul>
                        </div>
                      )}
                      {storyMonsters.length > 0 && (
                        <div>
                          <strong className="text-amber-400 font-mono">Bestias / Monstruos:</strong>
                          <ul className="list-disc pl-4 mt-1 space-y-0.5 text-[#AAA]">
                            {storyMonsters.map(m => <li key={m.id}>{m.name} (CR {m.challengeRating})</li>)}
                          </ul>
                        </div>
                      )}
                      {storyNpcs.length > 0 && (
                        <div>
                          <strong className="text-emerald-400 font-mono">Personajes (NPCs):</strong>
                          <ul className="list-disc pl-4 mt-1 space-y-0.5 text-[#AAA]">
                            {storyNpcs.map(n => <li key={n.id}>{n.name} - {n.roleOccupation}</li>)}
                          </ul>
                        </div>
                      )}
                      {storyMaps.length > 0 && (
                        <div>
                          <strong className="text-blue-400 font-mono">Mapas de Grilla:</strong>
                          <ul className="list-disc pl-4 mt-1 space-y-0.5 text-[#AAA]">
                            {storyMaps.map(m => <li key={m.id}>{m.name} ({m.terrainType})</li>)}
                          </ul>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="bg-[#1A1A1A] border border-[#333] border-dashed rounded p-12 text-center text-[#888]">
              <BookOpen className="w-12 h-12 text-[#555] mx-auto mb-4" />
              <p className="font-medium text-white">Ninguna campaña seleccionada</p>
              <p className="text-sm text-[#888] mt-1 max-w-sm mx-auto">
                Selecciona una de las historias activas a la izquierda o crea una nueva campaña para llevar el diario completo del juego.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Quick Guide Modal */}
      <AnimatePresence>
        {showQuickGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.7 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black"
              onClick={() => setShowQuickGuide(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              transition={{ type: "spring", duration: 0.4 }}
              className="relative w-full max-w-2xl bg-[#1A1A1A] border border-[#D4AF37] rounded-lg shadow-2xl p-6 md:p-8 text-[#E0E0E0] overflow-y-auto max-h-[90vh]"
            >
              {/* Close Button */}
              <button
                onClick={() => setShowQuickGuide(false)}
                className="absolute top-4 right-4 p-1.5 rounded-full bg-black/40 border border-[#333] hover:text-[#D4AF37] transition text-slate-400 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="space-y-6">
                {/* Header */}
                <div className="border-b border-[#333] pb-4">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-[#D4AF37] flex items-center gap-1">
                    <Info className="w-3.5 h-3.5" />
                    Tutorial Oficial para Dungeon Masters
                  </span>
                  <h3 className="text-2xl font-serif font-bold text-white mt-1">
                    Guía Rápida: Configura tu Campaña
                  </h3>
                  <p className="text-xs text-[#AAA] mt-0.5">
                    Un paso a paso ideal para DM primerizos o campañas de nivel de iniciación.
                  </p>
                </div>

                {/* Steps List */}
                <div className="space-y-5">
                  {/* Step 1 */}
                  <div className="flex items-start gap-3.5">
                    <span className="w-7 h-7 rounded-full bg-[#D4AF37]/10 border border-[#D4AF37] text-[#D4AF37] font-bold text-sm flex items-center justify-center shrink-0 mt-0.5">
                      1
                    </span>
                    <div>
                      <h4 className="font-bold text-white text-sm flex items-center gap-1.5">
                        <BookOpen className="w-4 h-4 text-[#D4AF37]" />
                        Crea la Campaña Base
                      </h4>
                      <p className="text-xs text-[#AAA] mt-1">
                        Utiliza el botón <strong>"Crear Historia"</strong> en este panel. Dale un título descriptivo y un resumen inicial de la trama (ej. <em>"Misterio de las catacumbas bajo la posada"</em>). Esta actuará como el contenedor general del diario.
                      </p>
                    </div>
                  </div>

                  {/* Step 2 */}
                  <div className="flex items-start gap-3.5">
                    <span className="w-7 h-7 rounded-full bg-[#D4AF37]/10 border border-[#D4AF37] text-[#D4AF37] font-bold text-sm flex items-center justify-center shrink-0 mt-0.5">
                      2
                    </span>
                    <div>
                      <h4 className="font-bold text-white text-sm flex items-center gap-1.5">
                        <Compass className="w-4 h-4 text-orange-400" />
                        Genera un Encuentro Tutorial
                      </h4>
                      <p className="text-xs text-[#AAA] mt-1">
                        Ve al <strong>"Creador de Aventuras"</strong> en el menú lateral. Elige un rango de nivel y selecciona <strong>"Nivel 0 / Tutorial"</strong>. Elige un enfoque de aprendizaje (combate, magia o exploración) y asócialo a la historia creada para guiar mecánicas y reglas específicas al vuelo.
                      </p>
                    </div>
                  </div>

                  {/* Step 3 */}
                  <div className="flex items-start gap-3.5">
                    <span className="w-7 h-7 rounded-full bg-[#D4AF37]/10 border border-[#D4AF37] text-[#D4AF37] font-bold text-sm flex items-center justify-center shrink-0 mt-0.5">
                      3
                    </span>
                    <div>
                      <h4 className="font-bold text-white text-sm flex items-center gap-1.5">
                        <UserCheck className="w-4 h-4 text-blue-400" />
                        Registra a los Héroes
                      </h4>
                      <p className="text-xs text-[#AAA] mt-1">
                        Ve a la pestaña de <strong>"Personajes"</strong>. Puedes crear aventureros manualmente o <strong>importar hojas desde Nivel 20</strong> simplemente copiando y pegando el texto de exportación o JSON para agilizar el inicio del juego.
                      </p>
                    </div>
                  </div>

                  {/* Step 4 */}
                  <div className="flex items-start gap-3.5">
                    <span className="w-7 h-7 rounded-full bg-[#D4AF37]/10 border border-[#D4AF37] text-[#D4AF37] font-bold text-sm flex items-center justify-center shrink-0 mt-0.5">
                      4
                    </span>
                    <div>
                      <h4 className="font-bold text-white text-sm flex items-center gap-1.5">
                        <Skull className="w-4 h-4 text-amber-500" />
                        Genera Enemigos y el Mapa Táctico
                      </h4>
                      <p className="text-xs text-[#AAA] mt-1">
                        Usa el <strong>"Creador de Monstruos"</strong> para dar vida a las amenazas de tus mazmorras, y diséñales una cuadrícula visual interactiva con el <strong>"Generador de Mapas"</strong> donde dibujarás muros, pisos, cofres y trampas.
                      </p>
                    </div>
                  </div>

                  {/* Step 5 */}
                  <div className="flex items-start gap-3.5">
                    <span className="w-7 h-7 rounded-full bg-[#D4AF37]/10 border border-[#D4AF37] text-[#D4AF37] font-bold text-sm flex items-center justify-center shrink-0 mt-0.5">
                      5
                    </span>
                    <div>
                      <h4 className="font-bold text-white text-sm flex items-center gap-1.5">
                        <Trophy className="w-4 h-4 text-yellow-400" />
                        Completa y Archiva tu Campaña
                      </h4>
                      <p className="text-xs text-[#AAA] mt-1">
                        Una vez los jugadores triunfen o mueran honorablemente, dirígete a <strong>"Aventuras Completadas"</strong>. Marca la aventura como completada, selecciona los héroes triunfantes que sobrevivieron de tu base de datos, y guarda una crónica escrita para inmortalizar su legado.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Footer Tip */}
                <div className="bg-black/40 border border-[#333] rounded-lg p-3.5 text-xs text-[#AAA] flex items-start gap-2.5">
                  <Lightbulb className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
                  <p>
                    <strong>Consejo del DM:</strong> En el diario de la campaña activa, puedes pulsar el botón de bombilla <em className="text-[#D4AF37]">"Ayuda de Reglas IA"</em> tras registrar los sucesos para que un consejero te sugiera pruebas de dados, dificultades y cómo aplicar reglas D&D de forma dinámica.
                  </p>
                </div>

                <button
                  onClick={() => setShowQuickGuide(false)}
                  className="w-full bg-[#D4AF37] text-black font-bold py-2.5 rounded hover:bg-[#b08e28] transition text-sm cursor-pointer"
                >
                  ¡Entendido! Volver al Tablero
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
