import { GoogleGenAI } from '@google/genai';

const RESPONSE_SCHEMA = {
  type: 'array',
  items: {
    type: 'object',
    properties: {
      id: { type: 'string' },
      name: { type: 'string' },
      reason: { type: 'string' },
      draftMessage: { type: 'string' },
    },
    required: ['id', 'name', 'reason', 'draftMessage'],
    propertyOrdering: ['id', 'name', 'reason', 'draftMessage'],
  },
};

function getApiKey() {
  return process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY;
}

function normalizeMatches(matches) {
  if (!Array.isArray(matches)) {
    return [];
  }

  return matches
    .filter((match) => match?.id && match?.name)
    .slice(0, 3)
    .map((match) => ({
      id: String(match.id),
      name: String(match.name),
      reason: String(match.reason || 'Strong overall fit for this task.'),
      draftMessage: String(
        match.draftMessage || `Hi ${match.name}, we have a volunteer opportunity that matches your background. Would you be open to helping?`
      ),
    }));
}

export async function getVolunteerMatches(task, volunteers) {
  const apiKey = getApiKey();

  if (!apiKey) {
    throw new Error('Gemini API key is not configured. Set GEMINI_API_KEY on the server.');
  }

  if (!task?.title) {
    throw new Error('Task details are missing.');
  }

  const candidateVolunteers = (Array.isArray(volunteers) ? volunteers : [])
    .filter((volunteer) => volunteer?.id)
    .map((volunteer) => {
      const completedTasks = volunteer.completedTasks || 0;
      const assignedTasks = volunteer.assignedTasks || 0;
      let reliabilityScore = 'New';
      if (assignedTasks > 0) {
        reliabilityScore = `${Math.round((completedTasks / assignedTasks) * 100)}%`;
      }
      return {
        id: volunteer.id,
        name: volunteer.name || 'Unknown volunteer',
        skills: volunteer.skills || [],
        location: volunteer.location || 'Unknown',
        availability: Boolean(volunteer.availability),
        completedTasks,
        assignedTasks,
        reliabilityScore,
        impactHours: volunteer.impactHours || 0,
      };
    });

  const ai = new GoogleGenAI({ apiKey });

  const prompt = `
You are an expert volunteer coordinator helping an NGO assign the best volunteers.

TASK
- Title: ${task.title}
- Description: ${task.description || 'No description provided'}
- Required Skills: ${(task.requiredSkills || []).join(', ') || 'None listed'}
- Location: ${task.location || 'Unknown'}
- Urgency: ${task.urgency || 'medium'}
- Estimated Hours: ${task.estimatedHours || 0}

AVAILABLE VOLUNTEERS
${JSON.stringify(candidateVolunteers, null, 2)}

Instructions:
- Match based on skills, location, availability, urgency, and reliability score.
- Prefer available volunteers and those with high reliability.
- For high urgency tasks, weigh location more heavily.
- Consider trade-offs explicitly (e.g., lower skill match but higher reliability, or perfect skill match but unproven/new).
- If no perfect match exists, you MUST return the best possible fallback matches.
- Return up to 3 volunteers.
- Each reason must be exactly 1 sentence and MUST explain the trade-offs considered.
- Each draftMessage must be exactly 2 sentences.
`;

  const response = await ai.models.generateContent({
    model: 'gemini-1.5-flash',
    contents: prompt,
    config: {
      temperature: 0.3,
      responseMimeType: 'application/json',
      responseSchema: RESPONSE_SCHEMA,
    },
  });

  const rawText = response.text?.trim() || '[]';

  try {
    return normalizeMatches(JSON.parse(rawText));
  } catch (error) {
    throw new Error('AI returned an invalid response.');
  }
}

