/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { DndMap, MapCell, Story } from "../types";
import { generateOfflineMap } from "../lib/gemini";
import { motion } from "motion/react";
import { Save, Trash2, Map as MapIcon, Grid, Edit3, Sparkles, Sliders, ShieldAlert, FileText } from "lucide-react";

interface MapCreatorProps {
  stories: Story[];
  maps: DndMap[];
  onSaveMap: (map: DndMap) => void;
  onDeleteMap: (id: string) => void;
  activeStoryId?: string;
}

export default function MapCreator({
  stories,
  maps,
  onSaveMap,
  onDeleteMap,
  activeStoryId
}: MapCreatorProps) {
  const [mapName, setMapName] = useState("");
  const [terrainType, setTerrainType] = useState("Calabozo de Piedra");
  const [layout, setLayout] = useState("Cámaras Conectadas");
  const [obstacleDensity, setObstacleDensity] = useState("Media");
  const [elementDensity, setElementDensity] = useState("Normal");
  const [selectedStoryId, setSelectedStoryId] = useState(activeStoryId || "");
  const [notes, setNotes] = useState("");

  // Grid sizing
  const [rows, setRows] = useState(12);
  const [cols, setCols] = useState(12);
  const [cells, setCells] = useState<MapCell[]>([]);
  const [activeTool, setActiveTool] = useState<string>("muro"); // wall is default draw tool
  const [currentMapId, setCurrentMapId] = useState<string | null>(null);

  // Initialize empty grid on load
  useEffect(() => {
    if (cells.length === 0) {
      handleClearGrid();
    }
  }, []);

  const handleClearGrid = () => {
    const initialCells: MapCell[] = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        // Outer wall borders default for safety
        const isBorder = r === 0 || r === rows - 1 || c === 0 || c === cols - 1;
        initialCells.push({
          row: r,
          col: c,
          type: isBorder ? "muro" : "piso"
        });
      }
    }
    setCells(initialCells);
    setCurrentMapId(null);
  };

  const handleResizeGrid = () => {
    const newCells: MapCell[] = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        // Try to preserve existing cell type if within bounds
        const existing = cells.find(cell => cell.row === r && cell.col === c);
        if (existing) {
          newCells.push(existing);
        } else {
          const isBorder = r === 0 || r === rows - 1 || c === 0 || c === cols - 1;
          newCells.push({
            row: r,
            col: c,
            type: isBorder ? "muro" : "piso"
          });
        }
      }
    }
    setCells(newCells);
  };

  const handleCellClick = (row: number, col: number) => {
    setCells(prevCells =>
      prevCells.map(cell =>
        cell.row === row && cell.col === col
          ? { ...cell, type: activeTool }
          : cell
      )
    );
  };

  const handleGenerateAutomatic = () => {
    const finalName = mapName.trim() !== "" ? mapName : `Mapa de ${terrainType}`;
    const generated = generateOfflineMap(
      finalName,
      terrainType,
      layout,
      obstacleDensity,
      elementDensity,
      rows,
      cols
    );
    
    setCells(generated.cells);
    setMapName(generated.name);
    setRows(generated.gridSize.rows);
    setCols(generated.gridSize.cols);
    setNotes(generated.notes || "");
    setCurrentMapId(generated.id);
  };

  const handleSave = () => {
    const finalName = mapName.trim() !== "" ? mapName : `Mapa de ${terrainType}`;
    
    const mapToSave: DndMap = {
      id: currentMapId || "map_" + Math.random().toString(36).substring(2, 9),
      name: finalName,
      terrainType,
      gridSize: { rows, cols },
      cells,
      notes,
      storyId: selectedStoryId || undefined,
      createdAt: Date.now()
    };

    onSaveMap(mapToSave);
    
    // Clear / Reset
    handleClearGrid();
    setMapName("");
    setNotes("");
    setCurrentMapId(null);
  };

  const handleLoadSavedMap = (m: DndMap) => {
    setCurrentMapId(m.id);
    setMapName(m.name);
    setTerrainType(m.terrainType);
    setRows(m.gridSize.rows);
    setCols(m.gridSize.cols);
    setCells(m.cells);
    setNotes(m.notes || "");
    setSelectedStoryId(m.storyId || "");
  };

  // Helper to get styling for cell types
  const getCellStyles = (type: string) => {
    switch (type) {
      case "muro":
        return "bg-slate-700 border-slate-800 text-slate-100";
      case "piso":
        return "bg-amber-100/70 border-amber-200/40 text-amber-900";
      case "agua":
        return "bg-sky-500/80 border-sky-600 text-white";
      case "cofre":
        return "bg-amber-400 border-amber-500 font-bold text-amber-950";
      case "enemigo":
        return "bg-red-500 border-red-600 font-bold text-white";
      case "puerta":
        return "bg-amber-700 border-amber-800 font-bold text-amber-100";
      case "vacio":
        return "bg-slate-950 border-slate-900";
      default:
        return "bg-slate-100";
    }
  };

  // Icon representations - replaced with empty strings for pure color mapping
  const getCellEmoji = (type: string) => {
    return "";
  };

  const tools = [
    { id: "muro", label: "Muro", color: "bg-slate-700" },
    { id: "piso", label: "Piso", color: "bg-amber-100/70 border border-amber-200/40" },
    { id: "agua", label: "Agua / Lava", color: "bg-sky-500/80 border border-sky-600" },
    { id: "cofre", label: "Cofre", color: "bg-amber-400 border border-amber-500" },
    { id: "enemigo", label: "Enemigo", color: "bg-red-500 border border-red-600" },
    { id: "puerta", label: "Puerta", color: "bg-amber-700 border border-amber-800" },
    { id: "vacio", label: "Vacío", color: "bg-slate-950 border border-slate-900" },
  ];

  return (
    <div className="space-y-8 max-w-5xl mx-auto px-4 py-6">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-[#333] pb-5">
        <div>
          <h2 className="text-2xl font-serif font-bold text-white flex items-center gap-2">
            <MapIcon className="text-[#D4AF37] w-7 h-7" />
            Generador & Editor de Mapas Tácticos
          </h2>
          <p className="text-sm text-[#AAA] mt-1">
            Diseña cuadrículas tácticas interactivas para tus combates, genera terrenos automáticamente o dibuja con tu pincel táctico.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Settings and Palette (Left) */}
        <div className="lg:col-span-4 bg-[#1A1A1A] p-6 rounded border border-[#333] shadow-sm space-y-6">
          {/* Section 1: Setup */}
          <div className="space-y-4">
            <h3 className="font-semibold text-[#D4AF37] text-md border-b border-[#333] pb-1.5 flex items-center gap-2 font-serif">
              <Sliders className="w-4 h-4 text-[#D4AF37]" />
              1. Configuración del Terreno
            </h3>
            
            <div>
              <label className="block text-xs font-semibold text-[#888] uppercase tracking-wide mb-1">
                Nombre del Mapa
              </label>
              <input
                type="text"
                placeholder="Ej: Guarida del Culto..."
                value={mapName}
                onChange={(e) => setMapName(e.target.value)}
                className="w-full bg-[#0F0F0F] border border-[#333] rounded p-2 text-sm text-[#E0E0E0] outline-none focus:border-[#D4AF37]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#888] uppercase tracking-wide mb-1">
                Tipo de Terreno
              </label>
              <select
                value={terrainType}
                onChange={(e) => setTerrainType(e.target.value)}
                className="w-full bg-[#0F0F0F] border border-[#333] rounded p-2 text-sm text-[#E0E0E0] outline-none focus:border-[#D4AF37]"
              >
                <option>Calabozo de Piedra</option>
                <option>Bosque / Sendero de Tierra</option>
                <option>Río / Cueva de Agua</option>
                <option>Volcán / Caverna de Lava</option>
                <option>Desierto / Templo de Arena</option>
                <option>Ruinas Ancestrales</option>
                <option>Alcantarillas de la Ciudad</option>
                <option>Cripta de No-muertos</option>
                <option>Barco Pirata / Cubierta</option>
                <option>Mansión Embrujada</option>
                <option>Mina de Cristal Abandonada</option>
                <option>Glaciar Gélido</option>
                <option>Nexo del Plano Astral</option>
                <option>Jungla Ancestral y Densas Raíces</option>
                <option>Plaza de la Ciudad / Mercado</option>
                <option>Pantano de la Bruja / Ciénaga</option>
                <option>Ciudadela de los Enanos</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#888] uppercase tracking-wide mb-1">
                Distribución (Layout)
              </label>
              <select
                value={layout}
                onChange={(e) => setLayout(e.target.value)}
                className="w-full bg-[#0F0F0F] border border-[#333] rounded p-2 text-sm text-[#E0E0E0] outline-none focus:border-[#D4AF37]"
              >
                <option>Cámaras Conectadas</option>
                <option>Espacio Abierto</option>
                <option>Pasillos Laberínticos</option>
                <option>Islas de Terreno / Separadas</option>
                <option>Forma de Cruz</option>
                <option>Arena de Combate</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#888] uppercase tracking-wide mb-1">
                Densidad de Obstáculos
              </label>
              <select
                value={obstacleDensity}
                onChange={(e) => setObstacleDensity(e.target.value)}
                className="w-full bg-[#0F0F0F] border border-[#333] rounded p-2 text-sm text-[#E0E0E0] outline-none focus:border-[#D4AF37]"
              >
                <option>Baja</option>
                <option>Media</option>
                <option>Alta</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#888] uppercase tracking-wide mb-1">
                Cantidad de Elementos (Cofres/Enemigos)
              </label>
              <select
                value={elementDensity}
                onChange={(e) => setElementDensity(e.target.value)}
                className="w-full bg-[#0F0F0F] border border-[#333] rounded p-2 text-sm text-[#E0E0E0] outline-none focus:border-[#D4AF37]"
              >
                <option>Pocos</option>
                <option>Normal</option>
                <option>Muchos</option>
              </select>
            </div>

            <button
              onClick={handleGenerateAutomatic}
              className="w-full bg-[#D4AF37] hover:bg-[#b08e28] text-black font-bold py-2 px-4 rounded flex items-center justify-center space-x-2 transition active:scale-95 cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-black" />
              <span>Generar Terreno Automático</span>
            </button>
          </div>

          {/* Section 2: Drawing Tools Palette */}
          <div className="space-y-3">
            <h3 className="font-semibold text-[#D4AF37] text-md border-b border-[#333] pb-1.5 flex items-center gap-2 font-serif">
              <Edit3 className="w-4 h-4 text-[#D4AF37]" />
              2. Herramientas de Dibujo
            </h3>
            
            <p className="text-xs text-[#AAA]">Selecciona un elemento y haz clic en la cuadrícula para colocarlo:</p>
            
            <div className="grid grid-cols-2 gap-2">
              {tools.map((tool) => {
                const isActive = activeTool === tool.id;
                return (
                  <button
                    key={tool.id}
                    onClick={() => setActiveTool(tool.id)}
                    className={`flex items-center space-x-2 p-2 rounded text-xs font-medium border transition cursor-pointer ${
                      isActive
                        ? "border-[#D4AF37] bg-[#D4AF37]/10 text-white font-semibold"
                        : "border-[#333] hover:border-[#555] text-[#AAA]"
                    }`}
                  >
                    <span className={`w-4 h-4 rounded-sm ${tool.color} flex-shrink-0`} />
                    <span className="truncate">{tool.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Section 3: Grid Size Controls */}
          <div className="space-y-4">
            <h3 className="font-semibold text-[#D4AF37] text-md border-b border-[#333] pb-1.5 flex items-center gap-2 font-serif">
              <Grid className="w-4 h-4 text-[#D4AF37]" />
              3. Dimensiones
            </h3>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#888] mb-1">Filas (Max 16)</label>
                <input
                  type="number"
                  min="5"
                  max="16"
                  value={rows}
                  onChange={(e) => setRows(Math.min(16, Math.max(5, parseInt(e.target.value) || 10)))}
                  className="w-full bg-[#0F0F0F] border border-[#333] rounded p-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#888] mb-1">Colums (Max 16)</label>
                <input
                  type="number"
                  min="5"
                  max="16"
                  value={cols}
                  onChange={(e) => setCols(Math.min(16, Math.max(5, parseInt(e.target.value) || 10)))}
                  className="w-full bg-[#0F0F0F] border border-[#333] rounded p-2 text-sm text-white"
                />
              </div>
            </div>

            <div className="flex gap-2">
              <button
                onClick={handleResizeGrid}
                className="flex-1 bg-[#222] border border-[#333] hover:bg-[#333] text-white py-1.5 px-3 rounded text-xs font-semibold transition cursor-pointer"
              >
                Aplicar Redimensionar
              </button>
              <button
                onClick={handleClearGrid}
                className="bg-[#222] border border-[#333] hover:bg-red-950/20 text-red-400 hover:border-red-900/40 py-1.5 px-3 rounded text-xs font-semibold transition cursor-pointer"
              >
                Limpiar Todo
              </button>
            </div>
          </div>

          {/* Link to story */}
          <div>
            <label className="block text-xs font-semibold text-[#888] uppercase tracking-wide mb-1">
              Asociar a Historia (Opcional)
            </label>
            <select
              value={selectedStoryId}
              onChange={(e) => setSelectedStoryId(e.target.value)}
              className="w-full bg-[#0F0F0F] border border-[#333] rounded p-2 text-sm text-[#E0E0E0] outline-none focus:border-[#D4AF37]"
            >
              <option value="">-- No asociar --</option>
              {stories.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Tactical Canvas Display (Center/Right) */}
        <div className="lg:col-span-8 space-y-6 flex flex-col justify-between">
          <div className="bg-[#1A1A1A] border border-[#333] rounded p-6 shadow-lg flex flex-col items-center justify-center relative overflow-hidden">
            {/* Visual Header Grid stats */}
            <div className="w-full flex justify-between items-center text-xs text-[#AAA] font-mono mb-4 border-b border-[#333] pb-2">
              <span>Dimensiones: {rows} x {cols}</span>
              <span>Herramienta Activa: <strong className="text-[#D4AF37] uppercase">{activeTool}</strong></span>
            </div>

            {/* Grid Container with dynamic rows/columns styling */}
            <div 
              className="grid gap-1 bg-[#0F0F0F] p-3 rounded border border-[#222] shadow-inner w-full max-w-full overflow-auto touch-none"
              style={{
                gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))`,
                gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
                maxHeight: "450px"
              }}
            >
              {cells.map((cell, idx) => {
                const styleClasses = getCellStyles(cell.type);
                const emoji = getCellEmoji(cell.type);
                return (
                  <button
                    key={`${cell.row}-${cell.col}-${idx}`}
                    onClick={() => handleCellClick(cell.row, cell.col)}
                    className={`aspect-square w-full min-w-[28px] md:min-w-[36px] flex items-center justify-center text-xs md:text-sm font-semibold border border-[#222]/50 rounded cursor-pointer select-none transition duration-100 transform active:scale-90 hover:brightness-110 ${styleClasses}`}
                    title={`Fila ${cell.row}, Columna ${cell.col} (${cell.type})`}
                  >
                    <span>{emoji}</span>
                  </button>
                );
              })}
            </div>

            {/* Grid Cell Labels Legend */}
            <div className="mt-4 flex flex-wrap gap-4 justify-center text-[10px] text-[#AAA] font-mono">
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 bg-slate-700 border border-slate-800 rounded-xs inline-block" />
                Muro
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 bg-amber-100/70 border border-amber-200/40 rounded-xs inline-block" />
                Piso
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 bg-sky-500/80 border border-sky-600 rounded-xs inline-block" />
                Agua / Lava
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 bg-amber-700 border border-amber-800 rounded-xs inline-block" />
                Puerta
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 bg-amber-400 border border-amber-500 rounded-xs inline-block" />
                Cofre
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 bg-red-500 border border-red-600 rounded-xs inline-block" />
                Enemigo
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 bg-slate-950 border border-slate-900 rounded-xs inline-block" />
                Vacío
              </span>
            </div>
          </div>

          {/* Notes and Saving Section */}
          <div className="bg-[#1A1A1A] p-5 rounded border border-[#333] space-y-4">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#D4AF37] uppercase tracking-wide flex items-center gap-1">
                <FileText className="w-3.5 h-3.5 text-[#D4AF37]" />
                Notas de DM / Leyenda del Mapa
              </label>
              <textarea
                rows={3}
                placeholder="Añade descripciones del entorno, monstruos ocultos en las salas, trampas rúnicas, o cofres especiales..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full bg-[#0F0F0F] border border-[#333] rounded p-2.5 text-xs text-[#E0E0E0] outline-none focus:border-[#D4AF37]"
              />
            </div>

            <div className="flex justify-between items-center pt-2 border-t border-[#333]">
              <span className="text-xs text-[#AAA] italic">Los mapas tácticos se guardan y sincronizan localmente.</span>
              <button
                onClick={handleSave}
                className="bg-[#D4AF37] hover:bg-[#b08e28] text-black font-bold py-2 px-6 rounded flex items-center space-x-2 transition active:scale-95 shadow cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>Guardar Mapa Táctico</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Saved Maps segment */}
      <div className="mt-12 space-y-4">
        <h3 className="font-bold text-[#D4AF37] text-lg border-b border-[#333] pb-2 font-serif">Mapas Guardados</h3>
        {maps.length === 0 ? (
          <p className="text-sm text-[#888] italic">No hay mapas guardados en el sistema local.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {maps.map((map) => (
              <div
                key={map.id}
                className="bg-[#1A1A1A] border border-[#333] hover:border-[#555] p-4 rounded shadow-xs transition duration-150 flex flex-col justify-between"
              >
                <div>
                  <div className="flex justify-between items-start">
                    <span className="bg-[#252525] text-amber-400 border border-amber-900/50 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase">
                      {map.terrainType}
                    </span>
                    <button
                      onClick={() => onDeleteMap(map.id)}
                      className="text-[#888] hover:text-red-400 hover:bg-red-900/20 rounded p-1 transition"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <h4 className="font-bold text-white mt-2 text-md">{map.name}</h4>
                  <p className="text-xs text-[#888] font-mono mt-0.5">Grid: {map.gridSize.rows}x{map.gridSize.cols}</p>
                  
                  {map.notes && (
                    <p className="text-xs text-[#CCC] line-clamp-2 mt-2 bg-[#0F0F0F] border border-[#222] p-2 rounded italic">
                      {map.notes}
                    </p>
                  )}
                </div>

                <div className="mt-4 pt-2 border-t border-[#333] flex items-center justify-between">
                  {map.storyId ? (
                    <span className="text-[10px] text-[#D4AF37] font-medium">En Historia</span>
                  ) : (
                    <span className="text-[10px] text-[#888] italic">Libre</span>
                  )}
                  <button
                    onClick={() => handleLoadSavedMap(map)}
                    className="text-[#D4AF37] hover:text-[#f3d062] font-medium text-xs flex items-center gap-1 cursor-pointer"
                  >
                    <span>Editar / Dibujar</span>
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
