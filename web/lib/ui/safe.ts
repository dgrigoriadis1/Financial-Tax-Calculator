/**
 * Runs a call to the server and gives back `fallback` if it throws: a dropped
 * connection, a server that crashed or a sleeping database. The page then shows
 * its own plain "That didn't work" message instead of the whole-page error
 * screen, and nothing the person typed is lost (docs/RESILIENCE.md, rows 1, 4 and 9).
 */
export async function settle<T>(call: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await call();
  } catch {
    return fallback;
  }
}
