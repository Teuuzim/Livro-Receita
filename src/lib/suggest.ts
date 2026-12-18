import type { Match } from './match'

const DAYS_BLOCKED = 7
const TOP = 5
const DAY_MS = 86_400_000

/**
 * Picks a recipe for "Surpreenda-me": one of the top 5 by score, skipping
 * recipes cooked in the last 7 days. `cooked` maps recipe id to an ISO date.
 */
export function pickSurprise(
  matches: Match[],
  cooked: Record<string, string>,
  now: Date,
  random: () => number = Math.random,
): Match | undefined {
  const eligible = matches
    .filter((m) => {
      const date = cooked[m.recipe.id]
      if (!date) return true
      const days = (now.getTime() - new Date(date).getTime()) / DAY_MS
      return !(days < DAYS_BLOCKED)
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, TOP)
  if (eligible.length === 0) return undefined
  return eligible[Math.min(Math.floor(random() * eligible.length), eligible.length - 1)]
}
