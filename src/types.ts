/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface AbilityScores {
  str: number;
  dex: number;
  con: number;
  int: number;
  wis: number;
  cha: number;
}

export interface Monster {
  id: string;
  name: string;
  armorClass: number;
  hitPoints: number;
  creatureType: string;
  form: string; // "Solitario", "Manada (X miembros)", etc.
  speed: string; // e.g. "30 ft, fly 60 ft"
  abilityScores: AbilityScores;
  challengeRating: string; // e.g. "1/2", "5", "20"
  savingThrows: string;
  skills: string;
  immunities: string;
  resistances: string;
  vulnerabilities: string;
  senses: string;
  languages: string;
  specialTraits: string;
  actions: string; // custom descriptions of actions
  multiattack: string;
  storyId?: string; // Optional link to a story
  createdAt: number;
  damage?: string;
  activeAbilities?: string;
  passiveAbilities?: string;
  imageUrl?: string;
}

export interface Adventure {
  id: string;
  title: string;
  centralConflict: string;
  hooksAndMotivations: string;
  tensionEscalation: string;
  objectivesAndValues: string;
  environmentRegion: string;
  narrativeTone: string;
  levelRange: string;
  dungeonComplexity: string;
  roomCount: number;
  enemyCount: number;
  storyId?: string; // Optional link to a story
  createdAt: number;
}

export interface NPC {
  id: string;
  name: string;
  race: string;
  roleOccupation: string;
  initialDisposition: string; // "Friendly", "Hostile", "Neutral", etc.
  storyWeight: string; // "Principal", "Secundario", "Relleno"
  description: string;
  storyId?: string; // Optional link to a story
  createdAt: number;
  hitPoints?: number;
  armorClass?: number;
  damage?: string;
  activeAbilities?: string;
  passiveAbilities?: string;
}

export interface MapCell {
  row: number;
  col: number;
  type: string; // "muro", "piso", "agua", "cofre", "enemigo", "puerta", "vacio"
}

export interface DndMap {
  id: string;
  name: string;
  terrainType: string;
  gridSize: { rows: number; cols: number };
  cells: MapCell[];
  notes?: string;
  storyId?: string; // Optional link to a story
  createdAt: number;
}

export interface StoryEvent {
  id: string;
  timestamp: number;
  title: string;
  choices: string; // What the players did
  aiResponse: string; // The helper suggestion / story outcome
  location?: string; // For the when and where mapping
  dateInGame?: string; // In-game calendar time e.g. "Day 3, Month of the Wolf"
}

export interface Story {
  id: string;
  title: string;
  summary: string;
  progressPercent: number; // For the screen of progress per story
  status: 'Activa' | 'Completada' | 'Pausada';
  events: StoryEvent[];
  achievedGoals?: string[];
  nextMilestones?: string[];
  createdAt: number;
  updatedAt: number;
}

export interface SyncData {
  stories: Story[];
  adventures: Adventure[];
  monsters: Monster[];
  npcs: NPC[];
  maps: DndMap[];
  characters?: Character[];
  completedAdventures?: CompletedAdventure[];
}

export interface Character {
  id: string;
  name: string;
  race: string;
  charClass: string;
  level: number;
  hp: number;
  ac: number;
  abilityScores: AbilityScores;
  background?: string;
  externalLink?: string; // e.g., link to Level 20 / Nivel 20
  notes?: string;
  createdAt: number;
}

export interface CompletedAdventure {
  id: string;
  adventureId: string; // referenced adventure
  adventureTitle: string;
  completedAt: number;
  partyMembers: string[]; // Who completed it
  notes?: string; // DM summary of the campaign resolution
}
