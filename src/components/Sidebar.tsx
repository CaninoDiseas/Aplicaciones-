/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { 
  BookOpen, 
  Compass, 
  Skull, 
  Users, 
  Map as MapIcon, 
  History, 
  Settings as SettingsIcon,
  Menu,
  X,
  RefreshCw,
  Wifi,
  WifiOff,
  UserCheck,
  Trophy,
  Sparkles
} from "lucide-react";

import { CampaignSlot } from "../lib/store";

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  syncRoomId: string;
  isOnline: boolean;
  onManualSync: () => void;
  campaignSlots?: CampaignSlot[];
  activeSlotId?: string;
  onSwitchSlot?: (slotId: string) => void;
}

export default function Sidebar({ 
  activeTab, 
  setActiveTab, 
  syncRoomId, 
  isOnline, 
  onManualSync,
  campaignSlots,
  activeSlotId,
  onSwitchSlot
}: SidebarProps) {
  const [isOpen, setIsOpen] = React.useState(false);

  const menuItems = [
    { id: "story-tracker", label: "Seguidor de Historias", icon: BookOpen },
    { id: "adventure-creator", label: "Creador de Aventuras", icon: Compass },
    { id: "ai-campaign-generator", label: "Generador de Campañas IA", icon: Sparkles },
    { id: "characters", label: "Personajes (Héroes)", icon: UserCheck },
    { id: "monster-creator", label: "Creador de Monstruos", icon: Skull },
    { id: "npc-creator", label: "Generador de NPCs", icon: Users },
    { id: "map-creator", label: "Generador de Mapas", icon: MapIcon },
    { id: "story-completer", label: "Completador de Historias", icon: History },
    { id: "completed-adventures", label: "Aventuras Completadas", icon: Trophy },
    { id: "settings", label: "Ajustes Individuales", icon: SettingsIcon },
  ];

  const handleSelect = (id: string) => {
    setActiveTab(id);
    setIsOpen(false);
  };

  return (
    <>
      {/* Mobile Top Header */}
      <header id="mobile-header" className="md:hidden flex items-center justify-between bg-[#1A1A1A] text-[#E0E0E0] p-4 border-b border-[#333] sticky top-0 z-50">
        <div className="flex items-center space-x-2">
          <BookOpen className="w-6 h-6 text-[#D4AF37]" />
          <span className="font-serif font-bold tracking-tight text-lg text-[#D4AF37]">D&D NEXUS</span>
        </div>
        
        <div className="flex items-center space-x-3">
          {/* Sync indicator */}
          {syncRoomId && (
            <button 
              onClick={onManualSync} 
              title="Sincronizar ahora"
              className="p-1.5 rounded-full bg-[#2A2A2A] text-[#D4AF37] hover:bg-[#333] transition"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          )}
          
          {isOnline ? (
            <Wifi className="w-5 h-5 text-emerald-400" title="Modo Online" />
          ) : (
            <WifiOff className="w-5 h-5 text-amber-500" title="Modo Offline" />
          )}

          <button 
            id="mobile-menu-toggle"
            onClick={() => setIsOpen(!isOpen)}
            className="p-1 rounded bg-[#2A2A2A] text-[#E0E0E0]"
          >
            {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </header>

      {/* Backdrop for Mobile Sidebar */}
      {isOpen && (
        <div 
          onClick={() => setIsOpen(false)}
          className="fixed inset-0 bg-black/80 z-40 md:hidden"
        />
      )}

      {/* Sidebar container */}
      <aside 
        id="sidebar"
        className={`fixed top-0 bottom-0 left-0 z-40 w-72 bg-[#1A1A1A] text-[#E0E0E0] border-r border-[#333] flex flex-col justify-between transition-transform duration-300 transform md:translate-x-0 ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        } md:sticky md:h-screen`}
      >
        <div>
          {/* Brand Logo Desktop */}
          <div className="hidden md:flex flex-col p-6 border-b border-[#333] bg-[#1A1A1A]">
            <h1 className="text-[#D4AF37] font-serif text-2xl font-bold tracking-tight">D&D NEXUS</h1>
            <p className="text-[10px] uppercase tracking-widest text-[#888] mt-1">Dungeon Master Console</p>
          </div>

          {/* Active Campaign Selector (Desktop & Mobile drawer) */}
          {campaignSlots && activeSlotId && onSwitchSlot && (
            <div className="px-6 py-4 border-b border-[#333] bg-[#141414]">
              <label className="block text-[10px] font-bold uppercase tracking-widest text-[#888] mb-1.5">
                Campaña Activa
              </label>
              <select
                value={activeSlotId}
                onChange={(e) => onSwitchSlot(e.target.value)}
                className="w-full bg-[#1F1F1F] text-xs font-semibold text-[#E0E0E0] border border-[#333] rounded px-2.5 py-2 outline-none focus:border-[#D4AF37] cursor-pointer"
              >
                {campaignSlots.map((slot) => (
                  <option key={slot.id} value={slot.id}>
                    {slot.name} {slot.type === "online" ? "🌐" : "📴"}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Navigation Links */}
          <nav className="p-4 space-y-1 bg-[#1A1A1A]">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  id={`nav-link-${item.id}`}
                  onClick={() => handleSelect(item.id)}
                  className={`w-full flex items-center space-x-3 px-4 py-3 rounded text-sm font-medium transition duration-150 ${
                    isActive
                      ? "bg-[#2A2A2A] text-white border-l-2 border-[#D4AF37]"
                      : "text-[#AAA] hover:bg-[#252525] hover:text-white"
                  }`}
                >
                  <Icon className={`w-5 h-5 ${isActive ? "text-[#D4AF37]" : "text-[#888]"}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Sync and Connection Status Bottom Panel */}
        <div className="p-4 border-t border-[#333] bg-[#0F0F0F] text-xs text-[#888]">
          <div className="flex items-center justify-between mb-2">
            <span className="flex items-center space-x-1">
              {isOnline ? (
                <>
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 block" />
                  <span className="text-emerald-400 font-mono text-[11px]">ONLINE</span>
                </>
              ) : (
                <>
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500 block" />
                  <span className="text-amber-500 font-mono text-[11px]">OFFLINE</span>
                </>
              )}
            </span>
            {syncRoomId && (
              <button 
                onClick={onManualSync} 
                className="flex items-center space-x-1 text-[#D4AF37] hover:text-[#f3d062] active:scale-95 transition font-mono text-[11px]"
                title="Sincronizar ahora"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>SYNC</span>
              </button>
            )}
          </div>
          {syncRoomId ? (
            <div className="mt-1 bg-[#222] border border-[#333] px-2 py-1.5 rounded text-center">
              Sala: <strong className="font-mono text-[#D4AF37] select-all">{syncRoomId}</strong>
            </div>
          ) : (
            <div className="mt-1 text-[#555] italic text-center">
              Sin sala de sincronización activa
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
