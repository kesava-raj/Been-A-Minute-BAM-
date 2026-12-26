import type { EventDetailDTO, MessageDTO } from "./types";
import { formatEventTime } from "./utils";

export type BamAction = "suggest-time" | "suggest-place" | "summarize";

export function detectBamAction(text: string): BamAction | null {
  const lower = text.toLowerCase();
  if (!lower.includes("@bam")) return null;
  if (lower.includes("time") || lower.includes("when") || lower.includes("reschedul")) {
    return "suggest-time";
  }
  if (lower.includes("place") || lower.includes("where") || lower.includes("spot") || lower.includes("venue")) {
    return "suggest-place";
  }
  return "summarize";
}

/**
 * Prewritten Demo assistant responses using the event's saved details.
 * Intentionally calls NO external AI service or API (Prompt 4).
 */
export function buildBamDemoReply(
  action: BamAction,
  event: EventDetailDTO,
  messages: MessageDTO[],
): string {
  const memberNames = event.members.map((m) => m.name.split(" ")[0]);
  const roster =
    memberNames.length <= 3
      ? memberNames.join(", ")
      : `${memberNames.slice(0, 3).join(", ")} +${memberNames.length - 3} more`;

  const startTime = formatEventTime(event.startsAt);
  const startDate = new Date(event.startsAt);
  const plusOneHour = new Date(startDate.getTime() + 60 * 60 * 1000);
  const altTime = formatEventTime(plusOneHour.toISOString());

  if (action === "suggest-time") {
    return `Timing idea for "${event.title}": you're currently locked for ${startTime}. If anyone's running behind, bumping the meetup window to ${altTime} keeps all ${event.memberCount} of you (${roster}) in the clear with zero awkward waiting.`;
  }

  if (action === "suggest-place") {
    const backup =
      event.category.toLowerCase().includes("coffee") || event.title.toLowerCase().includes("coffee")
        ? "Lakeside Sunset Deck (great outdoor seating)"
        : event.title.toLowerCase().includes("ramen") || event.title.toLowerCase().includes("vinyl")
          ? "Corner Courtyard Tacos (casual backup 10 min away)"
          : "Nori & Vinyl Lounge (easy indoor backup if weather turns)";
    return `Spot check for "${event.title}": ${event.locationName} is still your main pin. Need a Plan B nearby for ${event.memberCount} people? Try ${backup} — drop a thumbs-up if you want to switch.`;
  }

  const recentHumanMessages = messages.filter((m) => !m.isBamBot).slice(-3);
  const latestNote =
    recentHumanMessages.length > 0
      ? `Latest buzz: ${recentHumanMessages
          .map((m) => `${m.senderName.split(" ")[0]} said "${m.content.slice(0, 52)}${m.content.length > 52 ? "…" : ""}"`)
          .join(" · ")}.`
      : "No chat updates yet — kick things off by confirming your ETA!";

  const locLine =
    event.activeLocationCount > 0
      ? `${event.activeLocationCount} member${event.activeLocationCount === 1 ? " is" : "s are"} currently sharing location on the Map tab.`
      : "Nobody is sharing location yet (opt-in on the Map tab when you head out).";

  return `Plan recap for "${event.title}" (${event.category}): ${startTime} at ${event.locationName} with ${roster}. ${locLine} ${latestNote}`;
}
