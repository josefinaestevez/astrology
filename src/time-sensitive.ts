/**
 * Without a birth time, positions are calculated for local noon. Only the Moon moves far enough in
 * half a day to matter (about 13° a day, so up to ~7° off and possibly another sign); the other
 * planets and the nodes barely move. Houses, Ascendant and Midheaven aren't calculated at all.
 * Dependency-free, so it runs in the browser.
 */
const TIME_SENSITIVE: ReadonlySet<string> = new Set(["Moon"]);

/** Whether a result involving these natal bodies depends on the birth time, so it's approximate without one. */
export function dependsOnBirthTime(...natalBodies: string[]): boolean {
  return natalBodies.some((body) => TIME_SENSITIVE.has(body));
}
