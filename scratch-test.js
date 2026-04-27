import { getVolunteerMatches } from './server/aiMatch.js';

async function run() {
  try {
    const res = await getVolunteerMatches({ title: 'Test Task' }, [{ id: '1', name: 'Bob' }]);
    console.log('Success:', res);
  } catch(e) {
    console.error('Error:', e);
  }
}
run();
