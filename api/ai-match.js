import { getVolunteerMatches } from '../server/aiMatch.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
    const matches = await getVolunteerMatches(body.task, body.volunteers);
    return res.status(200).json({ matches });
  } catch (error) {
    return res.status(500).json({ error: error.message || 'Failed to generate matches' });
  }
}

