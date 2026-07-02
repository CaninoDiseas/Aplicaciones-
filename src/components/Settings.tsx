/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { AppState, CampaignSlot } from "../lib/store";
import { 
  Settings as SettingsIcon, RefreshCw, Wifi, WifiOff, Download, 
  Upload, Trash2, Smartphone, Monitor, CheckCircle, ShieldAlert,
  Plus, Edit3, Globe, Save, Trash, HelpCircle, Users, Radio
} from "lucide-react";

interface SettingsProps {
  syncRoomId: string;
  onChangeSyncRoomId: (id: string) => void;
  isOnline: boolean;
  appState: AppState;
  onImportState: (newState: AppState) => void;
  onClearAllData: () => void;
  onManualSync: () => void;
  campaignSlots?: CampaignSlot[];
  activeSlotId?: string;
  onSwitchSlot?: (slotId: string) => void;
  onCreateOfflineSlot?: (name: string) => void;
  onJoinOrHostOnlineSlot?: (roomId: string, mode: "join" | "host") => Promise<{ success: boolean; error?: string }>;
  onDeleteSlot?: (slotId: string) => void;
  onRenameSlot?: (slotId: string, name: string) => void;
}

export default function Settings({
  syncRoomId,
  onChangeSyncRoomId,
  isOnline,
  appState,
  onImportState,
  onClearAllData,
  onManualSync,
  campaignSlots = [],
  activeSlotId = "",
  onSwitchSlot = () => {},
  onCreateOfflineSlot = () => {},
  onJoinOrHostOnlineSlot = async () => ({ success: false }),
  onDeleteSlot = () => {},
  onRenameSlot = () => {}
}: SettingsProps) {
  // Offline slot inputs
  const [newOfflineName, setNewOfflineName] = useState("");
  // Online slot inputs
  const [roomInput, setRoomInput] = useState("");
  const [onlineMode, setOnlineMode] = useState<"join" | "host">("join");
  const [isProcessingOnline, setIsProcessingOnline] = useState(false);

  // Rename states
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameText, setRenameText] = useState("");

  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const handleCreateCampaign = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");
    const name = newOfflineName.trim();
    if (!name) {
      setErrorMsg("El nombre de la campaña no puede estar vacío.");
      return;
    }
    onCreateOfflineSlot(name);
    setNewOfflineName("");
    setSuccessMsg(`¡Campaña offline "${name}" creada y seleccionada con éxito! Ya podéis jugar todos juntos en este mismo dispositivo.`);
  };

  const handleOnlineConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");
    const code = roomInput.trim().toLowerCase();
    if (!code) {
      setErrorMsg("El código de sala no puede estar vacío.");
      return;
    }

    setIsProcessingOnline(true);
    try {
      const res = await onJoinOrHostOnlineSlot(code, onlineMode);
      if (res.success) {
        setRoomInput("");
        setSuccessMsg(
          onlineMode === "join" 
            ? `¡Te has unido con éxito a la sala online: ${code.toUpperCase()}! Los datos remotos se han cargado.` 
            : `¡Has creado y hospedado la sala online: ${code.toUpperCase()}! Tu campaña actual ya está disponible para otros dispositivos.`
        );
      } else {
        setErrorMsg(res.error || "No se pudo realizar la acción.");
      }
    } catch (err: any) {
      setErrorMsg(err.message || "Error al conectar con la sala online.");
    } finally {
      setIsProcessingOnline(false);
    }
  };

  const handleStartRename = (slot: CampaignSlot) => {
    setRenamingId(slot.id);
    setRenameText(slot.name);
  };

  const handleSaveRename = (slotId: string) => {
    if (renameText.trim()) {
      onRenameSlot(slotId, renameText.trim());
    }
    setRenamingId(null);
  };

  const handleGenerateRandomRoom = () => {
    const randomId = "dnd-" + Math.floor(1000 + Math.random() * 9000);
    setRoomInput(randomId);
  };

  // Export all data to a .json file
  const handleExportData = () => {
    try {
      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(appState, null, 2));
      const downloadAnchor = document.createElement("a");
      downloadAnchor.setAttribute("href", dataStr);
      downloadAnchor.setAttribute("download", `dnd_dm_companion_backup_${Date.now()}.json`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
    } catch (err) {
      setErrorMsg("Error al exportar los datos.");
    }
  };

  // Import data from a .json file
  const handleImportData = (e: React.ChangeEvent<HTMLInputElement>) => {
    setErrorMsg("");
    setSuccessMsg("");
    const fileReader = new FileReader();
    const files = e.target.files;
    if (!files || files.length === 0) return;

    fileReader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (parsed && (parsed.stories || parsed.npcs || parsed.monsters || parsed.maps || parsed.adventures)) {
          onImportState(parsed);
          setSuccessMsg("¡Datos importados con éxito! Se han actualizado las aventuras, monstruos, NPCs, mapas e historias en la campaña activa.");
        } else {
          setErrorMsg("Formato de copia de seguridad no válido.");
        }
      } catch (err) {
        setErrorMsg("Error al procesar el archivo. Asegúrate de que sea un JSON válido.");
      }
    };
    fileReader.readAsText(files[0]);
  };

  return (
    <div className="space-y-8 max-w-4xl mx-auto px-4 py-6">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-[#333] pb-5">
        <div>
          <h2 className="text-2xl font-serif font-bold text-white flex items-center gap-2">
            <SettingsIcon className="text-[#D4AF37] w-7 h-7" />
            Consola de Campañas & Conexión
          </h2>
          <p className="text-sm text-[#AAA] mt-1">
            Crea campañas offline para jugar en un solo dispositivo o únete a salas online para sincronizar con tus jugadores.
          </p>
        </div>
      </div>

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

      {/* SECTION 1: CAMPAIGN SELECTOR & MANAGER (OFFLINE & ONLINE SLOTS) */}
      <div className="bg-[#1A1A1A] p-6 rounded border border-[#333] shadow-sm space-y-6">
        <div>
          <h3 className="font-bold text-[#D4AF37] text-md flex items-center gap-2 border-b border-[#333] pb-2 font-serif">
            <Users className="w-5 h-5 text-[#D4AF37]" />
            Gestor de Campañas (Juego Offline en un Dispositivo)
          </h3>
          <p className="text-xs text-[#AAA] mt-1.5 leading-relaxed">
            Aquí puedes gestionar múltiples campañas independientes. Si jugáis todos en un solo móvil, PC o tablet, crea ranuras distintas para cada grupo. Al cambiar de campaña, se cargarán sus propios héroes, historias, mapas y monstruos.
          </p>
        </div>

        {/* Current Slot Showcase */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-2 space-y-3">
            <label className="block text-xs font-bold text-[#888] uppercase tracking-wider">
              Tus Campañas Disponibles
            </label>
            <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
              {campaignSlots.map((slot) => {
                const isActive = activeSlotId === slot.id;
                const isRenaming = renamingId === slot.id;
                return (
                  <div 
                    key={slot.id}
                    className={`flex items-center justify-between p-2.5 rounded border transition ${
                      isActive 
                        ? "bg-[#252219] border-[#D4AF37] text-white" 
                        : "bg-[#0F0F0F] border-[#222] text-[#AAA] hover:border-[#333]"
                    }`}
                  >
                    {isRenaming ? (
                      <div className="flex items-center gap-2 flex-1 mr-2">
                        <input
                          type="text"
                          value={renameText}
                          onChange={(e) => setRenameText(e.target.value)}
                          className="flex-1 bg-[#1A1A1A] text-xs text-white border border-[#444] rounded px-2 py-1 outline-none focus:border-[#D4AF37]"
                          autoFocus
                          onKeyDown={(e) => {
                            if (e.key === "Enter") handleSaveRename(slot.id);
                            if (e.key === "Escape") setRenamingId(null);
                          }}
                        />
                        <button
                          onClick={() => handleSaveRename(slot.id)}
                          className="p-1 bg-[#D4AF37] text-black rounded hover:bg-[#b08e28]"
                          title="Guardar Nombre"
                        >
                          <Save className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <div 
                        onClick={() => onSwitchSlot(slot.id)}
                        className="flex-1 cursor-pointer text-xs font-medium flex items-center gap-2"
                      >
                        <span className="text-sm">{slot.type === "online" ? "🌐" : "📴"}</span>
                        <div className="flex flex-col">
                          <span className="font-semibold text-white">{slot.name}</span>
                          <span className="text-[10px] text-[#666]">
                            {slot.type === "online" ? "Sincronizada con sala" : "Offline en este dispositivo"}
                          </span>
                        </div>
                        {isActive && (
                          <span className="text-[10px] font-bold text-[#D4AF37] bg-[#3d3314] px-1.5 py-0.5 rounded border border-[#6b581e]">
                            ACTIVA
                          </span>
                        )}
                      </div>
                    )}

                    <div className="flex items-center gap-1">
                      {!isRenaming && (
                        <button
                          onClick={() => handleStartRename(slot)}
                          className="p-1.5 hover:bg-[#2A2A2A] rounded text-[#888] hover:text-[#D4AF37] transition"
                          title="Renombrar campaña"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                      )}
                      
                      {campaignSlots.length > 1 && (
                        <button
                          onClick={() => {
                            if (confirm(`¿Estás seguro de que deseas borrar la campaña "${slot.name}"? Se perderán todos sus datos locales.`)) {
                              onDeleteSlot(slot.id);
                            }
                          }}
                          className="p-1.5 hover:bg-[#2A2A2A] rounded text-[#888] hover:text-red-400 transition"
                          title="Borrar campaña"
                        >
                          <Trash className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Create Offline Form */}
          <div className="bg-[#0F0F0F] p-4 rounded border border-[#222] flex flex-col justify-between">
            <form onSubmit={handleCreateCampaign} className="space-y-3">
              <div>
                <label className="block text-[10px] font-bold text-[#888] uppercase tracking-wider mb-1">
                  Nueva Campaña Offline
                </label>
                <input
                  type="text"
                  placeholder="Ej: Mina de Phandelver..."
                  value={newOfflineName}
                  onChange={(e) => setNewOfflineName(e.target.value)}
                  className="w-full bg-[#1A1A1A] border border-[#333] rounded p-2 text-xs text-[#E0E0E0] outline-none focus:border-[#D4AF37]"
                />
              </div>
              <button
                type="submit"
                className="w-full bg-[#D4AF37] hover:bg-[#b08e28] text-black font-bold py-2 px-3 rounded text-xs transition flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Crear Campaña</span>
              </button>
            </form>
            <div className="text-[10px] text-[#666] leading-tight mt-3">
              * Las campañas offline no requieren Internet. Son ideales para que juegue todo el grupo presencial pasando el dispositivo.
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 2: ONLINE MULTIDEVICE SYNC ROOMS */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        
        {/* Realtime Synchronizer Panel */}
        <div className="bg-[#1A1A1A] p-6 rounded border border-[#333] shadow-sm space-y-6">
          <div>
            <h3 className="font-bold text-[#D4AF37] text-md flex items-center gap-1.5 border-b border-[#333] pb-2 font-serif">
              <Globe className="w-5 h-5 text-[#D4AF37]" />
              Conectar / Sincronizar Online
            </h3>
            <p className="text-xs text-[#AAA] mt-1.5 leading-relaxed">
              Varios dispositivos pueden sincronizarse mediante un código. Elige si quieres unirte a una partida existente o crear una sala hospedando tus datos.
            </p>
          </div>

          <form onSubmit={handleOnlineConnect} className="space-y-4">
            {/* Mode selection toggle */}
            <div className="grid grid-cols-2 gap-2 bg-[#0F0F0F] p-1 rounded border border-[#222]">
              <button
                type="button"
                onClick={() => setOnlineMode("join")}
                className={`py-1.5 rounded text-xs font-bold transition cursor-pointer ${
                  onlineMode === "join" 
                    ? "bg-[#D4AF37] text-black" 
                    : "text-[#888] hover:text-white"
                }`}
              >
                Unirse a Partida
              </button>
              <button
                type="button"
                onClick={() => setOnlineMode("host")}
                className={`py-1.5 rounded text-xs font-bold transition cursor-pointer ${
                  onlineMode === "host" 
                    ? "bg-[#D4AF37] text-black" 
                    : "text-[#888] hover:text-white"
                }`}
              >
                Crear y Hospedar
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#888] uppercase mb-1">
                Código de la Sala de Juego
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Ej: dnd-7890 o escribe uno propio..."
                  value={roomInput}
                  onChange={(e) => setRoomInput(e.target.value)}
                  className="flex-1 bg-[#0F0F0F] border border-[#333] rounded p-2.5 text-sm text-[#E0E0E0] font-mono outline-none focus:border-[#D4AF37]"
                />
                <button
                  type="button"
                  onClick={handleGenerateRandomRoom}
                  className="bg-[#222] border border-[#333] hover:bg-[#333] text-white text-xs px-3 rounded transition font-semibold cursor-pointer"
                >
                  Azar
                </button>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                type="submit"
                disabled={isProcessingOnline}
                className="flex-1 bg-[#D4AF37] hover:bg-[#b08e28] text-black font-bold py-2 px-4 rounded text-xs transition active:scale-95 disabled:opacity-55 cursor-pointer flex items-center justify-center gap-1.5"
              >
                {isProcessingOnline ? (
                  <span className="animate-spin w-4.5 h-4.5 border-2 border-t-transparent border-black rounded-full" />
                ) : (
                  <>
                    <Radio className="w-3.5 h-3.5" />
                    <span>
                      {onlineMode === "join" ? "Unirse ahora con código" : "Hospedar y abrir sala"}
                    </span>
                  </>
                )}
              </button>
              
              {syncRoomId && (
                <button
                  type="button"
                  onClick={onManualSync}
                  className="bg-[#222] border border-[#333] hover:bg-[#333] text-white font-medium py-2 px-4 rounded text-xs flex items-center justify-center space-x-1.5 transition active:scale-95 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Sincronizar</span>
                </button>
              )}
            </div>

            {/* Connection Info status block */}
            <div className="bg-[#0F0F0F] p-4 rounded border border-[#222] text-xs space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[#AAA] font-semibold">Estado de Conexión:</span>
                {isOnline ? (
                  <span className="text-emerald-400 font-bold flex items-center gap-1">
                    <Wifi className="w-3.5 h-3.5 text-emerald-400" />
                    En Línea (Sincronizado)
                  </span>
                ) : (
                  <span className="text-amber-400 font-bold flex items-center gap-1">
                    <WifiOff className="w-3.5 h-3.5 text-amber-400" />
                    Offline (Guardando Local)
                  </span>
                )}
              </div>
              {syncRoomId && (
                <p className="text-[10px] text-emerald-400/80 leading-relaxed font-mono">
                  Sincronizado con la sala online activa: <strong className="text-white select-all">{syncRoomId.toUpperCase()}</strong>. Las modificaciones se comparten con otros dispositivos conectados.
                </p>
              )}
            </div>
          </form>
        </div>

        {/* Local Backup, Import/Export & Clean Slate Panel */}
        <div className="bg-[#1A1A1A] p-6 rounded border border-[#333] shadow-sm space-y-6">
          <div>
            <h3 className="font-bold text-[#D4AF37] text-md flex items-center gap-1.5 border-b border-[#333] pb-2 font-serif">
              <Monitor className="w-5 h-5 text-[#D4AF37]" />
              Archivos Físicos & Copias de Seguridad
            </h3>
            <p className="text-xs text-[#AAA] mt-1.5 leading-relaxed">
              Guarda un archivo de copia de seguridad .json en tu disco para transferir todos tus progresos a mano o limpiar la memoria del dispositivo.
            </p>
          </div>

          <div className="space-y-4">
            {/* Export */}
            <button
              onClick={handleExportData}
              className="w-full bg-[#222] border border-[#333] hover:bg-[#333] text-white font-bold py-2.5 px-4 rounded text-xs flex items-center justify-center space-x-2 transition cursor-pointer"
            >
              <Download className="w-4 h-4 text-[#D4AF37]" />
              <span>Exportar Campaña (.json)</span>
            </button>

            {/* Import file input wrapper */}
            <div className="relative">
              <input
                type="file"
                accept=".json"
                onChange={handleImportData}
                className="hidden"
                id="import-file-input"
              />
              <label
                htmlFor="import-file-input"
                className="w-full bg-[#222] border border-[#333] hover:bg-[#333] text-white font-bold py-2.5 px-4 rounded text-xs flex items-center justify-center space-x-2 cursor-pointer transition"
              >
                <Upload className="w-4 h-4 text-emerald-400" />
                <span>Importar sobre Campaña Actual (.json)</span>
              </label>
            </div>

            {/* Clean slate */}
            <div className="pt-4 border-t border-[#333]">
              <button
                onClick={() => {
                  if (confirm("🚨 ATENCIÓN: Esto borrará de forma irrevocable todas las aventuras, monstruos, mapas, personajes e historias de esta ranura de campaña. ¿Deseas continuar?")) {
                    onClearAllData();
                    setSuccessMsg("¡Se han borrado todos los datos de esta campaña con éxito!");
                  }
                }}
                className="w-full bg-red-950/20 hover:bg-red-900/30 border border-red-900/50 text-red-400 font-bold py-2.5 px-4 rounded text-xs flex items-center justify-center space-x-2 transition cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>Borrar Datos de esta Campaña</span>
              </button>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
