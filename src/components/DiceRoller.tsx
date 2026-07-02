import React, { useState, useRef, useEffect } from "react";
import { Dices, X, RefreshCw, Plus, Minus, History, Trash2 } from "lucide-react";

interface RollRecord {
  id: string;
  timestamp: number;
  formula: string;
  rolls: number[];
  modifier: number;
  total: number;
  dieType: string;
}

export default function DiceRoller() {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedDie, setSelectedDie] = useState<number>(20); // Default d20
  const [quantity, setQuantity] = useState<number>(1);
  const [modifier, setModifier] = useState<number>(0);
  const [isRolling, setIsRolling] = useState(false);
  
  // Current roll result state
  const [currentResult, setCurrentResult] = useState<{
    formula: string;
    rolls: number[];
    modifier: number;
    total: number;
  } | null>(null);

  // Roll history state
  const [history, setHistory] = useState<RollRecord[]>([]);

  // Load history from localStorage on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem("dnd_dice_history");
      if (saved) {
        setHistory(JSON.parse(saved));
      }
    } catch (e) {
      console.error("Error loading dice history", e);
    }
  }, []);

  // Save history to localStorage
  const saveHistory = (newHistory: RollRecord[]) => {
    setHistory(newHistory);
    try {
      localStorage.setItem("dnd_dice_history", JSON.stringify(newHistory));
    } catch (e) {
      console.error("Error saving dice history", e);
    }
  };

  const handleRoll = (dieSize: number = selectedDie, qty: number = quantity, mod: number = modifier) => {
    if (isRolling) return;
    
    setIsRolling(true);
    
    // Simulate a brief mechanical delay for rolling satisfaction
    setTimeout(() => {
      const newRolls: number[] = [];
      for (let i = 0; i < qty; i++) {
        newRolls.push(Math.floor(Math.random() * dieSize) + 1);
      }
      
      const sum = newRolls.reduce((a, b) => a + b, 0);
      const total = sum + mod;
      const formula = `${qty}d${dieSize}${mod > 0 ? ` + ${mod}` : mod < 0 ? ` - ${Math.abs(mod)}` : ""}`;
      
      const result = {
        formula,
        rolls: newRolls,
        modifier: mod,
        total
      };
      
      setCurrentResult(result);
      
      const record: RollRecord = {
        id: Math.random().toString(36).substr(2, 9),
        timestamp: Date.now(),
        formula,
        rolls: newRolls,
        modifier: mod,
        total,
        dieType: `d${dieSize}`
      };
      
      const updatedHistory = [record, ...history].slice(0, 20); // Keep last 20 rolls
      saveHistory(updatedHistory);
      setIsRolling(false);
    }, 450);
  };

  const handleQuickRoll = (dieSize: number) => {
    // Quick roll ignores quantity/modifier for instant roll, or we can roll 1dDieSize + modifier
    handleRoll(dieSize, 1, modifier);
  };

  const clearHistory = () => {
    saveHistory([]);
    setCurrentResult(null);
  };

  return (
    <>
      {/* Floating Action Button */}
      <button
        id="dice-roller-fab"
        onClick={() => setIsOpen(!isOpen)}
        className="fixed bottom-6 right-6 z-50 bg-[#D4AF37] hover:bg-[#b08e28] text-black p-4 rounded-full shadow-2xl shadow-black border border-[#ffd700]/30 transition-all duration-300 hover:scale-110 active:scale-95 flex items-center justify-center cursor-pointer group"
        title="Lanzador de Dados D&D"
      >
        <Dices className="w-6 h-6 animate-pulse group-hover:rotate-12 transition-transform" />
      </button>

      {/* Roller Panel Card */}
      {isOpen && (
        <div
          id="dice-roller-panel"
          className="fixed bottom-24 right-6 z-50 w-80 md:w-96 bg-[#111] border border-[#333] rounded-lg shadow-2xl shadow-black text-white p-5 flex flex-col font-sans transition-all duration-300 overflow-hidden"
          style={{ maxHeight: "calc(100vh - 120px)" }}
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-[#333] pb-3 mb-4">
            <div className="flex items-center gap-2">
              <Dices className="text-[#D4AF37] w-5 h-5" />
              <h3 className="font-serif font-bold text-[#D4AF37] text-sm tracking-wide uppercase">
                Torre de Dados
              </h3>
            </div>
            <div className="flex items-center gap-2">
              {history.length > 0 && (
                <button
                  onClick={clearHistory}
                  className="text-[#666] hover:text-red-400 p-1 rounded transition cursor-pointer"
                  title="Borrar Historial"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
              <button
                onClick={() => setIsOpen(false)}
                className="text-[#888] hover:text-white p-1 rounded hover:bg-[#222] transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Dice Selector Grid */}
          <div className="space-y-3">
            <span className="block text-[10px] font-bold text-[#888] uppercase tracking-wider">
              1. Seleccionar Dado (Click para lanzamiento rápido)
            </span>
            <div className="grid grid-cols-4 gap-2">
              {[4, 6, 8, 10, 12, 20, 100].map((size) => {
                const isSelected = selectedDie === size;
                return (
                  <button
                    key={size}
                    onClick={() => {
                      setSelectedDie(size);
                      handleQuickRoll(size);
                    }}
                    className={`p-2 rounded text-xs font-mono font-bold border transition flex flex-col items-center justify-center gap-1 cursor-pointer active:scale-95 ${
                      isSelected
                        ? "bg-[#D4AF37]/10 border-[#D4AF37] text-[#D4AF37]"
                        : "bg-[#1A1A1A] border-[#222] text-[#AAA] hover:border-[#444] hover:text-white"
                    }`}
                  >
                    <span className="text-[10px] text-[#888]">d</span>
                    <span className="text-sm">{size}</span>
                  </button>
                );
              })}
              {/* Reset button to default stats */}
              <button
                onClick={() => {
                  setSelectedDie(20);
                  setQuantity(1);
                  setModifier(0);
                }}
                className="p-2 rounded text-[10px] font-bold bg-[#1A1A1A] border border-[#222] text-[#888] hover:text-white hover:border-[#333] flex flex-col items-center justify-center gap-1 cursor-pointer"
                title="Resetear Configuración"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            </div>
          </div>

          {/* Advanced config: Qty & Modifier */}
          <div className="grid grid-cols-2 gap-4 mt-4 bg-[#0F0F0F] p-3 rounded border border-[#222]">
            {/* Quantity */}
            <div className="space-y-1">
              <label className="block text-[9px] font-bold text-[#888] uppercase tracking-wider">
                Cantidad
              </label>
              <div className="flex items-center justify-between bg-[#1A1A1A] border border-[#333] rounded px-1 py-0.5">
                <button
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className="text-[#888] hover:text-white p-1 cursor-pointer"
                >
                  <Minus className="w-3 h-3" />
                </button>
                <span className="text-xs font-mono font-bold w-6 text-center">
                  {quantity}
                </span>
                <button
                  onClick={() => setQuantity(Math.min(20, quantity + 1))}
                  className="text-[#888] hover:text-white p-1 cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                </button>
              </div>
            </div>

            {/* Modifier */}
            <div className="space-y-1">
              <label className="block text-[9px] font-bold text-[#888] uppercase tracking-wider">
                Modificador
              </label>
              <div className="flex items-center justify-between bg-[#1A1A1A] border border-[#333] rounded px-1 py-0.5">
                <button
                  onClick={() => setModifier(modifier - 1)}
                  className="text-[#888] hover:text-white p-1 cursor-pointer"
                >
                  <Minus className="w-3 h-3" />
                </button>
                <span className={`text-xs font-mono font-bold w-8 text-center ${modifier > 0 ? "text-emerald-400" : modifier < 0 ? "text-red-400" : ""}`}>
                  {modifier > 0 ? `+${modifier}` : modifier}
                </span>
                <button
                  onClick={() => setModifier(modifier + 1)}
                  className="text-[#888] hover:text-white p-1 cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                </button>
              </div>
            </div>
          </div>

          {/* Launch Roller Button */}
          <button
            onClick={() => handleRoll()}
            disabled={isRolling}
            className="w-full mt-4 bg-[#D4AF37] hover:bg-[#b08e28] text-black font-bold py-2 px-4 rounded text-xs flex items-center justify-center space-x-1.5 transition active:scale-95 cursor-pointer disabled:opacity-50"
          >
            {isRolling ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span className="font-serif">¡Lanzando {quantity}d{selectedDie}...!</span>
              </>
            ) : (
              <>
                <Dices className="w-3.5 h-3.5" />
                <span className="font-serif uppercase tracking-wider">Lanzar {quantity}d{selectedDie} {modifier > 0 ? `+ ${modifier}` : modifier < 0 ? `- ${Math.abs(modifier)}` : ""}</span>
              </>
            )}
          </button>

          {/* Rolling Showcase Box */}
          <div className="mt-4 flex-1 overflow-y-auto space-y-4 pr-1 scrollbar-thin">
            {/* Live outcome block */}
            {(isRolling || currentResult) && (
              <div className="bg-[#1A1A1A] border border-[#333] rounded p-4 text-center relative overflow-hidden">
                {isRolling ? (
                  <div className="py-4 space-y-2">
                    <div className="flex justify-center gap-1.5 animate-bounce">
                      <span className="w-2.5 h-2.5 bg-[#D4AF37] rounded-full" />
                      <span className="w-2.5 h-2.5 bg-[#D4AF37] rounded-full [animation-delay:0.2s]" />
                      <span className="w-2.5 h-2.5 bg-[#D4AF37] rounded-full [animation-delay:0.4s]" />
                    </div>
                    <span className="text-xs text-[#888] font-mono">Agitando los dados en la bandeja...</span>
                  </div>
                ) : (
                  currentResult && (
                    <div className="space-y-1">
                      <span className="text-[10px] font-bold text-[#888] uppercase tracking-wider">
                        Resultado ({currentResult.formula})
                      </span>
                      <div className="text-4xl font-serif font-extrabold text-[#D4AF37] tracking-tight">
                        {currentResult.total}
                      </div>
                      <div className="text-[10px] text-[#AAA] font-mono">
                        Dados: [{currentResult.rolls.join(" + ")}]
                        {currentResult.modifier !== 0 && ` ${currentResult.modifier > 0 ? "+" : "-"} ${Math.abs(currentResult.modifier)}`}
                      </div>
                    </div>
                  )
                )}
              </div>
            )}

            {/* History Feed */}
            <div className="space-y-2">
              <span className="text-[10px] font-bold text-[#888] uppercase tracking-wider flex items-center gap-1 border-b border-[#222] pb-1">
                <History className="w-3 h-3 text-[#D4AF37]" />
                Historial de Tiradas
              </span>

              {history.length === 0 ? (
                <p className="text-[11px] text-[#555] italic text-center py-2">
                  No hay lanzamientos en esta sesión.
                </p>
              ) : (
                <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                  {history.map((record) => (
                    <div
                      key={record.id}
                      className="flex items-center justify-between bg-[#0F0F0F] border border-[#222] hover:border-[#333] p-1.5 rounded text-[11px] transition"
                    >
                      <div className="flex flex-col">
                        <span className="font-mono text-white text-[10px] font-semibold">
                          {record.formula}
                        </span>
                        <span className="text-[9px] text-[#666] font-mono truncate max-w-[140px]">
                          [{record.rolls.join("+")}] {record.modifier !== 0 ? (record.modifier > 0 ? `+${record.modifier}` : record.modifier) : ""}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="font-serif font-bold text-[#D4AF37] text-xs">
                          {record.total}
                        </span>
                        <span className="block text-[8px] text-[#555] font-mono">
                          {new Date(record.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
