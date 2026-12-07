// Production must be explicitly connected to its own Flask deployment. Do not
// fall back to a retired backend URL: a missing value must fail closed instead.
const BACKEND = process.env.FLASK_API_URL || (
  process.env.NODE_ENV === "production" ? "" : "http://127.0.0.1:5000"
);
const API_TIMEOUT_MS = 10_000;

async function proxy(request, { params }) {
  if (!BACKEND) {
    return Response.json(
      { error: "The API service is not configured." },
      { status: 503 }
    );
  }
  // Route parameters are asynchronous in Next.js 15. Awaiting them also
  // remains compatible with the current route-handler runtime.
  const { path } = await params;
  const target = new URL(`/${path.join("/")}`, BACKEND);
  target.search = new URL(request.url).search;
  const headers = new Headers(request.headers);
  headers.delete("host");
  headers.delete("connection");
  let response;
  try {
    response = await fetch(target, {
      method: request.method,
      headers,
      body: ["GET", "HEAD"].includes(request.method) ? undefined : request.body,
      redirect: "manual",
      signal: AbortSignal.timeout(API_TIMEOUT_MS),
      // Required by Node when forwarding a streaming request body.
      duplex: "half"
    });
  } catch (error) {
    const timedOut = error?.name === "TimeoutError";
    return Response.json(
      {
        error: timedOut
          ? "The API service took too long to respond. Please try again."
          : "The API service is unavailable. Start the Flask backend and try again."
      },
      { status: timedOut ? 504 : 503 }
    );
  }
  const responseHeaders = new Headers(response.headers);
  responseHeaders.delete("content-encoding");
  responseHeaders.delete("content-length");
  return new Response(response.body, { status: response.status, headers: responseHeaders });
}

export { proxy as GET, proxy as POST, proxy as PUT, proxy as PATCH, proxy as DELETE };
