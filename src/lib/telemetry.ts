type LogData = Record<string, string | number | boolean | null | undefined>;

export function logEvent(level: 'info' | 'warn' | 'error', message: string, data: LogData = {}) {
  const entry = {
    level,
    message,
    timestamp: new Date().toISOString(),
    ...data
  };
  const serialized = JSON.stringify(entry);
  if (level === 'error') console.error(serialized);
  else if (level === 'warn') console.warn(serialized);
  else console.log(serialized);
}

export async function withRequestLog(
  request: Request,
  route: string,
  handler: () => Promise<Response>
) {
  const startedAt = Date.now();
  const requestId = request.headers.get('x-vercel-id') || request.headers.get('x-request-id') || 'local';
  logEvent('info', 'request.started', { route, requestId, method: request.method });

  try {
    const response = await handler();
    logEvent('info', 'request.completed', {
      route,
      requestId,
      method: request.method,
      status: response.status,
      durationMs: Date.now() - startedAt
    });
    return response;
  } catch (error) {
    logEvent('error', 'request.failed', {
      route,
      requestId,
      method: request.method,
      durationMs: Date.now() - startedAt,
      error: error instanceof Error ? error.message : 'Unknown error'
    });
    throw error;
  }
}
