import { toPlantImageUrl } from './plant.mapper';
import { PlantTimelineResponse } from '../models/plant.dto';
import { PlantTimelineData, TimelineMilestoneData } from '../models/plant.model';

export function toPlantTimeline(response: PlantTimelineResponse): PlantTimelineData {
  return {
    plant: {
      name: response.plant.name,
      scientificName: response.plant.scientificName,
      photo: toPlantImageUrl(response.plant.photoStorageKey),
      photoAlt: response.plant.photoAlt,
      caseLabel: response.plant.caseLabel,
      location: response.plant.location,
      backLink: response.plant.backLink,
    },
    milestones: response.milestones.map(toMilestone),
  };
}

function toMilestone(item: PlantTimelineResponse['milestones'][number]): TimelineMilestoneData {
  const when = labels(item.occurredAt);
  const rawDescription = item.description ?? '';
  const noteMatch = rawDescription.match(/(?:^|\.\s*)Nota:\s*(.+)$/i);

  const description = item.careNote
    ? rawDescription
    : noteMatch
      ? `${rawDescription.slice(0, noteMatch.index).trim()}.`
      : rawDescription;

  const careNote = item.careNote?.trim() || noteMatch?.[1]?.trim() || null;

  return {
    id: item.id,
    status: item.status,
    title: item.title,
    dateLabel: when.dateLabel,
    time: when.time,
    source: item.source,
    actionBadge: item.actionBadge ?? undefined,
    extraBadge: item.extraBadge ?? undefined,
    description,
    protocol: item.protocol ?? undefined,
    observations: item.observations.map((note) => ({
      id: note.id,
      author: note.author,
      timeLabel: new Intl.DateTimeFormat('es-AR', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      }).format(new Date(note.createdAt)),
      text: note.text,
    })),
    telemetry: {
      humidity: item.telemetry?.humidity ?? null,
      lux: item.telemetry?.lightPercent ?? null,
      temperature: item.telemetry?.temperature ?? null,
    },
    hasPhoto: item.hasPhoto,
    photoUrl: item.photoStorageKey ? toPlantImageUrl(item.photoStorageKey) : undefined,
    photoCaption: item.photoCaption ?? undefined,
    observationPlaceholder: item.observationPlaceholder,
    evaluationId: item.evaluationId ?? null,
    feedback: item.feedback ?? null,
    contextualSummary: item.contextualSummary ?? null,
    contextualRecommendations: item.contextualRecommendations ?? [],
    contextUsed: item.contextUsed ?? null,
    entryType: item.entryType ?? 'assessment',
    canAddObservation: item.canAddObservation ?? true,
    careNote,
  };
}

function labels(iso: string): { dateLabel: string; time: string } {
  const date = new Date(iso);
  const today = new Date();
  const startToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const startDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const dayDiff = Math.round((startToday.getTime() - startDate.getTime()) / 86_400_000);
  const formatted = new Intl.DateTimeFormat('es-AR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
  const time = new Intl.DateTimeFormat('es-AR', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(date);

  return {
    dateLabel: dayDiff === 0 ? 'HOY' : dayDiff === 1 ? `Ayer · ${formatted}` : formatted,
    time,
  };
}
