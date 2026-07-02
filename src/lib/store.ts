/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Story, Adventure, Monster, NPC, DndMap, Character, CompletedAdventure } from "../types";

const LOCAL_STORAGE_KEY = "dnd_generator_companion_data";
const SYNC_ROOM_KEY = "dnd_generator_sync_room_id";
const SLOTS_LIST_KEY = "dnd_campaign_slots_list";
const ACTIVE_SLOT_KEY = "dnd_active_campaign_slot_id";

export interface AppState {
  stories: Story[];
  adventures: Adventure[];
  monsters: Monster[];
  npcs: NPC[];
  maps: DndMap[];
  characters?: Character[];
  completedAdventures?: CompletedAdventure[];
}

export interface CampaignSlot {
  id: string;
  name: string;
  type: "offline" | "online";
  roomId?: string;
  lastUpdated: number;
}

// Load list of all campaign slots (offline & online)
export const loadCampaignSlots = (): CampaignSlot[] => {
  try {
    const serialized = localStorage.getItem(SLOTS_LIST_KEY);
    if (serialized) {
      return JSON.parse(serialized);
    }
  } catch (e) {
    console.error("Failed to load campaign slots metadata:", e);
  }
  
  // Default slots if none exist
  const defaultSlots: CampaignSlot[] = [
    { id: "offline_1", name: "Campaña Offline - Dragón", type: "offline", lastUpdated: Date.now() },
    { id: "offline_2", name: "Campaña Offline - Fénix", type: "offline", lastUpdated: Date.now() },
    { id: "offline_3", name: "Campaña Offline - Quimera", type: "offline", lastUpdated: Date.now() },
  ];
  saveCampaignSlots(defaultSlots);
  return defaultSlots;
};

export const saveCampaignSlots = (slots: CampaignSlot[]) => {
  try {
    localStorage.setItem(SLOTS_LIST_KEY, JSON.stringify(slots));
  } catch (e) {
    console.error("Failed to save campaign slots metadata:", e);
  }
};

// Load the ID of the active campaign slot
export const loadActiveSlotId = (): string => {
  return localStorage.getItem(ACTIVE_SLOT_KEY) || "offline_1";
};

export const saveActiveSlotId = (slotId: string) => {
  localStorage.setItem(ACTIVE_SLOT_KEY, slotId);
};

// Helper to get localstorage key for a specific slot
const getSlotStorageKey = (slotId: string): string => {
  return `dnd_companion_slot_data_${slotId}`;
};

// Load state for a specific slot
export const loadStateForSlot = (slotId: string): AppState => {
  try {
    const slotKey = getSlotStorageKey(slotId);
    let serialized = localStorage.getItem(slotKey);

    // Backward compatibility: If loading offline_1 and no slot data exists,
    // check if there is old data in the global LOCAL_STORAGE_KEY and migrate it.
    if (!serialized && slotId === "offline_1") {
      const oldGlobal = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (oldGlobal) {
        serialized = oldGlobal;
        localStorage.setItem(slotKey, oldGlobal); // migrate
      }
    }

    if (serialized) {
      const parsed = JSON.parse(serialized);
      return {
        stories: parsed.stories || [],
        adventures: parsed.adventures || [],
        monsters: parsed.monsters || [],
        npcs: parsed.npcs || [],
        maps: parsed.maps || [],
        characters: parsed.characters || [],
        completedAdventures: parsed.completedAdventures || [],
      };
    }
  } catch (e) {
    console.error(`Failed to load state for slot ${slotId}:`, e);
  }
  
  return {
    stories: [],
    adventures: [],
    monsters: [],
    npcs: [],
    maps: [],
    characters: [],
    completedAdventures: [],
  };
};

// Save state for a specific slot
export const saveStateForSlot = (slotId: string, state: AppState) => {
  try {
    const slotKey = getSlotStorageKey(slotId);
    localStorage.setItem(slotKey, JSON.stringify(state));
    
    // Update lastUpdated timestamp in slot metadata
    const slots = loadCampaignSlots();
    const updatedSlots = slots.map(s => 
      s.id === slotId ? { ...s, lastUpdated: Date.now() } : s
    );
    saveCampaignSlots(updatedSlots);
  } catch (e) {
    console.error(`Failed to save state for slot ${slotId}:`, e);
  }
};

// Deprecated global loader/saver kept for safety/fallback
export const loadInitialState = (): AppState => {
  return loadStateForSlot(loadActiveSlotId());
};

export const saveState = (state: AppState) => {
  saveStateForSlot(loadActiveSlotId(), state);
};

export const loadSyncRoomId = (): string => {
  return localStorage.getItem(SYNC_ROOM_KEY) || "";
};

export const saveSyncRoomId = (roomId: string) => {
  localStorage.setItem(SYNC_ROOM_KEY, roomId);
};

// Push to Server
export async function pushSyncData(roomId: string, state: AppState): Promise<boolean> {
  if (!roomId) return false;
  try {
    const res = await fetch("/api/sync/push", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ roomId, data: state }),
    });
    if (res.ok) {
      const responseJson = await res.json();
      return responseJson.success === true;
    }
  } catch (err) {
    console.warn("Failed to push sync data (offline mode active):", err);
  }
  return false;
}

// Pull from Server
export async function pullSyncData(roomId: string): Promise<AppState | null> {
  if (!roomId) return null;
  try {
    const res = await fetch(`/api/sync/pull?roomId=${encodeURIComponent(roomId)}`);
    if (res.ok) {
      const result = await res.json();
      if (result && result.data) {
        return result.data as AppState;
      }
    }
  } catch (err) {
    console.warn("Failed to pull sync data (offline mode active):", err);
  }
  return null;
}

