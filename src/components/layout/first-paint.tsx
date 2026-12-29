/**
 * Holding the first paint for streamed content.
 *
 * Pages whose main content reads the request (search params, cookies) stream
 * it inside a Suspense boundary after the static shell. React reveals streamed
 * boundaries that arrive after the first paint in batches, at most every
 * 300 ms, so a listing's first phone image could appear 300 to 600 ms after it
 * had loaded, behind a skeleton. Holding the first paint until the content has
 * been parsed puts it in that first paint instead; the server sends it within
 * about 100 ms of the shell.
 *
 * `HoldFirstPaintUntil` renders `<link rel="expect" blocking="render">`, which
 * React hoists into <head>, the only place it blocks rendering. Browsers
 * without support (before Chrome 124, Safari 18.2, Firefox 162) ignore it and
 * paint the shell first, as before. If the marker never arrives (an error,
 * a 404), the browser paints once the document has been parsed.
 */
export function HoldFirstPaintUntil({ id }: { id: string }) {
  return <link rel="expect" href={`#${id}`} blocking="render" />;
}

/** Marks the end of the content the first paint waits for. Render it last. */
export function FirstPaintReady({ id }: { id: string }) {
  return <span id={id} hidden />;
}
