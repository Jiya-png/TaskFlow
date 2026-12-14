const status = document.querySelector('#status');
async function check() {
  const delay = setTimeout(() => {
    status.textContent = 'Waking up the server…';
  }, 3000);
  try {
    const response = await fetch('/api/v1/health/ready', {
      cache: 'no-store',
      signal: AbortSignal.timeout(60000),
    });
    const body = await response.json();
    status.textContent =
      response.ok && body.data?.status === 'ready'
        ? 'API and database connected.'
        : 'Database unavailable. Refresh to retry.';
  } catch {
    status.textContent = 'Could not reach the API. Refresh to retry.';
  } finally {
    clearTimeout(delay);
  }
}
check();
