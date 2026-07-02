/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { Story, StoryEvent } from "../types";
import { motion } from "motion/react";
import { History, Calendar, MapPin, Milestone, ArrowRight, GitCommit, GitBranch, Share2 } from "lucide-react";

interface StoryCompleterProps {
  stories: Story[];
}

interface FlattenedEvent extends StoryEvent {
  storyTitle: string;
  storyId: string;
}

export default function StoryCompleter({ stories }: StoryCompleterProps) {
  // Collect all events from all stories and sort them chronologically
  const allEvents: FlattenedEvent[] = [];
  stories.forEach((story) => {
    story.events.forEach((evt) => {
      allEvents.push({
        ...evt,
        storyTitle: story.title,
        storyId: story.id
      });
    });
  });

  // Sort by timestamp (chronological progression)
  const sortedEvents = [...allEvents].sort((a, b) => a.timestamp - b.timestamp);

  // Group events by locations to display a geographic mapping flow "el dónde y el cuándo"
  const locationsMap = new Map<string, { eventTitle: string; storyTitle: string; date: string }[]>();
  allEvents.forEach((evt) => {
    const loc = evt.location || "Ubicación Desconocida";
    const existing = locationsMap.get(loc) || [];
    existing.push({
      eventTitle: evt.title,
      storyTitle: evt.storyTitle,
      date: evt.dateInGame || "Tiempo Desconocido"
    });
    locationsMap.set(loc, existing);
  });

  return (
    <div className="space-y-8 max-w-5xl mx-auto px-4 py-6">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-[#333] pb-5">
        <div>
          <h2 className="text-2xl font-serif font-bold text-white flex items-center gap-2">
            <History className="text-[#D4AF37] w-7 h-7" />
            Completador de Historias (Crónica Master)
          </h2>
          <p className="text-sm text-[#AAA] mt-1">
            Visualiza la gran línea temporal unificada, la cronología multihistoria y el mapa de flujos de &quot;dónde y cuándo&quot; de todo tu reino.
          </p>
        </div>
      </div>

      {/* Main Grid: Left is Chronicle Timeline, Right is Geographic Timeline Flowchart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Unified Chronology Timeline */}
        <div className="lg:col-span-6 bg-[#1A1A1A] p-6 rounded border border-[#333] shadow-sm space-y-6">
          <div>
            <h3 className="font-bold text-[#D4AF37] text-md flex items-center gap-1.5 border-b border-[#333] pb-2 font-serif">
              <Calendar className="w-5 h-5 text-[#D4AF37]" />
              Línea Temporal de la Campaña Global
            </h3>
            <p className="text-xs text-[#AAA] mt-1">Orden de todos los hitos históricos registrados en tus campañas:</p>
          </div>

          {sortedEvents.length === 0 ? (
            <div className="text-center p-10 border border-dashed border-[#333] rounded bg-[#0F0F0F] text-[#888]">
              <Milestone className="w-8 h-8 text-[#555] mx-auto mb-2" />
              <p className="text-xs font-semibold">No hay sucesos registrados aún</p>
              <p className="text-[10px] text-[#666] mt-1">Añade hitos en el Seguidor de Historias para armar la gran crónica.</p>
            </div>
          ) : (
            <div className="relative border-l-2 border-[#D4AF37]/30 pl-4 space-y-6">
              {sortedEvents.map((evt, idx) => (
                <div key={`${evt.id}-${idx}`} className="relative">
                  {/* Visual Node */}
                  <span className="absolute -left-[21px] top-1 w-2.5 h-2.5 rounded-full bg-[#D4AF37] ring-4 ring-[#1A1A1A]" />
                  
                  <div className="space-y-1">
                    <div className="flex justify-between items-start flex-wrap gap-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#D4AF37] bg-[#D4AF37]/10 border border-[#D4AF37]/30 px-1.5 py-0.5 rounded">
                        {evt.storyTitle}
                      </span>
                      <span className="text-[10px] font-mono text-[#888]">
                        {new Date(evt.timestamp).toLocaleDateString()}
                      </span>
                    </div>

                    <h4 className="font-bold text-white text-sm">{evt.title}</h4>
                    
                    <div className="flex gap-3 text-[10px] text-[#AAA] font-mono">
                      {evt.location && <span className="flex items-center gap-1">📍 {evt.location}</span>}
                      {evt.dateInGame && <span className="flex items-center gap-1">📅 {evt.dateInGame}</span>}
                    </div>

                    <p className="text-xs text-[#CCC] bg-[#0F0F0F] p-2 rounded border border-[#222]">
                      {evt.choices}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Geographic "Dónde y Cuándo" Flowchart */}
        <div className="lg:col-span-6 bg-[#1A1A1A] text-[#E0E0E0] p-6 rounded border border-[#333] shadow-lg space-y-6">
          <div>
            <h3 className="font-bold text-[#D4AF37] text-md flex items-center gap-1.5 border-b border-[#333] pb-2 font-serif">
              <MapPin className="w-5 h-5 text-[#D4AF37]" />
              Mapa de &quot;Dónde y Cuándo&quot;
            </h3>
            <p className="text-xs text-[#AAA] mt-1">Mapa conceptual interconectando geografía y tiempo de tus relatos:</p>
          </div>

          {locationsMap.size === 0 ? (
            <div className="text-center p-10 border border-dashed border-[#333] rounded bg-[#0F0F0F] text-[#888]">
              <Share2 className="w-8 h-8 text-[#555] mx-auto mb-2" />
              <p className="text-xs font-semibold">Sin ubicaciones registradas</p>
              <p className="text-[10px] text-[#666] mt-1">Coloca localizaciones en tus diarios para verlas conectadas aquí.</p>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Connected geographic nodes flow */}
              {Array.from(locationsMap.entries()).map(([loc, list], idx) => (
                <div key={loc} className="relative bg-[#0F0F0F] p-4 rounded border border-[#222] space-y-2">
                  {/* Left connecting indicator line between nodes */}
                  {idx < locationsMap.size - 1 && (
                    <div className="absolute left-6 top-full h-8 w-0.5 border-l border-dashed border-[#D4AF37]/20" />
                  )}

                  <div className="flex items-center space-x-2 text-[#D4AF37]">
                    <MapPin className="w-4 h-4 text-rose-400" />
                    <span className="font-bold text-sm tracking-wide">{loc}</span>
                  </div>

                  <div className="pl-6 space-y-2">
                    {list.map((item, i) => (
                      <div key={i} className="text-xs bg-[#1A1A1A] border border-[#333] p-2.5 rounded space-y-1">
                        <div className="flex justify-between font-mono text-[9px] text-[#AAA]">
                          <span>📅 {item.date}</span>
                          <span>{item.storyTitle}</span>
                        </div>
                        <p className="text-white font-medium">{item.eventTitle}</p>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
              
              <div className="text-center text-[10px] text-[#666] font-mono border-t border-[#222] pt-3">
                * Conexión lógica de acontecimientos basada en puntos de paso geográficos registrados.
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
