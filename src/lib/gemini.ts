/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Adventure, Monster, NPC, DndMap, MapCell } from "../types";

// Helper to check if offline or connection fails
export async function generateContentAI(
  prompt: string,
  systemInstruction?: string,
  forceJson?: boolean
): Promise<string> {
  try {
    const response = await fetch("/api/gemini/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt, systemInstruction, forceJson }),
    });

    if (!response.ok) {
      throw new Error("No response from server");
    }
    const result = await response.json();
    if (result.error) {
      throw new Error(result.error);
    }
    return result.text;
  } catch (err) {
    console.warn("API Error, falling back to local simulation generator:", err);
    throw err; // Let caller catch and trigger local generator
  }
}

// Helper to generate images using Gemini's image generation model with a fallback
export async function generateImageAI(prompt: string): Promise<string> {
  try {
    const response = await fetch("/api/gemini/generate-image", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt }),
    });

    if (!response.ok) {
      throw new Error("No response from server");
    }
    const result = await response.json();
    if (result.error) {
      throw new Error(result.error);
    }
    return result.imageUrl;
  } catch (err) {
    console.warn("API Error during image generation, falling back to seed photos:", err);
    return `https://picsum.photos/seed/${encodeURIComponent(prompt)}/512/512`;
  }
}

// Local generators for offline mode / fallback
export function generateOfflineAdventure(options: {
  narrativeTone?: string;
  levelRange?: string;
  dungeonComplexity?: string;
  terrainType?: string;
  tutorialType?: string;
}): Adventure {
  const tones = ["Épico", "Misterioso", "Terror Gótico", "Fantasía Oscura", "Humorístico", "Alta Fantasía"];
  const levelRanges = ["1-4", "5-10", "11-16", "17-20"];
  const complexities = ["Baja", "Media", "Alta"];
  
  const tone = options.narrativeTone || tones[Math.floor(Math.random() * tones.length)];
  const level = options.levelRange || levelRanges[Math.floor(Math.random() * levelRanges.length)];
  const complexity = options.dungeonComplexity || complexities[Math.floor(Math.random() * complexities.length)];

  // Handle Tutorial Generation first
  if (options.tutorialType && options.tutorialType !== "Ninguno") {
    let title = "Tutorial de D&D";
    let centralConflict = "";
    let hooksAndMotivations = "";
    let tensionEscalation = "";
    let objectivesAndValues = "";

    if (options.tutorialType.includes("Combate")) {
      title = "Tutorial Interactívo: Arena de Iniciación al Combate";
      centralConflict = `Este módulo enseña el flujo de combate de D&D 5e paso a paso. Diseñado para un DM novato y jugadores principiantes, introduce las reglas de iniciativa (Iniciativa = d20 + mod Destreza), turnos de combate, rango de movimiento y ataques básicos.`;
      hooksAndMotivations = `La simulación inicia en una sala de entrenamiento rúnica o un claro del bosque donde dos espantapájaros animados o goblins débiles cobran vida para un simulacro controlado de combate. El DM introduce la regla de Sorpresa y pide tirar un d20 para Initiative.`;
      tensionEscalation = `Ronda 1 (Iniciativa y Posicionamiento): Explicación de cómo funciona el orden de turnos en orden descendente. El DM explica la distancia de movimiento de cada personaje.
Ronda 2 (Ataques y Daño): El guerrero ataca cuerpo a cuerpo con espada (d20 + Fuerza + competencia) vs la Clase de Armadura (CA 11) del objetivo. Si impacta, tira dados de daño.
Ronda 3 (Acción Adicional y Críticos): Explicación de la acción adicional (como destrabarse o conjuros rápidos) y cómo funciona el crítico con 20 natural (doble dados de daño).`;
      objectivesAndValues = `Aprender el sistema básico de ataque (Ataque = d20 + mod de Fuerza/Destreza + competencia vs la Clase de Armadura - CA del objetivo) y cómo calcular el daño correspondiente y curar con pociones.`;
    } else if (options.tutorialType.includes("Magia") || options.tutorialType.includes("Conjuros")) {
      title = "Tutorial de Magia: El Santuario de los Ecos Rúnicos";
      centralConflict = `Una guía interactiva sobre las reglas de lanzamiento de hechizos en D&D 5e. Explica la diferencia entre trucos (cantrips, uso infinito) y espacios de conjuro de nivel 1 (limitados), así como tiradas de ataque de conjuro vs salvaciones del objetivo.`;
      hooksAndMotivations = `Un sabio elfo guía a los jugadores a un santuario antiguo donde ráfagas de magia inestable bloquean el camino, requiriendo el uso inteligente de hechizos para proceder. El DM instruye a los lanzadores de conjuros sobre cómo leer sus fichas de personaje.`;
      tensionEscalation = `Paso 1 (Tipos de Conjuros): Explicación de los Componentes de un Conjuro (Verbal, Somático, Material). El mago lanza una Salva de Fuego (Truco, tirada de d20 + Inteligencia + competencia contra CA).
Paso 2 (Tiradas de Salvación): El clérigo lanza Palabra Sagrada, forzando a un oponente a realizar una salvación de Sabiduría contra la CD del Lanzador (CD = 8 + competencia + Sabiduría).
Paso 3 (Concentración y Daño de Área): Un enemigo lanza Manos Ardientes (un cono de fuego de 15 pies). Se explica la mecánica de Concentración y cómo realizar salvaciones de Constitución para no perder un hechizo activo.`;
      objectivesAndValues = `Comprender la diferencia fundamental entre trucos y espacios de conjuro, áreas de efecto (conos, esferas, líneas), y la mecánica de Concentración bajo daño.`;
    } else if (options.tutorialType.includes("Habilidad") || options.tutorialType.includes("Atributos") || options.tutorialType.includes("Roleplay")) {
      title = "Tutorial de Habilidades: La Audiencia de los Tres Juicios";
      centralConflict = `Este módulo enseña cómo usar las Habilidades y Atributos fuera del combate para resolver misterios y negociar con NPCs mediante el uso de tiradas contra una Clase de Dificultad (CD).`;
      hooksAndMotivations = `Los aventureros deben convencer al suspicaz Alguacil de un pueblo minero para que les dé acceso a los registros confidenciales de una mina abandonada, utilizando Engaño, Persuasión o Intimidación.`;
      tensionEscalation = `Prueba 1 (El d20 y las Habilidades): Explicación del dado d20 sumando el modificador de Atributo. Los jugadores realizan una prueba de Persuasión (CD 12) para caer en gracia al Alguacil.
Prueba 2 (Ventaja y Desventaja): Explicación de las tiradas con Ventaja (tira dos dados d20, conserva el mayor) y Desventaja (tira dos d20, conserva el menor). Si un jugador soborna o asiste al otro, gana ventaja.
Prueba 3 (Atributos Físicos): Para recuperar una llave de un estante alto detrás de las rejas, un pícaro debe hacer una prueba de Juego de Manos CD 14 o un bárbarbaro usar Atletismo CD 15 para forzar un cajón.`;
      objectivesAndValues = `Aprender a interactuar narrativamente con el entorno, buscar pistas usando Investigación/Percepción, y resolver tensiones sociales mediante el d20 y modificadores de habilidad.`;
    } else if (options.tutorialType.includes("Trampas") || options.tutorialType.includes("Exploración") || options.tutorialType.includes("Puertas")) {
      title = "Tutorial de Mazmorras: La Cripta Rúnica de Prueba";
      centralConflict = `Una aventura introductoria centrada en la exploración segura de pasillos, la búsqueda de trampas mecánicas/mágicas, el forzado de cerraduras con herramientas de pícaro e interacciones con el entorno físico.`;
      hooksAndMotivations = `Un gremio de arqueólogos patrocina a los héroes para explorar el vestíbulo de una tumba recién desenterrada antes de enviar a su equipo principal de investigación. El DM explica las reglas de Percepción Pasiva vs Percepción Activa.`;
      tensionEscalation = `Fase 1 (Detección): Los jugadores avanzan en fila. El DM compara su Percepción Pasiva con la dificultad oculta de una trampa de baldosas de presión (CD 12). Un jugador decide buscar activamente tirando Investigación CD 13.
Fase 2 (Desactivación): Al detectar la trampa de dardos, el pícaro utiliza sus Herramientas de Ladrón haciendo una prueba de Destreza CD 12 para deshabilitar el gatillo de resorte.
Fase 3 (Obstáculos Físicos): Los héroes encuentran una puerta de piedra pesada trabada. El bárbaro intenta romperla con una prueba de Fuerza (Atletismo CD 14) mientras el mago busca un glifo rúnico secreto usando Historia CD 12.`;
      objectivesAndValues = `Aprender a buscar trampas activamente, descifrar acertijos lógicos sencillos integrados y abrir pasajes secretos con las herramientas adecuadas de la clase.`;
    } else {
      title = "Campaña Tutorial: El Legado de la Mina Esmeralda";
      centralConflict = `Una mini-aventura introductoria completa que une de forma didáctica todas las fases del juego (Social, Exploración, Combate táctico) en un arco narrativo simplificado diseñado para personajes de Nivel 1.`;
      hooksAndMotivations = `El herrero del pueblo les implora rescatar sus herramientas ancestrales robadas por un pequeño clan de duendes revoltosos refugiados en una mina de sal abandonada. Se explican las bases del juego de rol (Roleplay).`;
      tensionEscalation = `Escena 1 (Interacción Social): Los héroes investigan en la taberna rústica. Realizan una prueba de Persuasión o Intimación CD 11 con el tabernero para averiguar la ubicación exacta de la mina.
Escena 2 (Exploración del Entorno): Viaje a través del bosque. Los aventureros esquivan una trampa de red goblin (salvación de Destreza CD 11) detectada mediante Percepción CD 12.
Escena 3 (Combate Táctico): Enfrentamiento final equilibrado contra 3 goblins debilitados en la entrada de la mina. Se aplican las reglas de iniciativa, movimiento en cuadriculado, ataques, y uso de coberturas físicas.`;
      objectivesAndValues = `Proporcionar a un Dungeon Master primerizo una sesión introductoria completa de 2 horas perfectamente estructurada, con instrucciones de inicio a fin y explicaciones mecánicas ricas en notas didácticas.`;
    }

    return {
      id: "adv_" + Math.random().toString(36).substr(2, 9),
      title,
      centralConflict,
      hooksAndMotivations,
      tensionEscalation,
      objectivesAndValues,
      environmentRegion: options.terrainType || "Ruinas del Tutorial",
      narrativeTone: "Didáctico y Explicativo",
      levelRange: "Nivel 1 (Aprendizaje)",
      dungeonComplexity: "Baja (Estructurada)",
      roomCount: 4,
      enemyCount: 3,
      createdAt: Date.now()
    };
  }
  
  const conflicts = [
    "Un antiguo dragón rojo despierta de su letargo y reclama tributo de las aldeas vecinas.",
    "Un culto misterioso intenta abrir un portal al plano abisal bajo la catedral abandonada.",
    "La plaga del marchitamiento corrompe las aguas del bosque sagrado, transformando a los animales en bestias.",
    "El rey ha sido suplantado por un doppelganger que planea iniciar una guerra innecesaria.",
    "Una fortaleza voladora gigante de los gigantes de las tormentas amenaza con aplastar la capital."
  ];

  const hooks = [
    "Un comerciante moribundo entrega a los aventureros un mapa tallado en hueso.",
    "La hija del alcalde ha desaparecido justo antes del festival del solsticio.",
    "Una tormenta mágica los obliga a refugiarse en una torre que no figuraba en ningún mapa.",
    "Un fantasma errante les implora que recuperen su amuleto familiar robado.",
    "Se ofrece una recompensa masiva por limpiar los sótanos de la destilería local."
  ];

  const tensions = [
    "El nivel del agua dentro del calabozo sube paulatinamente cada hora.",
    "Los espías del culto vigilan constantemente los pasos de los héroes.",
    "Los monstruos locales comienzan a organizarse bajo un líder astuto.",
    "Un eclipse solar cubrirá la región en tres días, duplicando el poder de los no-muertos.",
    "El veneno que los aventureros consumieron por accidente requiere un antídoto antes del amanecer."
  ];

  const objectives = [
    "Recuperar el báculo del amanecer y destruir el nexo profano.",
    "Rescatar a los rehenes y asegurar los documentos secretos del general.",
    "Sellar la grieta elemental antes de que la ciudad sea consumida por la lava.",
    "Eliminar al nigromante y purificar las catacumbas.",
    "Negociar una tregua entre el clan de orcos y la guarnición de la frontera."
  ];

  const environments = [
    "Las Ruinas de Oakhaven (Bosque denso y neblinoso)",
    "El Paso de las Tormentas (Alta montaña gélida)",
    "Los Canales de Azufre (Cavernas volcánicas activas)",
    "El Pantano Susurrante (Ciénagas oscuras llenas de lodo movedizo)",
    "Las Arenas de Al-Qadim (Desierto implacable con ruinas sepultadas)"
  ];

  const rooms = complexity === "Baja" ? 5 + Math.floor(Math.random() * 4) :
                  complexity === "Media" ? 10 + Math.floor(Math.random() * 6) :
                  16 + Math.floor(Math.random() * 10);

  const enemies = complexity === "Baja" ? 8 + Math.floor(Math.random() * 8) :
                  complexity === "Media" ? 18 + Math.floor(Math.random() * 12) :
                  35 + Math.floor(Math.random() * 20);

  return {
    id: "adv_" + Math.random().toString(36).substr(2, 9),
    title: `Aventura en ${environments[Math.floor(Math.random() * environments.length)].split(" (")[0]}`,
    centralConflict: conflicts[Math.floor(Math.random() * conflicts.length)],
    hooksAndMotivations: hooks[Math.floor(Math.random() * hooks.length)],
    tensionEscalation: tensions[Math.floor(Math.random() * tensions.length)],
    objectivesAndValues: objectives[Math.floor(Math.random() * objectives.length)],
    environmentRegion: options.terrainType || environments[Math.floor(Math.random() * environments.length)],
    narrativeTone: tone,
    levelRange: level,
    dungeonComplexity: complexity,
    roomCount: rooms,
    enemyCount: enemies,
    createdAt: Date.now()
  };
}

export function generateOfflineMonster(
  name?: string,
  type?: string,
  cr?: string,
  habitat?: string,
  combatRole?: string,
  element?: string,
  temperament?: string
): Monster {
  const monsterNames = ["Devorador de Almas", "Limo Ácido Gigante", "Acechador de las Sombras", "Gargantúa de Piedra", "Sierpe de Escarcha", "Basilisco Corrupto", "Terror Alado", "Bestia del Foso", "Cazador Psíquico", "Gorgona Oxidada"];
  const types = ["Abisación", "No-muerto", "Bestia", "Constructor", "Dragón", "Elemental", "Fata", "Monstruosidad", "Humanoide", "Gigante", "Planta", "Cieno", "Celestial", "Infernario"];
  
  const finalName = name || monsterNames[Math.floor(Math.random() * monsterNames.length)];
  const finalType = type || types[Math.floor(Math.random() * types.length)];
  const finalCr = cr || "3";
  const finalHabitat = habitat || "Subterráneo (Underdark)";
  const finalCombatRole = combatRole || "Luchador de Primera Línea";
  const finalElement = element || "Ninguno";
  const finalTemperament = temperament || "Cruel y Sádico";

  const formsMap: Record<string, string> = {
    "Esbirro (Horda)": "Horda salvaje (3d10 criaturas)",
    "Acechador / Sigiloso": "Acechador solitario",
    "Jefe (Legendario)": "Jefe Legendario con acciones de guarida",
    "Líder / Soporte": "Líder con 1d4 esbirros de protección",
    "Artillero (A distancia)": "Pareja de tiradores ocultos",
    "Luchador de Primera Línea": "Manada territorial (1d4 + 1 individuos)"
  };
  const form = formsMap[finalCombatRole] || "Solitario";

  // Base Stats based on CR and Role
  let str = 10 + Math.floor(Math.random() * 8);
  let dex = 10 + Math.floor(Math.random() * 8);
  let con = 10 + Math.floor(Math.random() * 8);
  let int = 6 + Math.floor(Math.random() * 6);
  let wis = 8 + Math.floor(Math.random() * 6);
  let cha = 6 + Math.floor(Math.random() * 6);

  if (finalCombatRole === "Luchador de Primera Línea" || finalCombatRole === "Jefe (Legendario)") {
    str += 4;
    con += 3;
  } else if (finalCombatRole === "Acechador / Sigiloso" || finalCombatRole === "Artillero (A distancia)") {
    dex += 5;
    wis += 2;
  } else if (finalCombatRole === "Líder / Soporte") {
    int += 4;
    cha += 4;
  }

  // Adjust by Element
  let immunities = "Ninguna";
  let resistances = "Ninguna";
  let vulnerabilities = "Ninguna";
  let bonusDamageType = "físico";

  if (finalElement !== "Ninguno") {
    immunities = `${finalElement}`;
    if (finalElement === "Fuego") {
      vulnerabilities = "Frío";
      bonusDamageType = "fuego";
    } else if (finalElement === "Frío") {
      vulnerabilities = "Fuego";
      bonusDamageType = "frío";
    } else if (finalElement === "Veneno") {
      vulnerabilities = "Radiante";
      bonusDamageType = "veneno";
    } else if (finalElement === "Ácido") {
      bonusDamageType = "ácido";
    } else if (finalElement === "Psíquico") {
      bonusDamageType = "psíquico";
    } else if (finalElement === "Radiante") {
      vulnerabilities = "Necrótico";
      bonusDamageType = "radiante";
    } else if (finalElement === "Necrótico") {
      vulnerabilities = "Radiante";
      bonusDamageType = "necrótico";
    }
  }

  const ac = 11 + Math.floor((dex - 10) / 2) + (finalCombatRole === "Jefe (Legendario)" ? 3 : 1);
  const hpMultiplier = finalCombatRole === "Jefe (Legendario)" ? 4 : finalCombatRole === "Esbirro (Horda)" ? 0.4 : 1.2;
  const hp = Math.max(10, Math.floor((15 + Math.floor(Math.random() * 50) + (con - 10) * 5) * hpMultiplier));

  let senses = "Percepción pasiva 12";
  if (finalHabitat === "Subterráneo (Underdark)") {
    senses = "Visión en la oscuridad 120 ft., Percepción pasiva 13";
  } else if (finalHabitat === "Plano Astral / Cósmico") {
    senses = "Vista ciega 60 ft., Percepción pasiva 15";
  } else if (finalHabitat === "Fondo del Mar") {
    senses = "Visión en la oscuridad 60 ft., sentido de la vibración 30 ft.";
  }

  const specialTraits = `Afinidad con ${finalHabitat}: El monstruo tiene ventaja en tiradas de sigilo y supervivencia en entornos de ${finalHabitat}. Temperamento ${finalTemperament}: Tiene ventaja en salvaciones contra ser asustado o persuadido en combate.`;
  
  const hitBonus = Math.floor((str - 10) / 2) + 2;
  const dmgRoll = finalCombatRole === "Jefe (Legendario)" ? "2d10" : finalCombatRole === "Esbirro (Horda)" ? "1d4" : "1d8";
  const damageDesc = `${dmgRoll} + ${Math.floor((str - 10) / 2)} de daño físico${finalElement !== "Ninguno" ? ` más 1d6 de daño por ${bonusDamageType}` : ""}`;

  return {
    id: "mon_" + Math.random().toString(36).substr(2, 9),
    name: finalName,
    armorClass: ac,
    hitPoints: hp,
    creatureType: finalType,
    form: form,
    speed: `${30 + (finalCombatRole === "Acechador / Sigiloso" ? 10 : 0)} ft.${finalHabitat === "Fondo del Mar" ? ", nadar 40 ft." : ""}${finalType === "Dragón" || finalType === "Elemental" ? ", volar 50 ft." : ""}`,
    abilityScores: { str, dex, con, int, wis, cha },
    challengeRating: finalCr,
    savingThrows: `Fuerza +${Math.floor((str-10)/2) + 2}, Constitución +${Math.floor((con-10)/2) + 2}`,
    skills: `Percepción +${Math.floor((wis-10)/2) + 2}, Sigilo +${Math.floor((dex-10)/2) + 2}`,
    immunities,
    resistances,
    vulnerabilities,
    senses,
    languages: "Común, dialecto de su plano de origen",
    specialTraits,
    actions: `Ataque de ${finalCombatRole === "Artillero (A distancia)" ? "Proyectil Místico" : "Zarpazo Atroz"}: Ataque +${hitBonus} al golpear, alcance ${finalCombatRole === "Artillero (A distancia)" ? "120 ft." : "5 ft."}, un objetivo. Daño: ${damageDesc}.`,
    multiattack: finalCombatRole === "Jefe (Legendario)" || finalCombatRole === "Luchador de Primera Línea" ? "El monstruo realiza tres ataques por turno." : "El monstruo realiza un único ataque devastador por turno.",
    createdAt: Date.now()
  };
}

export function generateOfflineNPC(options: {
  race?: string;
  roleOccupation?: string;
  disposition?: string;
  storyWeight?: string;
  alignment?: string;
  background?: string;
  feature?: string;
}): NPC {
  const races = ["Humano", "Elfo", "Enano", "Mediano", "Tiflin", "Dracónido", "Orco", "Gnomo", "Goliath", "Aasimar", "Tabaxi"];
  const occupations = ["Tabernero rústico", "Mago erudito", "Guardia de la ciudad", "Cazador de recompensas", "Clérigo sanador", "Herrero gruñón", "Ladrón de guante blanco", "Mercenario cínico", "Alquimista excéntrico"];
  const dispositions = ["Amigable", "Hostil", "Neutral", "Desconfiado", "Colaborativo", "Asustado"];
  const weights = ["Principal", "Secundario", "Relleno"];

  const namePrefix = ["Aldon", "Bera", "Cael", "Dara", "Eldrin", "Fiona", "Garrick", "Hilda", "Kaelen", "Lyra", "Varis", "Zorina", "Krag", "Theron"];
  const nameSuffix = ["Sombra", "Martillo", "Canto", "Roca", "Susurro", "Valiente", "Viento", "Escudo", "Hierro", "Espina", "Lobo"];
  const randomName = `${namePrefix[Math.floor(Math.random() * namePrefix.length)]} ${nameSuffix[Math.floor(Math.random() * nameSuffix.length)]}`;

  const race = options.race || races[Math.floor(Math.random() * races.length)];
  const occ = options.roleOccupation || occupations[Math.floor(Math.random() * occupations.length)];
  const disp = options.disposition || dispositions[Math.floor(Math.random() * dispositions.length)];
  const weight = options.storyWeight || weights[Math.floor(Math.random() * weights.length)];
  const alignment = options.alignment || "Neutral Auténtico";
  const background = options.background || "Soldado veterano";
  const feature = options.feature || "Lleva un amuleto misterioso";

  const description = `Un miembro de la raza ${race} que trabaja como ${occ}. Alineamiento: ${alignment}. Trasfondo: ${background}. Su disposición inicial hacia los héroes es ${disp}. Físicamente destaca porque ${feature}. Es un personaje de peso ${weight} en el desarrollo de la campaña, con motivaciones ocultas conectadas con su profesión y secretos que solo revelará con suficiente confianza.`;

  return {
    id: "npc_" + Math.random().toString(36).substr(2, 9),
    name: randomName,
    race: race,
    roleOccupation: occ,
    initialDisposition: disp,
    storyWeight: weight,
    description,
    createdAt: Date.now()
  };
}

export function generateOfflineMap(
  name: string,
  terrain: string,
  layout: string = "Cámaras Conectadas",
  obstacleDensity: string = "Media",
  elementDensity: string = "Normal",
  rows: number = 12,
  cols: number = 12
): DndMap {
  const cells: MapCell[] = [];

  // Density variables
  const isHighDensity = obstacleDensity === "Alta";
  const isLowDensity = obstacleDensity === "Baja";
  const blockProbability = isHighDensity ? 0.35 : isLowDensity ? 0.08 : 0.20;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      let type = "piso";

      // Outer border is wall
      const isBorder = r === 0 || r === rows - 1 || c === 0 || c === cols - 1;
      if (isBorder) {
        type = "muro";
      } else {
        // Apply different procedural patterns based on layout choice
        if (layout === "Pasillos Laberínticos") {
          // Grid-based maze lines
          if (r % 2 === 0 && c % 2 === 0) {
            type = "muro";
          } else if (Math.random() < blockProbability) {
            type = "muro";
          }
        } else if (layout === "Cámaras Conectadas") {
          // Rooms inside the grid
          const isRoom1 = r >= 2 && r <= 5 && c >= 2 && c <= 5;
          const isRoom2 = r >= 7 && r <= 10 && c >= 7 && c <= 10;
          const isCorridor = (r === 4 && c >= 5 && c <= 8) || (c === 8 && r >= 4 && r <= 8);
          
          if (!isRoom1 && !isRoom2 && !isCorridor) {
            // Fill space outside rooms with walls or empty void
            type = Math.random() < 0.75 ? "muro" : "vacio";
          } else if (isCorridor) {
            type = "piso";
          } else {
            // Add some inner obstacles inside rooms based on density
            if (Math.random() < (blockProbability * 0.5)) {
              type = "muro";
            }
          }
        } else if (layout === "Islas de Terreno / Separadas") {
          // Circle center islands
          const distToCenter = Math.sqrt(Math.pow(r - rows/2, 2) + Math.pow(c - cols/2, 2));
          if (distToCenter > 4.5 && distToCenter < 6) {
            type = "agua"; // Water/liquid border separating outer and inner
          } else if (distToCenter > 6) {
            type = "vacio";
          } else {
            if (Math.random() < (blockProbability * 0.4)) {
              type = "muro";
            }
          }
        } else if (layout === "Forma de Cruz") {
          const isVerticalLane = c >= Math.floor(cols/2) - 1 && c <= Math.ceil(cols/2);
          const isHorizontalLane = r >= Math.floor(rows/2) - 1 && r <= Math.ceil(rows/2);
          if (!isVerticalLane && !isHorizontalLane) {
            type = "muro";
          } else {
            if (Math.random() < (blockProbability * 0.3)) {
              type = "muro";
            }
          }
        } else if (layout === "Arena de Combate") {
          const distToCenter = Math.sqrt(Math.pow(r - rows/2, 2) + Math.pow(c - cols/2, 2));
          // Pillars at specific coordinates around center
          const isPillar = (r === 3 || r === rows - 4) && (c === 3 || c === cols - 4);
          if (isPillar) {
            type = "muro";
          } else if (distToCenter > (Math.min(rows, cols) / 2) - 1.2) {
            type = "muro";
          }
        } else { // Espacio Abierto
          if (Math.random() < blockProbability * 0.6) {
            type = "muro";
          }
        }

        // Apply Terrain Specific Visual Replacements
        if (type === "piso") {
          if (terrain.includes("Río") || terrain.includes("Agua") || terrain.includes("Canales") || terrain.includes("Sewer")) {
            // Random water streams
            if (c === 3 || c === 4) {
              type = "agua";
            }
          } else if (terrain.includes("Volcán") || terrain.includes("Lava") || terrain.includes("Fuego")) {
            if (r === 6 || r === 7) {
              type = "agua"; // Lava in UI
            }
          }
        }
      }

      cells.push({ row: r, col: c, type });
    }
  }

  // Inject Chests and Enemies based on elementDensity
  const getCellIndex = (r: number, c: number) => r * cols + c;
  const numItems = elementDensity === "Muchos" ? 5 : elementDensity === "Pocos" ? 1 : 3;

  let injected = 0;
  let attempts = 0;
  while (injected < numItems && attempts < 100) {
    attempts++;
    const randomR = 1 + Math.floor(Math.random() * (rows - 2));
    const randomC = 1 + Math.floor(Math.random() * (cols - 2));
    const idx = getCellIndex(randomR, randomC);
    
    if (cells[idx] && cells[idx].type === "piso") {
      cells[idx].type = injected % 2 === 0 ? "cofre" : "enemigo";
      injected++;
    }
  }

  // Ensure there's always at least one door
  const topDoorCol = Math.floor(cols / 2);
  cells[getCellIndex(0, topDoorCol)].type = "puerta";
  const bottomDoorCol = Math.floor(cols / 2);
  cells[getCellIndex(rows - 1, bottomDoorCol)].type = "puerta";

  return {
    id: "map_" + Math.random().toString(36).substr(2, 9),
    name: name,
    terrainType: terrain,
    gridSize: { rows, cols },
    cells,
    notes: `Mapa táctico generado con temática '${terrain}' y distribución '${layout}'. Cuenta con una densidad de obstáculos ${obstacleDensity} y densidad de elementos ${elementDensity}.`,
    createdAt: Date.now()
  };
}
