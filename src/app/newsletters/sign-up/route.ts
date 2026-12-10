/**
 * The homepage's newsletter form posts here. There is no mailing list yet, so the
 * address is neither read nor stored: the reader is sent on to a page that says so.
 * 303, so the browser follows with a GET and a refresh never re-posts the form.
 */
export function POST() {
  return new Response(null, { status: 303, headers: { Location: "/newsletters/thanks" } });
}
