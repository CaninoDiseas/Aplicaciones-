/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { Adventure, Character, CompletedAdventure } from "../types";
import { motion, AnimatePresence } from "motion/react";
import { 
  Trophy, Plus, Trash2, Calendar, Users, FileText, 
  Sparkles, Compass, CheckSquare, Bookmark, Save, AlertCircle
} from "lucide-react";

interface CompletedAdventuresTrackerProps {
  completedAdventures: CompletedAdventure[];
  adventures: Adventure[];
  characters: Character[];
  onSaveCompletedAdventure: (completed: CompletedAdventure) => void;
  onDeleteCompletedAdventure: (id: string) => void;
}

export default function CompletedAdventuresTracker({
  completedAdventures,
  adventures,
  characters,
  onSaveCompletedAdventure,
  onDeleteCompletedAdventure
}: CompletedAdventuresTrackerProps) {
  const [showForm, setShowForm] = useState(false);
  
  // Form states
  const [selectedAdventureId, setSelectedAdventureId] = useState("");
  const [selectedCharacterIds, setSelectedCharacterIds] = useState<string[]>([]);
  const [customPartyMembersInput, setCustomPartyMembersInput] = useState("");
  const [notes, setNotes] = useState("");
  const [completedDate, setCompletedDate] = useState(new Date().toISOString().substring(0, 10));

  const handleToggleCharacter = (charId: string) => {
    setSelectedCharacterIds(prev =>
      prev.includes(charId) 
        ? prev.filter(id => id !== charId) 
        : [...prev, charId]
    );
  };

  const handleSave = () => {
    let adventureTitle = "Aventura Desconocida";
    let advId = selectedAdventureId;

    if (selectedAdventureId === "other") {
      adventureTitle = customPartyMembersInput.trim() || "Aventura Personalizada";
      advId = "custom";
    } else {
      const adv = adventures.find(a => a.id === selectedAdventureId);
      if (adv) {
        adventureTitle = adv.title;
      }
    }

    if (!selectedAdventureId) return;

    // Get names of selected characters
    const selectedCharNames = characters
      .filter(c => selectedCharacterIds.includes(c.id))
      .map(c => `${c.name} (${c.race} ${c.charClass})`);

    // Add custom text if any
    const finalParty = [...selectedCharNames];
    if (selectedAdventureId === "other" && customPartyMembersInput) {
      // Just in case they put something custom in the other fields
    }

    const newCompleted: CompletedAdventure = {
      id: `completed_${Date.now()}`,
      adventureId: advId,
      adventureTitle,
      completedAt: new Date(completedDate).getTime(),
      partyMembers: finalParty.length > 0 ? finalParty : ["Héroes de Leyenda"],
      notes: notes.trim()
    };

    onSaveCompletedAdventure(newCompleted);
    resetForm();
  };

  const resetForm = () => {
    setSelectedAdventureId("");
    setSelectedCharacterIds([]);
    setCustomPartyMembersInput("");
    setNotes("");
    setCompletedDate(new Date().toISOString().substring(0, 10));
    setShowForm(false);
  };

  // Filter out already completed adventures to avoid duplicates if desired, or let them complete multiple times
  const availableAdventures = adventures;

  return (
    <div className="space-y-8 max-w-5xl mx-auto px-4 py-6 text-[#E0E0E0]">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-[#333] pb-5">
        <div>
          <h2 className="text-2xl font-serif font-bold text-white flex items-center gap-2">
            <Trophy className="text-[#D4AF37] w-7 h-7 animate-pulse" />
            Crónicas de Aventuras Completadas
          </h2>
          <p className="text-sm text-[#AAA] mt-1">
            Registra y conmemora las aventuras de rol finalizadas por tus jugadores, guardando sus nombres y las crónicas de su victoria para siempre.
          </p>
        </div>

        {!showForm && (
          <button
            onClick={() => setShowForm(true)}
            className="bg-[#D4AF37] text-black font-bold py-2 px-4 rounded flex items-center space-x-1.5 hover:bg-[#b08e28] transition active:scale-95 shadow"
          >
            <Plus className="w-5 h-5" />
            <span>Registrar Completada</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left column: Record Form */}
        {showForm && (
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-[#1A1A1A] p-6 rounded border border-[#D4AF37] shadow-lg space-y-5">
              <div className="flex items-center justify-between border-b border-[#333] pb-2.5">
                <h3 className="font-bold text-[#D4AF37] text-md">Archivar Aventura</h3>
                <button
                  onClick={resetForm}
                  className="text-xs text-[#888] hover:text-white underline transition"
                >
                  Cancelar
                </button>
              </div>

              <div className="space-y-4 text-sm">
                {/* Select adventure */}
                <div>
                  <label className="block text-xs font-semibold text-[#888] uppercase tracking-wide mb-1">
                    Seleccionar Aventura Finalizada *
                  </label>
                  <select
                    value={selectedAdventureId}
                    onChange={(e) => setSelectedAdventureId(e.target.value)}
                    className="w-full bg-[#0F0F0F] border border-[#333] rounded p-2.5 text-sm text-[#E0E0E0] outline-none focus:border-[#D4AF37]"
                  >
                    <option value="">-- Selecciona una aventura --</option>
                    {availableAdventures.map(adv => (
                      <option key={adv.id} value={adv.id}>
                        {adv.title} ({adv.levelRange})
                      </option>
                    ))}
                    <option value="other">-- Otra Aventura / Título Personalizado --</option>
                  </select>
                </div>

                {selectedAdventureId === "other" && (
                  <div>
                    <label className="block text-xs font-semibold text-[#888] uppercase tracking-wide mb-1">
                      Título de la Aventura Personalizada *
                    </label>
                    <input
                      type="text"
                      value={customPartyMembersInput}
                      onChange={(e) => setCustomPartyMembersInput(e.target.value)}
                      placeholder="Ej. El Despertar del Dragón Rojo"
                      className="w-full bg-[#0F0F0F] border border-[#333] rounded p-2.5 text-sm text-[#E0E0E0] outline-none focus:border-[#D4AF37]"
                    />
                  </div>
                )}

                {/* Select date */}
                <div>
                  <label className="block text-xs font-semibold text-[#888] uppercase tracking-wide mb-1">
                    Fecha de Finalización
                  </label>
                  <input
                    type="date"
                    value={completedDate}
                    onChange={(e) => setCompletedDate(e.target.value)}
                    className="w-full bg-[#0F0F0F] border border-[#333] rounded p-2.5 text-sm text-[#E0E0E0] outline-none focus:border-[#D4AF37]"
                  />
                </div>

                {/* Checkbox of party characters */}
                <div>
                  <label className="block text-xs font-semibold text-[#888] uppercase tracking-wide mb-1">
                    ¿Qué héroes completaron la hazaña? (De tu Repositorio)
                  </label>
                  {characters.length === 0 ? (
                    <div className="p-3 bg-[#111] border border-[#333] rounded text-xs text-[#888] italic">
                      No tienes aventureros creados en el menú de Personajes. Se registrará genéricamente o puedes crear personajes primero.
                    </div>
                  ) : (
                    <div className="max-h-36 overflow-y-auto bg-black/40 border border-[#333] rounded p-2.5 space-y-2">
                      {characters.map(char => {
                        const isChecked = selectedCharacterIds.includes(char.id);
                        return (
                          <label key={char.id} className="flex items-center space-x-2.5 text-xs text-[#E0E0E0] cursor-pointer hover:text-white transition">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => handleToggleCharacter(char.id)}
                              className="accent-[#D4AF37]"
                            />
                            <span>{char.name} <span className="text-[#888]">(Nvl {char.level} • {char.charClass})</span></span>
                          </label>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Chronicle notes */}
                <div>
                  <label className="block text-xs font-semibold text-[#888] uppercase tracking-wide mb-1">
                    Notas de la Crónica / Hazañas Destacadas
                  </label>
                  <textarea
                    rows={4}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Describe brevemente cómo vencieron al jefe final, qué tesoros encontraron o si hubo alguna muerte memorable..."
                    className="w-full bg-[#0F0F0F] border border-[#333] rounded p-2.5 text-sm text-[#E0E0E0] outline-none focus:border-[#D4AF37]"
                  />
                </div>
              </div>

              <button
                onClick={handleSave}
                disabled={!selectedAdventureId || (selectedAdventureId === "other" && !customPartyMembersInput.trim())}
                className="w-full bg-[#D4AF37] text-black font-bold py-3 px-4 rounded hover:bg-[#b08e28] transition flex items-center justify-center space-x-2 disabled:opacity-50 disabled:hover:bg-[#D4AF37]"
              >
                <Save className="w-5 h-5" />
                <span>Archivar Crónica de Victoria</span>
              </button>
            </div>
          </div>
        )}

        {/* Right column / Timeline Archives */}
        <div className={showForm ? "lg:col-span-7 space-y-4" : "lg:col-span-12 space-y-4"}>
          <div className="flex items-center justify-between mb-2">
            <h3 className="font-bold text-white text-md flex items-center gap-2">
              <Bookmark className="text-[#D4AF37] w-5 h-5" />
              <span>Registro de Victorias Históricas ({completedAdventures.length})</span>
            </h3>
          </div>

          {completedAdventures.length === 0 ? (
            <div className="bg-[#1A1A1A] border border-[#333] rounded p-12 text-center text-[#888]">
              <Trophy className="w-12 h-12 text-[#444] mx-auto mb-3" />
              <p className="font-medium text-[#E0E0E0]">No hay registros de victorias.</p>
              <p className="text-xs mt-1">Cuando tus jugadores completen una campaña o un tutorial, archiva su logro aquí para tener un muro de héroes.</p>
            </div>
          ) : (
            <div className="space-y-4">
              <AnimatePresence>
                {[...completedAdventures].sort((a, b) => b.completedAt - a.completedAt).map((cAdv) => (
                  <motion.div
                    key={cAdv.id}
                    layout
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="bg-[#1A1A1A] border-l-4 border-[#D4AF37] rounded-r border-y border-r border-[#333] p-5 space-y-3 relative hover:border-[#D4AF37]/50 transition"
                  >
                    {/* Delete button top right */}
                    <button
                      onClick={() => onDeleteCompletedAdventure(cAdv.id)}
                      className="absolute top-4 right-4 text-[#888] hover:text-red-400 transition"
                      title="Eliminar registro"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>

                    <div className="flex items-center space-x-2.5 text-xs text-[#888]">
                      <Calendar className="w-4 h-4 text-[#D4AF37]" />
                      <span>{new Date(cAdv.completedAt).toLocaleDateString("es-ES", { year: 'numeric', month: 'long', day: 'numeric' })}</span>
                      <span className="w-1.5 h-1.5 rounded-full bg-slate-700" />
                      <span className="text-[10px] uppercase font-mono bg-black/60 text-[#D4AF37] px-2 py-0.5 rounded border border-[#2d2d2d]">Victoria</span>
                    </div>

                    <h4 className="text-lg font-serif font-bold text-white pr-6">
                      {cAdv.adventureTitle}
                    </h4>

                    {/* Heroes party list */}
                    <div className="space-y-1">
                      <p className="text-[10px] text-[#888] uppercase tracking-wide font-bold flex items-center gap-1">
                        <Users className="w-3.5 h-3.5 text-[#D4AF37]" />
                        Elenco de Héroes Triunfantes:
                      </p>
                      <div className="flex flex-wrap gap-1.5 pt-0.5">
                        {cAdv.partyMembers.map((partyMem, idx) => (
                          <span
                            key={idx}
                            className="bg-black/60 border border-[#2d2d2d] rounded-full px-2.5 py-0.5 text-xs text-white"
                          >
                            {partyMem}
                          </span>
                        ))}
                      </div>
                    </div>

                    {cAdv.notes && (
                      <div className="bg-[#131313] rounded border border-[#2c2c2c] p-3 text-xs leading-relaxed text-[#AAA] italic relative">
                        <p className="font-semibold text-[10px] uppercase tracking-wide text-[#888] mb-1 font-mono not-italic">Crónicas del DM:</p>
                        "{cAdv.notes}"
                      </div>
                    )}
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
