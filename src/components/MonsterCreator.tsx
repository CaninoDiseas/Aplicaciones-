/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useCallback } from "react";
import { Monster, Story } from "../types";
import { generateContentAI, generateOfflineMonster, generateImageAI } from "../lib/gemini";
import { motion } from "motion/react";
import { Sparkles, Save, Skull, Trash2, ArrowRight, Shield, Heart, Zap, Sparkle, ShieldAlert, Undo, Redo } from "lucide-react";

interface MonsterCreatorProps {
  stories: Story[];
  monsters: Monster[];
  onSaveMonster: (monster: Monster) => void;
  onDeleteMonster: (id: string) => void;
  activeStoryId?: string;
}

interface MonsterDraft {
  name: string;
  armorClass: number;
  hitPoints: number;
  speed: string;
  form: string;
  abilityScores: { str: number; dex: number; con: number; int: number; wis: number; cha: number };
  savingThrows: string;
  skills: string;
  immunities: string;
  resistances: string;
  vulnerabilities: string;
  senses: string;
  languages: string;
  specialTraits: string;
  actions: string;
  multiattack: string;
  damage: string;
  activeAbilities: string;
  passiveAbilities: string;
  imageUrl: string;
}

export default function MonsterCreator({
  stories,
  monsters,
  onSaveMonster,
  onDeleteMonster,
  activeStoryId
}: MonsterCreatorProps) {
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [fallbackMode, setFallbackMode] = useState(false);

  // Form parameters
  const [monsterNameInput, setMonsterNameInput] = useState("");
  const [creatureType, setCreatureType] = useState("Bestia");
  const [cr, setCr] = useState("3");
  const [selectedStoryId, setSelectedStoryId] = useState(activeStoryId || "");
  const [habitat, setHabitat] = useState("Subterráneo (Underdark)");
  const [combatRole, setCombatRole] = useState("Luchador de Primera Línea");
  const [element, setElement] = useState("Ninguno");
  const [temperament, setTemperament] = useState("Cruel y Sádico");

  // Monster state (editable sheets)
  const [currentMonster, setCurrentMonster] = useState<Monster | null>(null);
  const [name, setName] = useState("");
  const [ac, setAc] = useState(12);
  const [hp, setHp] = useState(30);
  const [speed, setSpeed] = useState("30 ft.");
  const [formType, setFormType] = useState("Solitario");
  const [abilityScores, setAbilityScores] = useState({ str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 });
  const [savingThrows, setSavingThrows] = useState("");
  const [skills, setSkills] = useState("");
  const [immunities, setImmunities] = useState("Ninguna");
  const [resistances, setResistances] = useState("Ninguna");
  const [vulnerabilities, setVulnerabilities] = useState("Ninguna");
  const [senses, setSenses] = useState("Percepción pasiva 10");
  const [languages, setLanguages] = useState("Ninguno");
  const [specialTraits, setSpecialTraits] = useState("");
  const [actions, setActions] = useState("");
  const [multiattack, setMultiattack] = useState("");
  const [damage, setDamage] = useState("");
  const [activeAbilities, setActiveAbilities] = useState("");
  const [passiveAbilities, setPassiveAbilities] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [generatingImage, setGeneratingImage] = useState(false);

  // Undo/Redo States for Monster Draft
  const [draftHistory, setDraftHistory] = useState<MonsterDraft[]>([]);
  const [draftPointer, setDraftPointer] = useState(-1);
  const isUndoRedoingRef = useRef(false);

  const saveSnapshot = useCallback((newDraft: MonsterDraft) => {
    setDraftHistory(prev => {
      const cleanHistory = prev.slice(0, draftPointer + 1);
      const last = cleanHistory[cleanHistory.length - 1];
      
      if (last &&
          last.name === newDraft.name &&
          last.armorClass === newDraft.armorClass &&
          last.hitPoints === newDraft.hitPoints &&
          last.speed === newDraft.speed &&
          last.form === newDraft.form &&
          JSON.stringify(last.abilityScores) === JSON.stringify(newDraft.abilityScores) &&
          last.savingThrows === newDraft.savingThrows &&
          last.skills === newDraft.skills &&
          last.immunities === newDraft.immunities &&
          last.resistances === newDraft.resistances &&
          last.vulnerabilities === newDraft.vulnerabilities &&
          last.senses === newDraft.senses &&
          last.languages === newDraft.languages &&
          last.specialTraits === newDraft.specialTraits &&
          last.actions === newDraft.actions &&
          last.multiattack === newDraft.multiattack &&
          last.damage === newDraft.damage &&
          last.activeAbilities === newDraft.activeAbilities &&
          last.passiveAbilities === newDraft.passiveAbilities &&
          last.imageUrl === newDraft.imageUrl) {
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

  // Debounce saving snapshot
  useEffect(() => {
    if (isUndoRedoingRef.current) {
      isUndoRedoingRef.current = false;
      return;
    }

    if (!name.trim() && !specialTraits.trim() && !actions.trim() && !multiattack.trim()) {
      return;
    }

    const timer = setTimeout(() => {
      saveSnapshot({
        name,
        armorClass: ac,
        hitPoints: hp,
        speed,
        form: formType,
        abilityScores,
        savingThrows,
        skills,
        immunities,
        resistances,
        vulnerabilities,
        senses,
        languages,
        specialTraits,
        actions,
        multiattack,
        damage,
        activeAbilities,
        passiveAbilities,
        imageUrl
      });
    }, 800);

    return () => clearTimeout(timer);
  }, [
    name, ac, hp, speed, formType, abilityScores, savingThrows, skills,
    immunities, resistances, vulnerabilities, senses, languages,
    specialTraits, actions, multiattack, damage, activeAbilities, passiveAbilities, imageUrl,
    saveSnapshot
  ]);

  const handleUndo = useCallback(() => {
    if (draftPointer > 0) {
      const prevPointer = draftPointer - 1;
      const prevDraft = draftHistory[prevPointer];
      if (prevDraft) {
        isUndoRedoingRef.current = true;
        setDraftPointer(prevPointer);
        setName(prevDraft.name);
        setAc(prevDraft.armorClass);
        setHp(prevDraft.hitPoints);
        setSpeed(prevDraft.speed);
        setFormType(prevDraft.form);
        setAbilityScores(prevDraft.abilityScores);
        setSavingThrows(prevDraft.savingThrows);
        setSkills(prevDraft.skills);
        setImmunities(prevDraft.immunities);
        setResistances(prevDraft.resistances);
        setVulnerabilities(prevDraft.vulnerabilities);
        setSenses(prevDraft.senses);
        setLanguages(prevDraft.languages);
        setSpecialTraits(prevDraft.specialTraits);
        setActions(prevDraft.actions);
        setMultiattack(prevDraft.multiattack);
        setDamage(prevDraft.damage);
        setActiveAbilities(prevDraft.activeAbilities);
        setPassiveAbilities(prevDraft.passiveAbilities);
        setImageUrl(prevDraft.imageUrl);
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
        setAc(nextDraft.armorClass);
        setHp(nextDraft.hitPoints);
        setSpeed(nextDraft.speed);
        setFormType(nextDraft.form);
        setAbilityScores(nextDraft.abilityScores);
        setSavingThrows(nextDraft.savingThrows);
        setSkills(nextDraft.skills);
        setImmunities(nextDraft.immunities);
        setResistances(nextDraft.resistances);
        setVulnerabilities(nextDraft.vulnerabilities);
        setSenses(nextDraft.senses);
        setLanguages(nextDraft.languages);
        setSpecialTraits(nextDraft.specialTraits);
        setActions(nextDraft.actions);
        setMultiattack(nextDraft.multiattack);
        setDamage(nextDraft.damage);
        setActiveAbilities(nextDraft.activeAbilities);
        setPassiveAbilities(nextDraft.passiveAbilities);
        setImageUrl(nextDraft.imageUrl);
      }
    }
  }, [draftHistory, draftPointer]);

  const initHistory = (mon: MonsterDraft) => {
    isUndoRedoingRef.current = true;
    setDraftHistory([mon]);
    setDraftPointer(0);
  };

  // Keyboard shortcut listener (Ctrl+Z / Ctrl+Y)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!currentMonster && !name) return;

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
  }, [handleUndo, handleRedo, currentMonster, name]);

  const calculateModifier = (score: number) => {
    const mod = Math.floor((score - 10) / 2);
    return mod >= 0 ? `+${mod}` : `${mod}`;
  };

  const handleGenerate = async () => {
    setLoading(true);
    setErrorMsg("");
    setFallbackMode(false);

    const prompt = `Genera un monstruo detallado de Dungeons and Dragons (D&D) en español con los siguientes parámetros:
- Nombre: ${monsterNameInput || "Aleatorio"}
- Tipo de Criatura: ${creatureType}
- Grado de Desafío (CR): ${cr}
- Hábitat/Entorno preferido: ${habitat}
- Rol táctico en Combate: ${combatRole}
- Afinidad Elemental/Daño: ${element}
- Temperamento/Comportamiento: ${temperament}

Debes retornar los datos estructurados en formato JSON con los siguientes campos y valores:
{
  "name": "Nombre final del monstruo",
  "armorClass": 14,
  "hitPoints": 45,
  "creatureType": "${creatureType}",
  "form": "Solitario o Manada...",
  "speed": "30 ft., volar 40 ft.",
  "abilityScores": { "str": 14, "dex": 12, "con": 14, "int": 10, "wis": 12, "cha": 8 },
  "challengeRating": "${cr}",
  "savingThrows": "Constitución +4",
  "skills": "Percepción +3, Sigilo +3",
  "immunities": "Veneno, Envenenamiento",
  "resistances": "Fuego",
  "vulnerabilities": "Frío",
  "senses": "Visión en la oscuridad 60 ft, percepción pasiva 13",
  "languages": "Entiende Común pero no habla",
  "specialTraits": "Resistencia a Conjuros: Tiene ventaja...",
  "actions": "Mordisco: Ataque cuerpo a cuerpo +4 al golpear...",
  "multiattack": "El monstruo realiza dos ataques de mordisco...",
  "damage": "Describir el daño, ej: 2d6+2 perforante más 1d6 veneno",
  "activeAbilities": "Habilidades Especiales Activas con sus descripciones",
  "passiveAbilities": "Habilidades Especiales Pasivas con sus descripciones"
}`;

    const systemInstruction = "Eres un diseñador de monstruos oficial de Wizards of the Coast, especializado en crear bloques de estadísticas (stat blocks) mecánicamente balanceados y temáticos para D&D 5e.";

    try {
      const responseText = await generateContentAI(prompt, systemInstruction, true);
      let cleaned = responseText.trim();
      if (cleaned.startsWith("```json")) {
        cleaned = cleaned.replace(/^```json\s*/, "").replace(/\s*```$/, "");
      } else if (cleaned.startsWith("```")) {
        cleaned = cleaned.replace(/^```\s*/, "").replace(/\s*```$/, "");
      }
      
      const data = JSON.parse(cleaned);

      const generated: Monster = {
        id: "mon_" + Math.random().toString(36).substring(2, 9),
        name: data.name || monsterNameInput || "Monstruo de la Sombra",
        armorClass: data.armorClass || 12,
        hitPoints: data.hitPoints || 30,
        creatureType: data.creatureType || creatureType,
        form: data.form || "Solitario",
        speed: data.speed || "30 ft.",
        abilityScores: data.abilityScores || { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
        challengeRating: data.challengeRating || cr,
        savingThrows: data.savingThrows || "Ninguna",
        skills: data.skills || "Ninguna",
        immunities: data.immunities || "Ninguna",
        resistances: data.resistances || "Ninguna",
        vulnerabilities: data.vulnerabilities || "Ninguna",
        senses: data.senses || "Percepción pasiva 10",
        languages: data.languages || "Ninguno",
        specialTraits: data.specialTraits || "",
        actions: data.actions || "",
        multiattack: data.multiattack || "",
        damage: data.damage || "",
        activeAbilities: data.activeAbilities || "",
        passiveAbilities: data.passiveAbilities || "",
        storyId: selectedStoryId || undefined,
        createdAt: Date.now()
      };

      loadMonsterToForm(generated);

    } catch (err: any) {
      console.warn("Utilizando generador sin conexión para monstruo...", err);
      const offlineMon = generateOfflineMonster(
        monsterNameInput,
        creatureType,
        cr,
        habitat,
        combatRole,
        element,
        temperament
      );
      setFallbackMode(true);
      loadMonsterToForm(offlineMon);
    } finally {
      setLoading(false);
    }
  };

  const loadMonsterToForm = (mon: Monster) => {
    setCurrentMonster(mon);
    setName(mon.name);
    setAc(mon.armorClass);
    setHp(mon.hitPoints);
    setSpeed(mon.speed);
    setFormType(mon.form);
    setAbilityScores(mon.abilityScores);
    setSavingThrows(mon.savingThrows);
    setSkills(mon.skills);
    setImmunities(mon.immunities);
    setResistances(mon.resistances);
    setVulnerabilities(mon.vulnerabilities);
    setSenses(mon.senses);
    setLanguages(mon.languages);
    setSpecialTraits(mon.specialTraits);
    setActions(mon.actions);
    setMultiattack(mon.multiattack);
    setDamage(mon.damage || "");
    setActiveAbilities(mon.activeAbilities || "");
    setPassiveAbilities(mon.passiveAbilities || "");
    setImageUrl(mon.imageUrl || "");

    initHistory({
      name: mon.name,
      armorClass: mon.armorClass,
      hitPoints: mon.hitPoints,
      speed: mon.speed,
      form: mon.form,
      abilityScores: mon.abilityScores,
      savingThrows: mon.savingThrows,
      skills: mon.skills,
      immunities: mon.immunities,
      resistances: mon.resistances,
      vulnerabilities: mon.vulnerabilities,
      senses: mon.senses,
      languages: mon.languages,
      specialTraits: mon.specialTraits,
      actions: mon.actions,
      multiattack: mon.multiattack,
      damage: mon.damage || "",
      activeAbilities: mon.activeAbilities || "",
      passiveAbilities: mon.passiveAbilities || "",
      imageUrl: mon.imageUrl || ""
    });
  };

  const handleGeneratePortrait = async () => {
    if (!name.trim()) return;
    setGeneratingImage(true);
    try {
      const prompt = `Highly detailed fantasy game portrait card art of ${name}, a ${creatureType} creature in Dungeons & Dragons. Features: ${specialTraits || "mysterious beast"}. Artistic style: atmospheric fantasy illustration, professional digital painting, dramatic lighting, epic character card portrait, 1:1 aspect ratio.`;
      const generatedUrl = await generateImageAI(prompt);
      setImageUrl(generatedUrl);
    } catch (error) {
      console.error("Error generating portrait:", error);
    } finally {
      setGeneratingImage(false);
    }
  };

  const handleSave = () => {
    if (!name.trim()) return;

    const monsterToSave: Monster = {
      id: currentMonster?.id || "mon_" + Math.random().toString(36).substring(2, 9),
      name,
      armorClass: ac,
      hitPoints: hp,
      creatureType,
      form: formType,
      speed,
      abilityScores,
      challengeRating: cr,
      savingThrows,
      skills,
      immunities,
      resistances,
      vulnerabilities,
      senses,
      languages,
      specialTraits,
      actions,
      multiattack,
      damage,
      activeAbilities,
      passiveAbilities,
      imageUrl,
      storyId: selectedStoryId || undefined,
      createdAt: currentMonster?.createdAt || Date.now()
    };

    onSaveMonster(monsterToSave);
    
    // Clear inputs
    setCurrentMonster(null);
    setMonsterNameInput("");
    setImageUrl("");

    // Clear history
    setDraftHistory([]);
    setDraftPointer(-1);
  };

  return (
    <div className="space-y-8 max-w-5xl mx-auto px-4 py-6">
      {/* Header section */}
      <div className="flex items-center justify-between border-b border-[#333] pb-5">
        <div>
          <h2 className="text-2xl font-serif font-bold text-white flex items-center gap-2">
            <Skull className="text-[#D4AF37] w-7 h-7" />
            Creador de Monstruos de D&D
          </h2>
          <p className="text-sm text-[#AAA] mt-1">
            Diseña bestias terroríficas, jefes mecánicos y hordas salvajes con bloques de estadísticas completos.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Side: Parameters form */}
        <div className="lg:col-span-5 bg-[#1A1A1A] p-6 rounded border border-[#333] shadow-sm space-y-6">
          <h3 className="font-semibold text-[#D4AF37] text-lg border-b border-[#333] pb-2 font-serif">Parámetros de Creación</h3>

          <div className="space-y-4">
            {/* Monster name input */}
            <div>
              <label className="block text-xs font-semibold text-[#888] uppercase tracking-wide mb-1">
                Nombre de la Criatura
              </label>
              <input
                type="text"
                placeholder="Ej: Araña de Cristal de Cueva, etc."
                value={monsterNameInput}
                onChange={(e) => setMonsterNameInput(e.target.value)}
                className="w-full bg-[#0F0F0F] border border-[#333] rounded p-2.5 text-sm text-[#E0E0E0] outline-none focus:border-[#D4AF37]"
              />
            </div>

            {/* Creature Type */}
            <div>
              <label className="block text-xs font-semibold text-[#888] uppercase tracking-wide mb-1">
                Tipo de Criatura
              </label>
              <select
                value={creatureType}
                onChange={(e) => setCreatureType(e.target.value)}
                className="w-full bg-[#0F0F0F] border border-[#333] rounded p-2.5 text-sm text-[#E0E0E0] outline-none focus:border-[#D4AF37]"
              >
                <option>Abisación</option>
                <option>No-muerto</option>
                <option>Bestia</option>
                <option>Constructor</option>
                <option>Dragón</option>
                <option>Elemental</option>
                <option>Fata</option>
                <option>Monstruosidad</option>
                <option>Humanoide</option>
                <option>Gigante</option>
                <option>Planta</option>
                <option>Cieno</option>
                <option>Celestial</option>
                <option>Infernario</option>
                <option>Demonio</option>
                <option>Diablo</option>
              </select>
            </div>

            {/* Habitat / Environment */}
            <div>
              <label className="block text-xs font-semibold text-[#888] uppercase tracking-wide mb-1">
                Hábitat / Entorno
              </label>
              <select
                value={habitat}
                onChange={(e) => setHabitat(e.target.value)}
                className="w-full bg-[#0F0F0F] border border-[#333] rounded p-2.5 text-sm text-[#E0E0E0] outline-none focus:border-[#D4AF37]"
              >
                <option>Subterráneo (Underdark)</option>
                <option>Bosque denso</option>
                <option>Montañas Gélidas</option>
                <option>Desierto Calcinante</option>
                <option>Plano Astral / Cósmico</option>
                <option>Fondo del Mar</option>
                <option>Pantano Tóxico</option>
                <option>Zonas Volcánicas</option>
                <option>Ruinas Sagradas</option>
                <option>Alcantarillas Urbanas</option>
              </select>
            </div>

            {/* Combat Role */}
            <div>
              <label className="block text-xs font-semibold text-[#888] uppercase tracking-wide mb-1">
                Rol en el Combate
              </label>
              <select
                value={combatRole}
                onChange={(e) => setCombatRole(e.target.value)}
                className="w-full bg-[#0F0F0F] border border-[#333] rounded p-2.5 text-sm text-[#E0E0E0] outline-none focus:border-[#D4AF37]"
              >
                <option>Luchador de Primera Línea</option>
                <option>Esbirro (Horda)</option>
                <option>Artillero (A distancia)</option>
                <option>Líder / Soporte</option>
                <option>Jefe (Legendario)</option>
                <option>Acechador / Sigiloso</option>
              </select>
            </div>

            {/* Elemental Affinity */}
            <div>
              <label className="block text-xs font-semibold text-[#888] uppercase tracking-wide mb-1">
                Afinidad Elemental
              </label>
              <select
                value={element}
                onChange={(e) => setElement(e.target.value)}
                className="w-full bg-[#0F0F0F] border border-[#333] rounded p-2.5 text-sm text-[#E0E0E0] outline-none focus:border-[#D4AF37]"
              >
                <option>Ninguno</option>
                <option>Fuego</option>
                <option>Frío</option>
                <option>Ácido</option>
                <option>Relámpago</option>
                <option>Veneno</option>
                <option>Necrótico</option>
                <option>Radiante</option>
                <option>Psíquico</option>
                <option>Fuerza</option>
              </select>
            </div>

            {/* Temperament / Behavior */}
            <div>
              <label className="block text-xs font-semibold text-[#888] uppercase tracking-wide mb-1">
                Comportamiento / Temperamento
              </label>
              <select
                value={temperament}
                onChange={(e) => setTemperament(e.target.value)}
                className="w-full bg-[#0F0F0F] border border-[#333] rounded p-2.5 text-sm text-[#E0E0E0] outline-none focus:border-[#D4AF37]"
              >
                <option>Cruel y Sádico</option>
                <option>Defensor de su Territorio</option>
                <option>Hambriento / Depredador</option>
                <option>Guardián Ancestral</option>
                <option>Cazador Inteligente</option>
                <option>Asustado / Errático</option>
              </select>
            </div>

            {/* Challenge Rating CR */}
            <div>
              <label className="block text-xs font-semibold text-[#888] uppercase tracking-wide mb-1">
                Grado de Desafío (CR)
              </label>
              <select
                value={cr}
                onChange={(e) => setCr(e.target.value)}
                className="w-full bg-[#0F0F0F] border border-[#333] rounded p-2.5 text-sm text-[#E0E0E0] outline-none focus:border-[#D4AF37]"
              >
                <option value="1/4">1/4 (Bajo)</option>
                <option value="1/2">1/2 (Bajo)</option>
                <option value="1">CR 1</option>
                <option value="3">CR 3</option>
                <option value="5">CR 5</option>
                <option value="8">CR 8 (Desafiante)</option>
                <option value="12">CR 12 (Muy Alto)</option>
                <option value="17">CR 17 (Épico)</option>
                <option value="20">CR 20 (Divinidad/Legendario)</option>
              </select>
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

            <button
              onClick={handleGenerate}
              disabled={loading}
              className="w-full bg-[#D4AF37] text-black font-bold py-3 px-4 rounded flex items-center justify-center space-x-2 hover:bg-[#b08e28] disabled:bg-[#222] disabled:text-[#555] transition shadow-sm active:scale-95 cursor-pointer"
            >
              <Sparkles className="w-5 h-5 text-black" />
              <span>{loading ? "Calculando estadísticas..." : "Auto-Generar Monstruo"}</span>
            </button>
          </div>
        </div>

        {/* Right Side: Visual Stat Block Sheet */}
        <div className="lg:col-span-7 space-y-6">
          {fallbackMode && (
            <div className="bg-amber-950/20 border border-amber-900/50 text-amber-400 p-3 rounded text-xs flex items-center space-x-2">
              <ShieldAlert className="w-5 h-5 text-amber-500 flex-shrink-0" />
              <span>
                <strong>Modo Offline Activo:</strong> Se cargó una bestia simulada con estadísticas equilibradas para el CR {cr} de forma local.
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
              className="bg-[#1A1A1A] border border-[#D4AF37] p-6 rounded shadow-md space-y-4 text-[#E0E0E0] relative"
            >
              {/* Undo/Redo Toolbar */}
              <div className="flex items-center justify-between bg-[#111] p-2.5 rounded border border-[#2d2d2d] mb-2">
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

              {/* DND Stat Block Aesthetic Header with Portrait */}
              <div className="flex flex-col md:flex-row gap-6 border-b-2 border-[#D4AF37] pb-4">
                {/* Text Header Details */}
                <div className="flex-1 space-y-2">
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="bg-transparent border-b border-transparent hover:border-[#D4AF37]/30 font-bold text-2xl text-[#D4AF37] focus:outline-none focus:border-[#D4AF37] w-full"
                    placeholder="Nombre del Monstruo..."
                  />
                  <div className="flex gap-2 text-xs italic text-[#AAA] mt-1">
                    <span>{creatureType}</span> • 
                    <input
                      type="text"
                      value={formType}
                      onChange={(e) => setFormType(e.target.value)}
                      className="bg-transparent border-b border-transparent hover:border-[#D4AF37]/30 focus:outline-none italic w-32 text-white focus:border-[#D4AF37]"
                      placeholder="Forma (Solitario...)"
                    />
                  </div>
                </div>

                {/* Portrait Display / Generator Button */}
                <div className="flex-shrink-0 flex flex-col items-center justify-center">
                  {imageUrl ? (
                    <div className="relative group w-24 h-24 border-2 border-[#D4AF37] rounded-md overflow-hidden bg-[#0F0F0F]">
                      <img 
                        src={imageUrl} 
                        alt={`Retrato de ${name}`} 
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                      <button
                        onClick={handleGeneratePortrait}
                        disabled={generatingImage}
                        className="absolute inset-0 bg-black/70 opacity-0 group-hover:opacity-100 flex items-center justify-center transition text-[10px] text-[#D4AF37] font-semibold cursor-pointer"
                      >
                        {generatingImage ? "Generando..." : "Regenerar"}
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={handleGeneratePortrait}
                      disabled={generatingImage}
                      className="w-24 h-24 border border-dashed border-[#D4AF37]/50 hover:border-[#D4AF37] bg-[#0F0F0F] rounded-md flex flex-col items-center justify-center gap-1 text-xs text-[#AAA] hover:text-white transition cursor-pointer"
                    >
                      <Sparkles className="w-5 h-5 text-[#D4AF37] animate-pulse" />
                      <span className="text-[10px] text-center px-1 font-semibold">
                        {generatingImage ? "Generando..." : "Generar Retrato"}
                      </span>
                    </button>
                  )}
                </div>
              </div>

              {/* AC, HP, Speed */}
              <div className="space-y-1 text-sm">
                <div className="flex items-center space-x-4">
                  <span className="flex items-center space-x-1">
                    <Shield className="w-4 h-4 text-[#D4AF37]" />
                    <strong>Clase de Armadura (CA):</strong>
                  </span>
                  <input
                    type="number"
                    value={ac}
                    onChange={(e) => setAc(parseInt(e.target.value))}
                    className="w-16 bg-[#0F0F0F] border border-[#333] rounded px-1.5 py-0.5 text-center text-sm font-semibold text-white focus:border-[#D4AF37] outline-none"
                  />
                </div>

                <div className="flex items-center space-x-4">
                  <span className="flex items-center space-x-1">
                    <Heart className="w-4 h-4 text-red-400" />
                    <strong>Puntos de Golpe (PG):</strong>
                  </span>
                  <input
                    type="number"
                    value={hp}
                    onChange={(e) => setHp(parseInt(e.target.value))}
                    className="w-16 bg-[#0F0F0F] border border-[#333] rounded px-1.5 py-0.5 text-center text-sm font-semibold text-white focus:border-[#D4AF37] outline-none"
                  />
                </div>

                <div className="flex items-center space-x-4">
                  <span className="flex items-center space-x-1">
                    <Zap className="w-4 h-4 text-blue-400" />
                    <strong>Velocidad:</strong>
                  </span>
                  <input
                    type="text"
                    value={speed}
                    onChange={(e) => setSpeed(e.target.value)}
                    className="w-40 bg-[#0F0F0F] border border-[#333] rounded px-2 py-0.5 text-sm text-white focus:border-[#D4AF37] outline-none"
                  />
                </div>
              </div>

              {/* Standard Ability Scores Panel */}
              <div className="grid grid-cols-6 gap-2 border-y border-[#333] py-3 text-center">
                {Object.keys(abilityScores).map((attr) => {
                  const score = abilityScores[attr as keyof typeof abilityScores];
                  return (
                    <div key={attr} className="space-y-1">
                      <span className="block text-xs font-bold uppercase tracking-wider text-[#D4AF37]">
                        {attr}
                      </span>
                      <input
                        type="number"
                        value={score}
                        onChange={(e) => {
                          const val = parseInt(e.target.value) || 10;
                          setAbilityScores({ ...abilityScores, [attr]: val });
                        }}
                        className="w-11 bg-[#0F0F0F] border border-[#333] rounded px-1 text-center font-bold text-sm text-white focus:border-[#D4AF37] outline-none"
                      />
                      <span className="block text-[10px] text-[#AAA]">
                        {calculateModifier(score)}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Combat Characteristics (CR, Saves, Immunities, Senses) */}
              <div className="space-y-2 text-xs border-b border-[#333] pb-3">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="font-semibold block text-[#D4AF37]">Tiradas de Salvación:</label>
                    <input
                      type="text"
                      value={savingThrows}
                      onChange={(e) => setSavingThrows(e.target.value)}
                      className="w-full bg-[#0F0F0F] border border-[#333] rounded p-1 text-xs text-white focus:border-[#D4AF37] outline-none"
                    />
                  </div>
                  <div>
                    <label className="font-semibold block text-[#D4AF37]">Habilidades adicionales:</label>
                    <input
                      type="text"
                      value={skills}
                      onChange={(e) => setSkills(e.target.value)}
                      className="w-full bg-[#0F0F0F] border border-[#333] rounded p-1 text-xs text-white focus:border-[#D4AF37] outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="font-semibold block text-[10px] text-[#D4AF37] uppercase">Inmunidades:</label>
                    <input
                      type="text"
                      value={immunities}
                      onChange={(e) => setImmunities(e.target.value)}
                      className="w-full bg-[#0F0F0F] border border-[#333] rounded p-1 text-xs text-white focus:border-[#D4AF37] outline-none"
                    />
                  </div>
                  <div>
                    <label className="font-semibold block text-[10px] text-[#D4AF37] uppercase">Resistencias:</label>
                    <input
                      type="text"
                      value={resistances}
                      onChange={(e) => setResistances(e.target.value)}
                      className="w-full bg-[#0F0F0F] border border-[#333] rounded p-1 text-xs text-white focus:border-[#D4AF37] outline-none"
                    />
                  </div>
                  <div>
                    <label className="font-semibold block text-[10px] text-[#D4AF37] uppercase">Vulnerabilidades:</label>
                    <input
                      type="text"
                      value={vulnerabilities}
                      onChange={(e) => setVulnerabilities(e.target.value)}
                      className="w-full bg-[#0F0F0F] border border-[#333] rounded p-1 text-xs text-white focus:border-[#D4AF37] outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="font-semibold block text-[#D4AF37]">Sentidos:</label>
                    <input
                      type="text"
                      value={senses}
                      onChange={(e) => setSenses(e.target.value)}
                      className="w-full bg-[#0F0F0F] border border-[#333] rounded p-1 text-xs text-white focus:border-[#D4AF37] outline-none"
                    />
                  </div>
                  <div>
                    <label className="font-semibold block text-[#D4AF37]">Idiomas:</label>
                    <input
                      type="text"
                      value={languages}
                      onChange={(e) => setLanguages(e.target.value)}
                      className="w-full bg-[#0F0F0F] border border-[#333] rounded p-1 text-xs text-white focus:border-[#D4AF37] outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Special Traits & Action descriptions */}
              <div className="space-y-3 pt-1">
                <div>
                  <label className="font-bold block text-sm text-[#D4AF37]">Rasgos Especiales</label>
                  <textarea
                    rows={2}
                    value={specialTraits}
                    onChange={(e) => setSpecialTraits(e.target.value)}
                    className="w-full bg-[#0F0F0F] border border-[#333] rounded p-1.5 text-xs font-mono text-white focus:border-[#D4AF37] outline-none"
                    placeholder="Rasgos o habilidades pasivas..."
                  />
                </div>

                <div>
                  <label className="font-bold block text-sm text-[#D4AF37]">Habilidades Especiales Pasivas</label>
                  <textarea
                    rows={2}
                    value={passiveAbilities}
                    onChange={(e) => setPassiveAbilities(e.target.value)}
                    className="w-full bg-[#0F0F0F] border border-[#333] rounded p-1.5 text-xs font-mono text-white focus:border-[#D4AF37] outline-none"
                    placeholder="Habilidades pasivas (ej. Vista de Lince, Alerta)..."
                  />
                </div>

                <div>
                  <label className="font-bold block text-sm text-[#D4AF37]">Multiataque (Multiattack)</label>
                  <input
                    type="text"
                    value={multiattack}
                    onChange={(e) => setMultiattack(e.target.value)}
                    className="w-full bg-[#0F0F0F] border border-[#333] rounded p-1.5 text-xs font-mono text-white focus:border-[#D4AF37] outline-none"
                    placeholder="Multiattack options..."
                  />
                </div>

                <div>
                  <label className="font-bold block text-sm text-[#D4AF37]">Acciones / Ataques</label>
                  <textarea
                    rows={3}
                    value={actions}
                    onChange={(e) => setActions(e.target.value)}
                    className="w-full bg-[#0F0F0F] border border-[#333] rounded p-1.5 text-xs font-mono text-white focus:border-[#D4AF37] outline-none"
                    placeholder="Describa el bono de ataque, rango, daño, etc..."
                  />
                </div>

                <div>
                  <label className="font-bold block text-sm text-[#D4AF37]">Expresión de Daño</label>
                  <input
                    type="text"
                    value={damage}
                    onChange={(e) => setDamage(e.target.value)}
                    className="w-full bg-[#0F0F0F] border border-[#333] rounded p-1.5 text-xs font-mono text-white focus:border-[#D4AF37] outline-none"
                    placeholder="Ej: Mordisco: 2d6+2 perforante más 1d6 fuego"
                  />
                </div>

                <div>
                  <label className="font-bold block text-sm text-[#D4AF37]">Habilidades Especiales Activas</label>
                  <textarea
                    rows={2}
                    value={activeAbilities}
                    onChange={(e) => setActiveAbilities(e.target.value)}
                    className="w-full bg-[#0F0F0F] border border-[#333] rounded p-1.5 text-xs font-mono text-white focus:border-[#D4AF37] outline-none"
                    placeholder="Habilidades activas (ej. Rugido Aterrador, Embate)..."
                  />
                </div>
              </div>

              {/* Save Block Actions */}
              <div className="flex justify-between items-center pt-4 border-t border-[#333]">
                <span className="font-bold text-xs bg-[#222] border border-[#333] text-[#D4AF37] rounded px-2.5 py-1 uppercase tracking-wide">
                  Desafío (CR) {cr}
                </span>

                <button
                  onClick={handleSave}
                  className="bg-[#D4AF37] hover:bg-[#b08e28] text-black font-bold py-2 px-5 rounded flex items-center space-x-2 transition shadow cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>Guardar Monstruo</span>
                </button>
              </div>
            </motion.div>
          ) : (
            <div className="bg-[#1A1A1A] border border-[#333] border-dashed rounded p-12 text-center text-[#888]">
              <Skull className="w-12 h-12 text-[#555] mx-auto mb-4" />
              <p className="font-medium text-white">Ningún monstruo en edición</p>
              <p className="text-sm text-[#888] mt-1 max-w-xs mx-auto">
                Crea monstruos épicos utilizando el generador automático o introduce un nombre a la izquierda.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Created Monsters List */}
      <div className="mt-12 space-y-4">
        <h3 className="font-bold text-[#D4AF37] text-lg border-b border-[#333] pb-2 font-serif">Monstruos Creados</h3>
        {monsters.length === 0 ? (
          <p className="text-sm text-[#888] italic">No hay monstruos creados localmente.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {monsters.map((m) => (
              <div
                key={m.id}
                className="bg-[#1A1A1A] border border-[#333] hover:border-[#555] p-4 rounded shadow-xs transition duration-150 flex flex-col justify-between"
              >
                <div>
                  <div className="flex justify-between items-start">
                    <span className="bg-[#252525] text-amber-400 border border-amber-900/50 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase">
                      CR {m.challengeRating} • {m.creatureType}
                    </span>
                    <button
                      onClick={() => onDeleteMonster(m.id)}
                      className="text-[#888] hover:text-red-400 hover:bg-red-900/20 rounded p-1 transition"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  
                  <div className="flex gap-3 mt-2">
                    {m.imageUrl && (
                      <img 
                        src={m.imageUrl} 
                        alt={m.name} 
                        className="w-12 h-12 object-cover rounded border border-[#333] flex-shrink-0"
                        referrerPolicy="no-referrer"
                      />
                    )}
                    <div className="flex-1 min-w-0">
                      <h4 className="font-bold text-white text-md truncate">{m.name}</h4>
                      <p className="text-xs text-[#888] italic mt-0.5 truncate">{m.form}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-1 my-3 text-center bg-[#0F0F0F] border border-[#222] p-1.5 rounded text-xs font-mono text-white">
                    <div className="border-r border-[#222]">
                      <span className="block text-[8px] text-[#888] uppercase">CA</span>
                      <strong className="text-[#D4AF37]">{m.armorClass}</strong>
                    </div>
                    <div className="border-r border-[#222]">
                      <span className="block text-[8px] text-[#888] uppercase">PG</span>
                      <strong className="text-red-400">{m.hitPoints}</strong>
                    </div>
                    <div>
                      <span className="block text-[8px] text-[#888] uppercase">VEL</span>
                      <strong className="text-[#E0E0E0] text-[10px] truncate block">{m.speed.split(",")[0]}</strong>
                    </div>
                  </div>

                  <p className="text-xs text-[#CCC] line-clamp-2">
                    <strong>Rasgos:</strong> {m.specialTraits || "Ninguno"}
                  </p>
                </div>

                <div className="mt-4 pt-2.5 border-t border-[#333] flex items-center justify-between">
                  {m.storyId ? (
                    <span className="text-[10px] text-[#D4AF37] font-medium flex items-center gap-1">
                      <Sparkle className="w-3.5 h-3.5" />
                      En Campaña
                    </span>
                  ) : (
                    <span className="text-[10px] text-[#888] italic">Standalone</span>
                  )}

                  <button
                    onClick={() => loadMonsterToForm(m)}
                    className="text-[#D4AF37] hover:text-[#f3d062] font-medium text-xs flex items-center gap-1 cursor-pointer"
                  >
                    <span>Editar Ficha</span>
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
