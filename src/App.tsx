/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { Story, Adventure, Monster, NPC, DndMap, Character, CompletedAdventure } from "./types";
import { 
  loadSyncRoomId, 
  saveSyncRoomId, 
  pushSyncData, 
  pullSyncData, 
  AppState,
  loadCampaignSlots,
  saveCampaignSlots,
  loadActiveSlotId,
  saveActiveSlotId,
  loadStateForSlot,
  saveStateForSlot,
  CampaignSlot
} from "./lib/store";

import Sidebar from "./components/Sidebar";
import StoryTracker from "./components/StoryTracker";
import AdventureCreator from "./components/AdventureCreator";
import MonsterCreator from "./components/MonsterCreator";
import NPCCreator from "./components/NPCCreator";
import MapCreator from "./components/MapCreator";
import StoryCompleter from "./components/StoryCompleter";
import Settings from "./components/Settings";
import DiceRoller from "./components/DiceRoller";
import CharacterCreator from "./components/CharacterCreator";
import CompletedAdventuresTracker from "./components/CompletedAdventuresTracker";
import AICampaignGenerator from "./components/AICampaignGenerator";

export default function App() {
  const [activeTab, setActiveTab] = useState("story-tracker");
  
  // App core state
  const [stories, setStories] = useState<Story[]>([]);
  const [adventures, setAdventures] = useState<Adventure[]>([]);
  const [monsters, setMonsters] = useState<Monster[]>([]);
  const [npcs, setNpcs] = useState<NPC[]>([]);
  const [maps, setMaps] = useState<DndMap[]>([]);
  const [characters, setCharacters] = useState<Character[]>([]);
  const [completedAdventures, setCompletedAdventures] = useState<CompletedAdventure[]>([]);

  // Slots and multi-campaign system
  const [campaignSlots, setCampaignSlots] = useState<CampaignSlot[]>([]);
  const [activeSlotId, setActiveSlotId] = useState("offline_1");

  // Sync and connection status
  const [syncRoomId, setSyncRoomId] = useState("");
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  // Load initial local storage data
  useEffect(() => {
    const slots = loadCampaignSlots();
    const activeSlot = loadActiveSlotId();
    setCampaignSlots(slots);
    setActiveSlotId(activeSlot);

    const localData = loadStateForSlot(activeSlot);
    setStories(localData.stories);
    setAdventures(localData.adventures);
    setMonsters(localData.monsters);
    setNpcs(localData.npcs);
    setMaps(localData.maps);
    setCharacters(localData.characters || []);
    setCompletedAdventures(localData.completedAdventures || []);

    const activeRoom = loadSyncRoomId();
    // Check if the current slot is online and match the room ID
    const currentSlotObj = slots.find(s => s.id === activeSlot);
    if (currentSlotObj && currentSlotObj.type === "online" && currentSlotObj.roomId) {
      setSyncRoomId(currentSlotObj.roomId);
    } else {
      setSyncRoomId("");
    }

    // Register online/offline status listeners
    const handleOnline = () => {
      setIsOnline(true);
      // Auto-save local state to remote room when connection re-established
      if (currentSlotObj && currentSlotObj.type === "online" && currentSlotObj.roomId) {
        pushSyncData(currentSlotObj.roomId, localData);
      }
    };
    
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  // Sync Room pull polling (runs every 10 seconds if sync room id is set and online)
  useEffect(() => {
    if (!syncRoomId || !isOnline) return;

    const interval = setInterval(async () => {
      const remoteData = await pullSyncData(syncRoomId);
      if (remoteData) {
        // Simple merge strategy - prefer remote/latest
        setStories(remoteData.stories || []);
        setAdventures(remoteData.adventures || []);
        setMonsters(remoteData.monsters || []);
        setNpcs(remoteData.npcs || []);
        setMaps(remoteData.maps || []);
        setCharacters(remoteData.characters || []);
        setCompletedAdventures(remoteData.completedAdventures || []);
        
        // Also persist locally
        saveStateForSlot(activeSlotId, remoteData);
      }
    }, 10000);

    return () => clearInterval(interval);
  }, [syncRoomId, isOnline, activeSlotId]);

  // Helper to trigger save state both to Local Storage and Push to Sync Server
  const persistState = (updated: AppState) => {
    saveStateForSlot(activeSlotId, updated);
    if (syncRoomId && isOnline) {
      pushSyncData(syncRoomId, updated);
    }
  };

  // Manual Trigger to sync immediately
  const handleManualSync = async () => {
    if (!syncRoomId || !isOnline) return;
    
    // First push local data
    const localState: AppState = { stories, adventures, monsters, npcs, maps, characters, completedAdventures };
    await pushSyncData(syncRoomId, localState);
    
    // Then pull remote
    const remote = await pullSyncData(syncRoomId);
    if (remote) {
      setStories(remote.stories || []);
      setAdventures(remote.adventures || []);
      setMonsters(remote.monsters || []);
      setNpcs(remote.npcs || []);
      setMaps(remote.maps || []);
      setCharacters(remote.characters || []);
      setCompletedAdventures(remote.completedAdventures || []);
      saveStateForSlot(activeSlotId, remote);
    }
  };

  // Switch between slots
  const handleSwitchSlot = async (slotId: string) => {
    // 1. Save current active slot state first
    const currentData: AppState = { stories, adventures, monsters, npcs, maps, characters, completedAdventures };
    saveStateForSlot(activeSlotId, currentData);

    // 2. Switch active slot ID in state and local storage
    setActiveSlotId(slotId);
    saveActiveSlotId(slotId);

    // 3. Load data for the new slot
    const newData = loadStateForSlot(slotId);
    setStories(newData.stories || []);
    setAdventures(newData.adventures || []);
    setMonsters(newData.monsters || []);
    setNpcs(newData.npcs || []);
    setMaps(newData.maps || []);
    setCharacters(newData.characters || []);
    setCompletedAdventures(newData.completedAdventures || []);

    // 4. Update sync properties based on the new slot type
    const foundSlot = campaignSlots.find(s => s.id === slotId);
    if (foundSlot && foundSlot.type === "online" && foundSlot.roomId) {
      const rid = foundSlot.roomId;
      setSyncRoomId(rid);
      saveSyncRoomId(rid);
      // Auto-fetch latest from server if online
      if (isOnline) {
        const remote = await pullSyncData(rid);
        if (remote) {
          setStories(remote.stories || []);
          setAdventures(remote.adventures || []);
          setMonsters(remote.monsters || []);
          setNpcs(remote.npcs || []);
          setMaps(remote.maps || []);
          setCharacters(remote.characters || []);
          setCompletedAdventures(remote.completedAdventures || []);
          saveStateForSlot(slotId, remote);
        }
      }
    } else {
      setSyncRoomId("");
      saveSyncRoomId("");
    }
  };

  // Create a brand new offline slot
  const handleCreateOfflineSlot = (name: string) => {
    const newId = `offline_${Date.now()}`;
    const newSlot: CampaignSlot = {
      id: newId,
      name: name.trim() || `Campaña Offline ${campaignSlots.filter(s => s.type === "offline").length + 1}`,
      type: "offline",
      lastUpdated: Date.now()
    };
    const updated = [...campaignSlots, newSlot];
    setCampaignSlots(updated);
    saveCampaignSlots(updated);
    
    // Auto-switch
    handleSwitchSlot(newId);
  };

  // Join or host an online slot with a room code
  const handleJoinOrHostOnlineSlot = async (roomId: string, mode: "join" | "host") => {
    const cleanRoomId = roomId.trim().toLowerCase();
    if (!cleanRoomId) return { success: false, error: "El código de sala no puede estar vacío" };

    const slotId = `online_${cleanRoomId}`;

    let initialData: AppState = { 
      stories: [], 
      adventures: [], 
      monsters: [], 
      npcs: [], 
      maps: [], 
      characters: [], 
      completedAdventures: [] 
    };

    if (mode === "join") {
      // Pull existing data from the server
      const remote = await pullSyncData(cleanRoomId);
      if (remote) {
        initialData = remote;
      } else {
        return { 
          success: false, 
          error: "No se encontraron datos en el servidor para esta sala. Puedes pulsar 'Crear y Hospedar' para subir tu campaña actual y habilitar la sala." 
        };
      }
    } else {
      // Host / create room with current local state
      initialData = { stories, adventures, monsters, npcs, maps, characters, completedAdventures };
      await pushSyncData(cleanRoomId, initialData);
    }

    // Save state for the new online slot
    saveStateForSlot(slotId, initialData);

    // Add to slot registry if not exists
    const exists = campaignSlots.find(s => s.id === slotId);
    let updatedSlots = [...campaignSlots];
    if (!exists) {
      const newSlot: CampaignSlot = {
        id: slotId,
        name: `Sala Online: ${cleanRoomId.toUpperCase()}`,
        type: "online",
        roomId: cleanRoomId,
        lastUpdated: Date.now()
      };
      updatedSlots = [...campaignSlots, newSlot];
      setCampaignSlots(updatedSlots);
      saveCampaignSlots(updatedSlots);
    }

    // Switch active slot and sync IDs
    setActiveSlotId(slotId);
    saveActiveSlotId(slotId);
    setSyncRoomId(cleanRoomId);
    saveSyncRoomId(cleanRoomId);

    // Apply state
    setStories(initialData.stories || []);
    setAdventures(initialData.adventures || []);
    setMonsters(initialData.monsters || []);
    setNpcs(initialData.npcs || []);
    setMaps(initialData.maps || []);
    setCharacters(initialData.characters || []);
    setCompletedAdventures(initialData.completedAdventures || []);

    return { success: true };
  };

  // Delete a slot
  const handleDeleteSlot = (slotId: string) => {
    if (campaignSlots.length <= 1) {
      alert("No puedes borrar todas tus ranuras de campaña. Debes tener al menos una.");
      return;
    }

    const updated = campaignSlots.filter(s => s.id !== slotId);
    setCampaignSlots(updated);
    saveCampaignSlots(updated);

    // Remove slot local storage key
    localStorage.removeItem(`dnd_companion_slot_data_${slotId}`);

    // If we deleted the active one, switch to the first remaining
    if (activeSlotId === slotId) {
      handleSwitchSlot(updated[0].id);
    }
  };

  // Rename a slot
  const handleRenameSlot = (slotId: string, newName: string) => {
    if (!newName.trim()) return;
    const updated = campaignSlots.map(s => 
      s.id === slotId ? { ...s, name: newName.trim() } : s
    );
    setCampaignSlots(updated);
    saveCampaignSlots(updated);
  };

  const handleUpdateRoomId = (newRoom: string) => {
    setSyncRoomId(newRoom);
    saveSyncRoomId(newRoom);
    if (newRoom && isOnline) {
      const current: AppState = { stories, adventures, monsters, npcs, maps, characters, completedAdventures };
      pushSyncData(newRoom, current);
    }
  };

  // Event Handlers for Core assets
  const handleSaveStory = (story: Story) => {
    const index = stories.findIndex(s => s.id === story.id);
    let updated: Story[];
    if (index >= 0) {
      updated = [...stories];
      updated[index] = story;
    } else {
      updated = [...stories, story];
    }
    setStories(updated);
    persistState({ stories: updated, adventures, monsters, npcs, maps, characters, completedAdventures });
  };

  const handleDeleteStory = (id: string) => {
    const updated = stories.filter(s => s.id !== id);
    setStories(updated);
    persistState({ stories: updated, adventures, monsters, npcs, maps, characters, completedAdventures });
  };

  const handleSaveAdventure = (adv: Adventure) => {
    const index = adventures.findIndex(a => a.id === adv.id);
    let updated: Adventure[];
    if (index >= 0) {
      updated = [...adventures];
      updated[index] = adv;
    } else {
      updated = [...adventures, adv];
    }
    setAdventures(updated);
    persistState({ stories, adventures: updated, monsters, npcs, maps, characters, completedAdventures });
  };

  const handleDeleteAdventure = (id: string) => {
    const updated = adventures.filter(a => a.id !== id);
    setAdventures(updated);
    persistState({ stories, adventures: updated, monsters, npcs, maps, characters, completedAdventures });
  };

  const handleSaveMonster = (monster: Monster) => {
    const index = monsters.findIndex(m => m.id === monster.id);
    let updated: Monster[];
    if (index >= 0) {
      updated = [...monsters];
      updated[index] = monster;
    } else {
      updated = [...monsters, monster];
    }
    setMonsters(updated);
    persistState({ stories, adventures, monsters: updated, npcs, maps, characters, completedAdventures });
  };

  const handleDeleteMonster = (id: string) => {
    const updated = monsters.filter(m => m.id !== id);
    setMonsters(updated);
    persistState({ stories, adventures, monsters: updated, npcs, maps, characters, completedAdventures });
  };

  const handleSaveNPC = (npc: NPC) => {
    const index = npcs.findIndex(n => n.id === npc.id);
    let updated: NPC[];
    if (index >= 0) {
      updated = [...npcs];
      updated[index] = npc;
    } else {
      updated = [...npcs, npc];
    }
    setNpcs(updated);
    persistState({ stories, adventures, monsters, npcs: updated, maps, characters, completedAdventures });
  };

  const handleDeleteNPC = (id: string) => {
    const updated = npcs.filter(n => n.id !== id);
    setNpcs(updated);
    persistState({ stories, adventures, monsters, npcs: updated, maps, characters, completedAdventures });
  };

  const handleSaveMap = (dndMap: DndMap) => {
    const index = maps.findIndex(m => m.id === dndMap.id);
    let updated: DndMap[];
    if (index >= 0) {
      updated = [...maps];
      updated[index] = dndMap;
    } else {
      updated = [...maps, dndMap];
    }
    setMaps(updated);
    persistState({ stories, adventures, monsters, npcs, maps: updated, characters, completedAdventures });
  };

  const handleDeleteMap = (id: string) => {
    const updated = maps.filter(m => m.id !== id);
    setMaps(updated);
    persistState({ stories, adventures, monsters, npcs, maps: updated, characters, completedAdventures });
  };

  const handleSaveCharacter = (char: Character) => {
    const index = characters.findIndex(c => c.id === char.id);
    let updated: Character[];
    if (index >= 0) {
      updated = [...characters];
      updated[index] = char;
    } else {
      updated = [...characters, char];
    }
    setCharacters(updated);
    persistState({ stories, adventures, monsters, npcs, maps, characters: updated, completedAdventures });
  };

  const handleDeleteCharacter = (id: string) => {
    const updated = characters.filter(c => c.id !== id);
    setCharacters(updated);
    persistState({ stories, adventures, monsters, npcs, maps, characters: updated, completedAdventures });
  };

  const handleSaveCompletedAdventure = (cAdv: CompletedAdventure) => {
    const index = completedAdventures.findIndex(c => c.id === cAdv.id);
    let updated: CompletedAdventure[];
    if (index >= 0) {
      updated = [...completedAdventures];
      updated[index] = cAdv;
    } else {
      updated = [...completedAdventures, cAdv];
    }
    setCompletedAdventures(updated);
    persistState({ stories, adventures, monsters, npcs, maps, characters, completedAdventures: updated });
  };

  const handleDeleteCompletedAdventure = (id: string) => {
    const updated = completedAdventures.filter(c => c.id !== id);
    setCompletedAdventures(updated);
    persistState({ stories, adventures, monsters, npcs, maps, characters, completedAdventures: updated });
  };

  const handleClearAllData = () => {
    setStories([]);
    setAdventures([]);
    setMonsters([]);
    setNpcs([]);
    setMaps([]);
    setCharacters([]);
    setCompletedAdventures([]);
    setSyncRoomId("");
    saveSyncRoomId("");
    saveStateForSlot(activeSlotId, { stories: [], adventures: [], monsters: [], npcs: [], maps: [], characters: [], completedAdventures: [] });
  };

  const handleImportState = (newState: AppState) => {
    setStories(newState.stories || []);
    setAdventures(newState.adventures || []);
    setMonsters(newState.monsters || []);
    setNpcs(newState.npcs || []);
    setMaps(newState.maps || []);
    setCharacters(newState.characters || []);
    setCompletedAdventures(newState.completedAdventures || []);
    persistState({
      stories: newState.stories || [],
      adventures: newState.adventures || [],
      monsters: newState.monsters || [],
      npcs: newState.npcs || [],
      maps: newState.maps || [],
      characters: newState.characters || [],
      completedAdventures: newState.completedAdventures || []
    });
  };

  // Tab rendering helper
  const renderTabContent = () => {
    switch (activeTab) {
      case "story-tracker":
        return (
          <StoryTracker
            stories={stories}
            adventures={adventures}
            monsters={monsters}
            npcs={npcs}
            maps={maps}
            onSaveStory={handleSaveStory}
            onDeleteStory={handleDeleteStory}
          />
        );
      case "adventure-creator":
        return (
          <AdventureCreator
            stories={stories}
            adventures={adventures}
            onSaveAdventure={handleSaveAdventure}
            onDeleteAdventure={handleDeleteAdventure}
          />
        );
      case "monster-creator":
        return (
          <MonsterCreator
            stories={stories}
            monsters={monsters}
            onSaveMonster={handleSaveMonster}
            onDeleteMonster={handleDeleteMonster}
          />
        );
      case "npc-creator":
        return (
          <NPCCreator
            stories={stories}
            npcs={npcs}
            onSaveNPC={handleSaveNPC}
            onDeleteNPC={handleDeleteNPC}
          />
        );
      case "map-creator":
        return (
          <MapCreator
            stories={stories}
            maps={maps}
            onSaveMap={handleSaveMap}
            onDeleteMap={handleDeleteMap}
          />
        );
      case "story-completer":
        return <StoryCompleter stories={stories} />;
      case "characters":
        return (
          <CharacterCreator
            characters={characters}
            onSaveCharacter={handleSaveCharacter}
            onDeleteCharacter={handleDeleteCharacter}
          />
        );
      case "completed-adventures":
        return (
          <CompletedAdventuresTracker
            completedAdventures={completedAdventures}
            adventures={adventures}
            characters={characters}
            onSaveCompletedAdventure={handleSaveCompletedAdventure}
            onDeleteCompletedAdventure={handleDeleteCompletedAdventure}
          />
        );
      case "ai-campaign-generator":
        return (
          <AICampaignGenerator
            onSaveStory={handleSaveStory}
            onSaveAdventure={handleSaveAdventure}
            onSaveNPC={handleSaveNPC}
          />
        );
      case "settings":
        return (
          <Settings
            syncRoomId={syncRoomId}
            onChangeSyncRoomId={handleUpdateRoomId}
            isOnline={isOnline}
            appState={{ stories, adventures, monsters, npcs, maps, characters, completedAdventures }}
            onImportState={handleImportState}
            onClearAllData={handleClearAllData}
            onManualSync={handleManualSync}
            campaignSlots={campaignSlots}
            activeSlotId={activeSlotId}
            onSwitchSlot={handleSwitchSlot}
            onCreateOfflineSlot={handleCreateOfflineSlot}
            onJoinOrHostOnlineSlot={handleJoinOrHostOnlineSlot}
            onDeleteSlot={handleDeleteSlot}
            onRenameSlot={handleRenameSlot}
          />
        );
      default:
        return (
          <div className="p-8 text-center text-slate-500 font-medium">
            Sección en construcción.
          </div>
        );
    }
  };

  return (
    <div className="min-h-screen bg-[#0F0F0F] text-[#E0E0E0] flex flex-col md:flex-row font-sans">
      <Sidebar 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        syncRoomId={syncRoomId}
        isOnline={isOnline}
        onManualSync={handleManualSync}
        campaignSlots={campaignSlots}
        activeSlotId={activeSlotId}
        onSwitchSlot={handleSwitchSlot}
      />
      
      {/* Main Content Pane */}
      <main className="flex-1 overflow-y-auto max-h-screen bg-[#111]">
        {renderTabContent()}
      </main>

      {/* Floating Dice Roller */}
      <DiceRoller />
    </div>
  );
}
