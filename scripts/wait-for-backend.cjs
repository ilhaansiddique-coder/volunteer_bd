const backendHealthUrl = 'http://127.0.0.1:4005/api/v1/health';
const timeoutMs = 60_000;
const pollIntervalMs = 500;
const startedAt = Date.now();

async function waitForBackend() {
  while (Date.now() - startedAt < timeoutMs) {
    try {
      const response = await fetch(backendHealthUrl, {
        signal: AbortSignal.timeout(1500),
      });
      if (response.ok) {
        console.log('Backend is healthy; starting the frontend.');
        return;
      }
    } catch {
      // The backend is expected to refuse connections while it starts.
    }

    await new Promise((resolve) => setTimeout(resolve, pollIntervalMs));
  }

  console.error(`Backend did not become healthy at ${backendHealthUrl} within ${timeoutMs}ms.`);
  process.exitCode = 1;
}

waitForBackend();
