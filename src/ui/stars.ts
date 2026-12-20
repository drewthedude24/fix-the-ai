/** Stars the player has earned, kept in the browser between visits. */

export function getStars(levelId: string): number {
  return Number(localStorage.getItem(`stars:${levelId}`) ?? 0)
}

/** Keeps the best result, so replaying a level never loses stars. */
export function saveStars(levelId: string, stars: number) {
  if (stars > getStars(levelId)) {
    localStorage.setItem(`stars:${levelId}`, String(stars))
  }
}
