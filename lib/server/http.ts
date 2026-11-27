export class RequestError extends Error {
  constructor(public status: number, public code: string, message: string, public wait?: number) {
    super(message);
  }
}

export const invalid = (message = "Check the submitted values.") => new RequestError(400, "INVALID_INPUT", message);

export function failure(error: unknown) {
  const known = error instanceof RequestError ? error : new RequestError(503, "UNAVAILABLE", "We couldn’t complete that request. Try again.");
  if (!(error instanceof RequestError)) console.error("Request failed", error instanceof Error ? error.name : "unknown");
  return Response.json({ error: { code: known.code, message: known.message, retryAfterSeconds: known.wait } }, {
    status: known.status,
    headers: { "Cache-Control": "no-store", ...(known.wait ? { "Retry-After": String(known.wait) } : {}) },
  });
}

export async function jsonBody(request: Request) {
  if (request.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase() !== "application/json") throw invalid();
  const reader = request.body?.getReader();
  if (!reader) throw invalid();
  const chunks: Uint8Array[] = [];
  let length = 0;
  try {
    for (;;) {
      const result = await reader.read();
      if (result.done) break;
      length += result.value.length;
      if (length > 2048) {
        await reader.cancel();
        throw invalid();
      }
      chunks.push(result.value);
    }
    return JSON.parse(Buffer.concat(chunks).toString("utf8")) as unknown;
  } catch { throw invalid(); }
}
