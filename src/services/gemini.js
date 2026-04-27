export async function findBestVolunteerMatches(task, volunteers) {
  const response = await fetch('/api/ai-match', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ task, volunteers }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error?.error || 'Gemini API request failed');
  }

  const data = await response.json();
  return Array.isArray(data?.matches) ? data.matches : [];
}
