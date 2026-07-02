/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useCallback } from "react";
import { Character, AbilityScores } from "../types";
import { motion, AnimatePresence } from "motion/react";
import { 
  Plus, Trash2, Import, Award, Sparkles, User, Save, Shield, 
  Heart, Zap, Undo, Redo, FileJson, Link, HelpCircle, UserCheck
} from "lucide-react";

interface CharacterCreatorProps {
  characters: Character[];
  onSaveCharacter: (character: Character) => void;
  onDeleteCharacter: (id: string) => void;
}

interface DraftState {
  name: string;
  race: string;
  charClass: string;
  level: number;
  hp: number;
  ac: number;
  abilityScores: AbilityScores;
  background: string;
  externalLink: string;
  notes: string;
}

export default function CharacterCreator({
  characters,
  onSaveCharacter,
  onDeleteCharacter
}: CharacterCreatorProps) {
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingCharacterId, setEditingCharacterId] = useState<string | null>(null);

  // Core Form States
  const [name, setName] = useState("");
  const [race, setRace] = useState("");
  const [charClass, setCharClass] = useState("");
  const [level, setLevel] = useState(1);
  const [hp, setHp] = useState(10);
  const [ac, setAc] = useState(10);
  const [abilityScores, setAbilityScores] = useState<AbilityScores>({
    str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10
  });
  const [background, setBackground] = useState("");
  const [externalLink, setExternalLink] = useState("");
  const [notes, setNotes] = useState("");

  // Import states
  const [importText, setImportText] = useState("");
  const [importError, setImportError] = useState("");
  const [showImportHelp, setShowImportHelp] = useState(false);
  const [isLoadingLink, setIsLoadingLink] = useState(false);
  const [linkError, setLinkError] = useState("");

  // Undo/Redo states
  const [draftHistory, setDraftHistory] = useState<DraftState[]>([]);
  const [draftPointer, setDraftPointer] = useState(-1);
  const isUndoRedoingRef = useRef(false);

  const saveSnapshot = useCallback((newDraft: DraftState) => {
    setDraftHistory(prev => {
      const cleanHistory = prev.slice(0, draftPointer + 1);
      const last = cleanHistory[cleanHistory.length - 1];
      if (
        last &&
        last.name === newDraft.name &&
        last.race === newDraft.race &&
        last.charClass === newDraft.charClass &&
        last.level === newDraft.level &&
        last.hp === newDraft.hp &&
        last.ac === newDraft.ac &&
        JSON.stringify(last.abilityScores) === JSON.stringify(newDraft.abilityScores) &&
        last.background === newDraft.background &&
        last.externalLink === newDraft.externalLink &&
        last.notes === newDraft.notes
      ) {
        return prev;
      }
      const updated = [...cleanHistory, newDraft];
      if (updated.length > 30) updated.shift();
      setDraftPointer(updated.length - 1);
      return updated;
    });
  }, [draftPointer]);

  useEffect(() => {
    if (isUndoRedoingRef.current) {
      isUndoRedoingRef.current = false;
      return;
    }
    if (!name.trim() && !charClass.trim()) return;

    const timer = setTimeout(() => {
      saveSnapshot({
        name, race, charClass, level, hp, ac, abilityScores, background, externalLink, notes
      });
    }, 800);
    return () => clearTimeout(timer);
  }, [name, race, charClass, level, hp, ac, abilityScores, background, externalLink, notes, saveSnapshot]);

  const handleUndo = useCallback(() => {
    if (draftPointer > 0) {
      const prevPointer = draftPointer - 1;
      const prevDraft = draftHistory[prevPointer];
      if (prevDraft) {
        isUndoRedoingRef.current = true;
        setDraftPointer(prevPointer);
        setName(prevDraft.name);
        setRace(prevDraft.race);
        setCharClass(prevDraft.charClass);
        setLevel(prevDraft.level);
        setHp(prevDraft.hp);
        setAc(prevDraft.ac);
        setAbilityScores(prevDraft.abilityScores);
        setBackground(prevDraft.background);
        setExternalLink(prevDraft.externalLink);
        setNotes(prevDraft.notes);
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
        setName(nextDraft.name);
        setRace(nextDraft.race);
        setCharClass(nextDraft.charClass);
        setLevel(nextDraft.level);
        setHp(nextDraft.hp);
        setAc(nextDraft.ac);
        setAbilityScores(nextDraft.abilityScores);
        setBackground(nextDraft.background);
        setExternalLink(nextDraft.externalLink);
        setNotes(nextDraft.notes);
      }
    }
  }, [draftHistory, draftPointer]);

  // Keyboard shortcut listener (Ctrl+Z / Ctrl+Y)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!showCreateForm) return;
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
  }, [handleUndo, handleRedo, showCreateForm]);

  const initHistory = (char: DraftState) => {
    isUndoRedoingRef.current = true;
    setDraftHistory([char]);
    setDraftPointer(0);
  };

  const handleSave = () => {
    if (!name.trim()) return;
    const character: Character = {
      id: editingCharacterId || `char_${Date.now()}`,
      name: name.trim(),
      race: race.trim() || "Desconocida",
      charClass: charClass.trim() || "Aventurero",
      level: Number(level) || 1,
      hp: Number(hp) || 10,
      ac: Number(ac) || 10,
      abilityScores,
      background: background.trim(),
      externalLink: externalLink.trim(),
      notes: notes.trim(),
      createdAt: Date.now()
    };
    onSaveCharacter(character);
    resetForm();
  };

  const resetForm = () => {
    setName("");
    setRace("");
    setCharClass("");
    setLevel(1);
    setHp(10);
    setAc(10);
    setAbilityScores({ str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 });
    setBackground("");
    setExternalLink("");
    setNotes("");
    setEditingCharacterId(null);
    setShowCreateForm(false);
    setDraftHistory([]);
    setDraftPointer(-1);
    setImportText("");
    setImportError("");
  };

  const loadCharacterToEdit = (char: Character) => {
    setEditingCharacterId(char.id);
    setName(char.name);
    setRace(char.race);
    setCharClass(char.charClass);
    setLevel(char.level);
    setHp(char.hp);
    setAc(char.ac);
    setAbilityScores(char.abilityScores);
    setBackground(char.background || "");
    setExternalLink(char.externalLink || "");
    setNotes(char.notes || "");
    setShowCreateForm(true);

    initHistory({
      name: char.name,
      race: char.race,
      charClass: char.charClass,
      level: char.level,
      hp: char.hp,
      ac: char.ac,
      abilityScores: char.abilityScores,
      background: char.background || "",
      externalLink: char.externalLink || "",
      notes: char.notes || ""
    });
  };

  // Level 20 JSON/Text intelligent parser
  const handleImport = () => {
    setImportError("");
    const text = importText.trim();
    if (!text) {
      setImportError("Por favor, pega el contenido a importar.");
      return;
    }

    try {
      // 1. Try parsing as JSON
      if (text.startsWith("{")) {
        const data = JSON.parse(text);
        
        // Extract fields mapping level20 / standard JSON structures
        const importedName = data.name || data.nombre || data.characterName || "";
        const importedRace = data.race || data.raza || (data.race?.name) || "";
        const importedClass = data.charClass || data.clase || (data.classes?.[0]?.name) || (data.class) || "";
        const importedLevel = data.level || data.nivel || (data.classes?.[0]?.level) || 1;
        const importedHp = data.hp || data.hitPoints || data.maxHp || data.pg || data.puntos_golpe || 10;
        const importedAc = data.ac || data.armorClass || data.ca || data.clase_armadura || 10;
        
        let stats: AbilityScores = { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 };
        const importedStats = data.abilityScores || data.atributos || data.stats || data.abilities;
        if (importedStats) {
          stats.str = importedStats.str ?? importedStats.fuerza ?? importedStats.FUE ?? stats.str;
          stats.dex = importedStats.dex ?? importedStats.destreza ?? importedStats.DES ?? stats.dex;
          stats.con = importedStats.con ?? importedStats.constitucion ?? importedStats.CON ?? stats.con;
          stats.int = importedStats.int ?? importedStats.inteligencia ?? importedStats.INT ?? stats.int;
          stats.wis = importedStats.wis ?? importedStats.sabiduria ?? importedStats.SAB ?? stats.wis;
          stats.cha = importedStats.cha ?? importedStats.carisma ?? importedStats.CAR ?? stats.cha;
        }

        const importedBackground = data.background || data.trasfondo || "";
        const importedNotes = data.notes || data.notas || data.biography || "";
        const importedLink = data.externalLink || data.link || "";

        if (!importedName) {
          throw new Error("El JSON no tiene un campo 'name' o 'nombre' válido.");
        }

        setName(String(importedName));
        setRace(String(importedRace));
        setCharClass(String(importedClass));
        setLevel(Number(importedLevel) || 1);
        setHp(Number(importedHp) || 10);
        setAc(Number(importedAc) || 10);
        setAbilityScores(stats);
        setBackground(String(importedBackground));
        setNotes(String(importedNotes));
        if (importedLink) setExternalLink(String(importedLink));

        setImportText("");
        setImportError("");
        initHistory({
          name: String(importedName),
          race: String(importedRace),
          charClass: String(importedClass),
          level: Number(importedLevel) || 1,
          hp: Number(importedHp) || 10,
          ac: Number(importedAc) || 10,
          abilityScores: stats,
          background: String(importedBackground),
          externalLink: String(importedLink),
          notes: String(importedNotes)
        });
        return;
      }

      // 2. Try parsing as Text (Level 20 text exports or copy-paste sheets)
      // Line by line scanning
      const lines = text.split("\n");
      let extractedName = "";
      let extractedClass = "";
      let extractedRace = "";
      let extractedLevel = 1;
      let extractedHp = 10;
      let extractedAc = 10;
      let stats: AbilityScores = { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 };

      lines.forEach(line => {
        const clean = line.trim();
        // Name pattern
        if (clean.toLowerCase().startsWith("nombre:") || clean.toLowerCase().startsWith("personaje:")) {
          extractedName = clean.split(":")[1].trim();
        }
        // Class and race
        else if (clean.toLowerCase().startsWith("clase:") || clean.toLowerCase().startsWith("clase de personaje:")) {
          extractedClass = clean.split(":")[1].trim();
        }
        else if (clean.toLowerCase().startsWith("raza:")) {
          extractedRace = clean.split(":")[1].trim();
        }
        // level
        else if (clean.toLowerCase().startsWith("nivel:") || clean.toLowerCase().startsWith("level:")) {
          extractedLevel = parseInt(clean.split(":")[1].trim()) || 1;
        }
        // ac
        else if (clean.toLowerCase().startsWith("ca:") || clean.toLowerCase().startsWith("ac:") || clean.toLowerCase().startsWith("clase de armadura:")) {
          extractedAc = parseInt(clean.split(":")[1].trim()) || 10;
        }
        // hp
        else if (clean.toLowerCase().startsWith("pg:") || clean.toLowerCase().startsWith("hp:") || clean.toLowerCase().startsWith("puntos de golpe:")) {
          extractedHp = parseInt(clean.split(":")[1].trim()) || 10;
        }
        // Stats parsing e.g. "FUE: 15 (+2)" or "Fuerza: 14"
        else if (clean.toUpperCase().startsWith("FUE:") || clean.toLowerCase().startsWith("fuerza:")) {
          const match = clean.match(/\d+/);
          if (match) stats.str = parseInt(match[0]);
        }
        else if (clean.toUpperCase().startsWith("DES:") || clean.toLowerCase().startsWith("destreza:")) {
          const match = clean.match(/\d+/);
          if (match) stats.dex = parseInt(match[0]);
        }
        else if (clean.toUpperCase().startsWith("CON:") || clean.toLowerCase().startsWith("constitucion:") || clean.toLowerCase().startsWith("constitución:")) {
          const match = clean.match(/\d+/);
          if (match) stats.con = parseInt(match[0]);
        }
        else if (clean.toUpperCase().startsWith("INT:") || clean.toLowerCase().startsWith("inteligencia:")) {
          const match = clean.match(/\d+/);
          if (match) stats.int = parseInt(match[0]);
        }
        else if (clean.toUpperCase().startsWith("SAB:") || clean.toLowerCase().startsWith("sabiduria:") || clean.toLowerCase().startsWith("sabiduría:")) {
          const match = clean.match(/\d+/);
          if (match) stats.wis = parseInt(match[0]);
        }
        else if (clean.toUpperCase().startsWith("CAR:") || clean.toLowerCase().startsWith("carisma:")) {
          const match = clean.match(/\d+/);
          if (match) stats.cha = parseInt(match[0]);
        }
      });

      // Let's fallback to search for words in the first line if name not found
      if (!extractedName && lines[0]) {
        extractedName = lines[0].substring(0, 30).trim();
      }

      if (!extractedName) {
        throw new Error("No se pudo detectar el nombre del personaje en el texto.");
      }

      setName(extractedName);
      if (extractedClass) setCharClass(extractedClass);
      if (extractedRace) setRace(extractedRace);
      setLevel(extractedLevel);
      setHp(extractedHp);
      setAc(extractedAc);
      setAbilityScores(stats);
      setImportText("");
      setImportError("");
      
      initHistory({
        name: extractedName,
        race: extractedRace || race,
        charClass: extractedClass || charClass,
        level: extractedLevel,
        hp: extractedHp,
        ac: extractedAc,
        abilityScores: stats,
        background,
        externalLink,
        notes: "Importado de hoja de texto"
      });

    } catch (err: any) {
      setImportError(`Error al procesar: ${err.message || "Formato no reconocido"}. Asegúrate de pegar un JSON válido de Nivel 20 o una hoja de personaje formateada por líneas.`);
    }
  };

  const handleLoadFromLink = async () => {
    setLinkError("");
    if (!externalLink.trim()) {
      setLinkError("Introduce un enlace de Nivel 20 para importar.");
      return;
    }

    setIsLoadingLink(true);
    try {
      const res = await fetch("/api/nivel20/parse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: externalLink.trim() })
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || "Error al conectar con el servidor.");
      }

      const data = await res.json();
      if (data.character) {
        const char = data.character;
        setName(char.name || "");
        setRace(char.race || "");
        setCharClass(char.charClass || "");
        setLevel(Number(char.level) || 1);
        setHp(Number(char.hp) || 10);
        setAc(Number(char.ac) || 10);
        if (char.abilityScores) {
          setAbilityScores({
            str: Number(char.abilityScores.str) || 10,
            dex: Number(char.abilityScores.dex) || 10,
            con: Number(char.abilityScores.con) || 10,
            int: Number(char.abilityScores.int) || 10,
            wis: Number(char.abilityScores.wis) || 10,
            cha: Number(char.abilityScores.cha) || 10,
          });
        }
        setBackground(char.background || "");
        setNotes(char.notes || "");
        
        // Save history state
        initHistory({
          name: char.name || "",
          race: char.race || "",
          charClass: char.charClass || "",
          level: Number(char.level) || 1,
          hp: Number(char.hp) || 10,
          ac: Number(char.ac) || 10,
          abilityScores: char.abilityScores || { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
          background: char.background || "",
          externalLink: externalLink.trim(),
          notes: char.notes || ""
        });
      } else {
        throw new Error("No se devolvieron datos estructurados del personaje.");
      }
    } catch (err: any) {
      console.error(err);
      setLinkError(err.message || "No se pudo cargar el personaje. Asegúrate de que el enlace sea público.");
    } finally {
      setIsLoadingLink(false);
    }
  };

  const calculateModifier = (score: number) => {
    const mod = Math.floor((score - 10) / 2);
    return mod >= 0 ? `+${mod}` : `${mod}`;
  };

  return (
    <div className="space-y-8 max-w-5xl mx-auto px-4 py-6 text-[#E0E0E0]">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-[#333] pb-5">
        <div>
          <h2 className="text-2xl font-serif font-bold text-white flex items-center gap-2">
            <UserCheck className="text-[#D4AF37] w-7 h-7" />
            Repositorio de Personajes
          </h2>
          <p className="text-sm text-[#AAA] mt-1">
            Crea y gestiona la hoja de los aventureros. Importa borradores de plataformas externas como Nivel 20 o configúralos manualmente.
          </p>
        </div>

        {!showCreateForm && (
          <button
            onClick={() => setShowCreateForm(true)}
            className="bg-[#D4AF37] text-black font-bold py-2 px-4 rounded flex items-center space-x-1.5 hover:bg-[#b08e28] transition active:scale-95 shadow"
          >
            <Plus className="w-5 h-5" />
            <span>Crear Personaje</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Side: Create/Edit Form or Fast Import */}
        {showCreateForm && (
          <div className="lg:col-span-6 space-y-6">
            <div className="bg-[#1A1A1A] p-6 rounded border border-[#D4AF37] shadow-lg space-y-5">
              {/* Toolbar */}
              <div className="flex items-center justify-between border-b border-[#333] pb-2.5">
                <h3 className="font-bold text-[#D4AF37] text-md">
                  {editingCharacterId ? "Editar Personaje" : "Nuevo Aventurero"}
                </h3>
                
                <div className="flex items-center gap-2">
                  {draftHistory.length > 0 && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={handleUndo}
                        disabled={draftPointer <= 0}
                        className="p-1 px-2 rounded bg-[#222] hover:bg-[#333] text-white disabled:opacity-40 transition cursor-pointer"
                        title="Deshacer (Ctrl+Z)"
                      >
                        <Undo className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={handleRedo}
                        disabled={draftPointer >= draftHistory.length - 1}
                        className="p-1 px-2 rounded bg-[#222] hover:bg-[#333] text-white disabled:opacity-40 transition cursor-pointer"
                        title="Rehacer (Ctrl+Y)"
                      >
                        <Redo className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                  <button
                    onClick={resetForm}
                    className="text-xs text-[#888] hover:text-white underline transition"
                  >
                    Cancelar
                  </button>
                </div>
              </div>

              {/* Fast Import Box */}
              {!editingCharacterId && (
                <div className="bg-[#111] p-4 rounded border border-[#333] space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-semibold text-[#888] uppercase tracking-wider flex items-center gap-1">
                      <Import className="w-3.5 h-3.5 text-[#D4AF37]" />
                      Importación Rápida (Nivel 20 / Texto)
                    </span>
                    <button
                      onClick={() => setShowImportHelp(!showImportHelp)}
                      className="text-xs text-[#D4AF37] hover:underline"
                    >
                      ¿Cómo funciona?
                    </button>
                  </div>

                  {showImportHelp && (
                    <div className="text-xs text-[#AAA] bg-[#1A1A1A] p-2.5 rounded border border-[#2d2d2d] space-y-1">
                      <p>Puedes pegar:</p>
                      <ul className="list-disc list-inside space-y-0.5">
                        <li>El <strong>JSON de exportación</strong> de tu personaje.</li>
                        <li>Texto plano estructurado, por ejemplo:
                          <pre className="text-[10px] mt-1 text-[#D4AF37] font-mono p-1 bg-black rounded">
                            Nombre: Elminster<br/>
                            Clase: Mago<br/>
                            Raza: Humano<br/>
                            Nivel: 5<br/>
                            CA: 15<br/>
                            PG: 38<br/>
                            FUE: 10 DES: 14 CON: 12 INT: 18 SAB: 15 CAR: 11
                          </pre>
                        </li>
                      </ul>
                    </div>
                  )}

                  <textarea
                    rows={4}
                    value={importText}
                    onChange={(e) => setImportText(e.target.value)}
                    placeholder="Pega el JSON de Nivel 20 o texto de la hoja del personaje aquí..."
                    className="w-full bg-black border border-[#2d2d2d] rounded p-2 text-xs text-[#D4AF37] font-mono outline-none focus:border-[#D4AF37]"
                  />
                  
                  {importError && (
                    <p className="text-xs text-red-400 font-mono">{importError}</p>
                  )}

                  <div className="flex justify-end">
                    <button
                      onClick={handleImport}
                      className="bg-[#2A2A2A] text-white hover:bg-[#333] text-xs font-semibold px-3 py-1.5 rounded flex items-center gap-1 transition"
                    >
                      <Zap className="w-3.5 h-3.5 text-[#D4AF37]" />
                      <span>Analizar e Importar</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Form Fields */}
              <div className="space-y-4 text-sm">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#888] uppercase tracking-wide mb-1">
                      Nombre del Héroe *
                    </label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Ej. Bruenor Battlehammer"
                      className="w-full bg-[#0F0F0F] border border-[#333] rounded p-2.5 text-sm text-[#E0E0E0] outline-none focus:border-[#D4AF37]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#888] uppercase tracking-wide mb-1 flex items-center justify-between">
                      <span>Enlace Externo (Nivel 20)</span>
                      {isLoadingLink && (
                        <span className="text-[11px] text-[#D4AF37] animate-pulse">Obteniendo ficha...</span>
                      )}
                    </label>
                    <div className="relative">
                      <Link className="absolute left-3 top-3 w-4 h-4 text-[#555]" />
                      <input
                        type="url"
                        value={externalLink}
                        onChange={(e) => setExternalLink(e.target.value)}
                        placeholder="Ej. https://nivel20.com/characters/..."
                        className="w-full bg-[#0F0F0F] border border-[#333] rounded p-2.5 pl-9 pr-20 text-sm text-[#E0E0E0] outline-none focus:border-[#D4AF37]"
                      />
                      <button
                        type="button"
                        onClick={handleLoadFromLink}
                        disabled={isLoadingLink || !externalLink.trim()}
                        className="absolute right-1 top-1 bottom-1 px-3 bg-[#D4AF37] text-black font-bold text-xs rounded hover:bg-[#b08e28] transition flex items-center gap-1 disabled:opacity-40 disabled:hover:bg-[#D4AF37] cursor-pointer"
                      >
                        {isLoadingLink ? (
                          <span className="inline-block animate-spin w-3.5 h-3.5 border-2 border-t-transparent border-black rounded-full" />
                        ) : (
                          <span>Cargar</span>
                        )}
                      </button>
                    </div>
                    {linkError && (
                      <p className="text-[11px] text-red-400 mt-1 font-mono leading-tight">{linkError}</p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#888] uppercase tracking-wide mb-1">
                      Raza
                    </label>
                    <input
                      type="text"
                      value={race}
                      onChange={(e) => setRace(e.target.value)}
                      placeholder="Ej. Enano de las Colinas"
                      className="w-full bg-[#0F0F0F] border border-[#333] rounded p-2.5 text-sm text-[#E0E0E0] outline-none focus:border-[#D4AF37]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#888] uppercase tracking-wide mb-1">
                      Clase
                    </label>
                    <input
                      type="text"
                      value={charClass}
                      onChange={(e) => setCharClass(e.target.value)}
                      placeholder="Ej. Guerrero / Clérigo"
                      className="w-full bg-[#0F0F0F] border border-[#333] rounded p-2.5 text-sm text-[#E0E0E0] outline-none focus:border-[#D4AF37]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#888] uppercase tracking-wide mb-1">
                      Nivel
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={20}
                      value={level}
                      onChange={(e) => setLevel(Math.max(1, Number(e.target.value)))}
                      className="w-full bg-[#0F0F0F] border border-[#333] rounded p-2.5 text-sm text-[#E0E0E0] outline-none focus:border-[#D4AF37]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#888] uppercase tracking-wide mb-1 flex items-center gap-1">
                      <Heart className="w-3.5 h-3.5 text-red-500" />
                      Puntos de Golpe Máximos
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={hp}
                      onChange={(e) => setHp(Math.max(1, Number(e.target.value)))}
                      className="w-full bg-[#0F0F0F] border border-[#333] rounded p-2.5 text-sm text-[#E0E0E0] outline-none focus:border-[#D4AF37]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#888] uppercase tracking-wide mb-1 flex items-center gap-1">
                      <Shield className="w-3.5 h-3.5 text-blue-500" />
                      Clase de Armadura (CA)
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={ac}
                      onChange={(e) => setAc(Math.max(1, Number(e.target.value)))}
                      className="w-full bg-[#0F0F0F] border border-[#333] rounded p-2.5 text-sm text-[#E0E0E0] outline-none focus:border-[#D4AF37]"
                    />
                  </div>
                </div>

                {/* Ability Scores */}
                <div>
                  <h4 className="text-xs font-semibold text-[#888] uppercase tracking-wide mb-2">Puntuaciones de Atributo</h4>
                  <div className="grid grid-cols-3 md:grid-cols-6 gap-3">
                    {Object.keys(abilityScores).map((statKey) => {
                      const key = statKey as keyof AbilityScores;
                      const labels: Record<string, string> = {
                        str: "FUE", dex: "DES", con: "CON", int: "INT", wis: "SAB", cha: "CAR"
                      };
                      return (
                        <div key={key} className="bg-black p-2 rounded border border-[#2d2d2d] text-center">
                          <label className="block text-[10px] font-bold text-[#888] mb-1">{labels[key]}</label>
                          <input
                            type="number"
                            min={1}
                            max={30}
                            value={abilityScores[key]}
                            onChange={(e) => {
                              const val = Math.max(1, Math.min(30, Number(e.target.value)));
                              setAbilityScores(prev => ({ ...prev, [key]: val }));
                            }}
                            className="w-full bg-transparent text-center font-bold text-white text-md outline-none"
                          />
                          <span className="text-[10px] text-[#D4AF37] block mt-0.5">
                            ({calculateModifier(abilityScores[key])})
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#888] uppercase tracking-wide mb-1">
                    Trasfondo (Background)
                  </label>
                  <input
                    type="text"
                    value={background}
                    onChange={(e) => setBackground(e.target.value)}
                    placeholder="Ej. Héroe del Pueblo, Noble, Acólito"
                    className="w-full bg-[#0F0F0F] border border-[#333] rounded p-2.5 text-sm text-[#E0E0E0] outline-none focus:border-[#D4AF37]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#888] uppercase tracking-wide mb-1">
                    Notas o Historia del Personaje
                  </label>
                  <textarea
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Escribe su biografía, equipamiento destacado, conjuros iniciales o rasgos especiales..."
                    className="w-full bg-[#0F0F0F] border border-[#333] rounded p-2.5 text-sm text-[#E0E0E0] outline-none focus:border-[#D4AF37]"
                  />
                </div>
              </div>

              <button
                onClick={handleSave}
                disabled={!name.trim()}
                className="w-full bg-[#D4AF37] text-black font-bold py-3 px-4 rounded hover:bg-[#b08e28] transition flex items-center justify-center space-x-2 disabled:opacity-50 disabled:hover:bg-[#D4AF37]"
              >
                <Save className="w-5 h-5" />
                <span>{editingCharacterId ? "Guardar Cambios" : "Guardar Aventurero"}</span>
              </button>
            </div>
          </div>
        )}

        {/* Right Side / Full Width: Characters List */}
        <div className={showCreateForm ? "lg:col-span-6 space-y-4" : "lg:col-span-12 space-y-4"}>
          <div className="flex justify-between items-center mb-2">
            <h3 className="font-bold text-white text-md flex items-center gap-2">
              <Award className="text-[#D4AF37] w-5 h-5" />
              <span>Aventureros Registrados ({characters.length})</span>
            </h3>
          </div>

          {characters.length === 0 ? (
            <div className="bg-[#1A1A1A] border border-[#333] rounded p-12 text-center text-[#888]">
              <User className="w-12 h-12 text-[#444] mx-auto mb-3" />
              <p className="font-medium text-[#E0E0E0]">No hay personajes creados.</p>
              <p className="text-xs mt-1">Crea tu primer héroe o impórtalo de Nivel 20 usando el botón superior derecho.</p>
            </div>
          ) : (
            <div className={`grid grid-cols-1 ${showCreateForm ? "md:grid-cols-1" : "md:grid-cols-2 lg:grid-cols-3"} gap-4`}>
              <AnimatePresence>
                {characters.map((char) => (
                  <motion.div
                    key={char.id}
                    layout
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className="bg-[#1A1A1A] rounded border border-[#333] hover:border-[#D4AF37] transition p-5 space-y-4 relative flex flex-col justify-between"
                  >
                    <div className="space-y-3">
                      {/* Name & Title */}
                      <div className="flex items-start justify-between">
                        <div>
                          <h4 className="font-serif font-bold text-lg text-white group-hover:text-[#D4AF37]">
                            {char.name}
                          </h4>
                          <p className="text-xs text-[#D4AF37] font-mono mt-0.5">
                            Nivel {char.level} • {char.race} • {char.charClass}
                          </p>
                        </div>

                        <div className="flex items-center space-x-1.5">
                          {char.externalLink && (
                            <a
                              href={char.externalLink}
                              target="_blank"
                              rel="noreferrer"
                              className="p-1.5 rounded bg-black/50 border border-[#2d2d2d] text-[#D4AF37] hover:bg-[#D4AF37]/10 transition"
                              title="Ver ficha en Nivel 20"
                            >
                              <Link className="w-3.5 h-3.5" />
                            </a>
                          )}
                          <button
                            onClick={() => loadCharacterToEdit(char)}
                            className="p-1.5 rounded bg-black/50 border border-[#2d2d2d] text-[#E0E0E0] hover:text-[#D4AF37] transition text-xs font-mono"
                          >
                            Editar
                          </button>
                          <button
                            onClick={() => onDeleteCharacter(char.id)}
                            className="p-1.5 rounded bg-black/50 border border-[#2d2d2d] text-red-400 hover:bg-red-500/10 transition"
                            title="Eliminar personaje"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Vital stats row */}
                      <div className="grid grid-cols-2 gap-2">
                        <div className="bg-black/40 border border-[#2d2d2d] rounded px-3 py-1.5 flex items-center space-x-2">
                          <Heart className="w-4 h-4 text-red-500 shrink-0" />
                          <div>
                            <p className="text-[10px] text-[#888] leading-none uppercase font-semibold">PG Máx</p>
                            <p className="text-xs font-bold text-white mt-0.5">{char.hp}</p>
                          </div>
                        </div>

                        <div className="bg-black/40 border border-[#2d2d2d] rounded px-3 py-1.5 flex items-center space-x-2">
                          <Shield className="w-4 h-4 text-blue-500 shrink-0" />
                          <div>
                            <p className="text-[10px] text-[#888] leading-none uppercase font-semibold">C. Armadura</p>
                            <p className="text-xs font-bold text-white mt-0.5">{char.ac}</p>
                          </div>
                        </div>
                      </div>

                      {/* Ability Scores grid */}
                      <div className="bg-black/20 border border-[#2d2d2d] rounded p-2.5 grid grid-cols-6 gap-1 text-center">
                        {Object.keys(char.abilityScores || {}).map((sk) => {
                          const k = sk as keyof AbilityScores;
                          const labels: Record<string, string> = {
                            str: "FUE", dex: "DES", con: "CON", int: "INT", wis: "SAB", cha: "CAR"
                          };
                          const score = char.abilityScores?.[k] ?? 10;
                          return (
                            <div key={k}>
                              <p className="text-[9px] font-bold text-[#888]">{labels[k]}</p>
                              <p className="text-xs font-bold text-white">{score}</p>
                              <p className="text-[9px] text-[#D4AF37]">{calculateModifier(score)}</p>
                            </div>
                          );
                        })}
                      </div>

                      {char.background && (
                        <p className="text-xs text-[#AAA]">
                          <strong className="text-[#888]">Trasfondo:</strong> {char.background}
                        </p>
                      )}

                      {char.notes && (
                        <p className="text-xs text-[#AAA] line-clamp-3 italic bg-black/10 p-2 rounded border border-[#2d2d2d]">
                          "{char.notes}"
                        </p>
                      )}
                    </div>

                    <div className="text-[10px] text-[#555] pt-2 border-t border-[#222] font-mono text-right">
                      Creado: {new Date(char.createdAt).toLocaleDateString()}
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
