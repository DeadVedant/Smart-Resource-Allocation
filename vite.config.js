import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { getVolunteerMatches } from './server/aiMatch.js';

function devAiMatchPlugin() {
  return {
    name: 'dev-ai-match-endpoint',
    configureServer(server) {
      server.middlewares.use('/api/ai-match', (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: 'Method not allowed' }));
          return;
        }

        const chunks = [];
        req.on('data', (chunk) => chunks.push(chunk));
        req.on('end', async () => {
          try {
            const body = JSON.parse(Buffer.concat(chunks).toString() || '{}');
            const matches = await getVolunteerMatches(body.task, body.volunteers);
            res.statusCode = 200;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ matches }));
          } catch (error) {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: error.message || 'Failed to generate matches' }));
          }
        });
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), devAiMatchPlugin()],
});
