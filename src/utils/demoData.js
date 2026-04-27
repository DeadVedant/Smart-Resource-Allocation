import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from '../services/firebase';

const demoVolunteers = [
  { name: 'Vedant Sharma', email: 'vedant@demo.com', skills: ['logistics', 'driving', 'coordination'], location: 'Nashik', availability: true, completedTasks: 8, impactHours: 42 },
  { name: 'Purva Joshi', email: 'purva@demo.com', skills: ['teaching', 'curriculum', 'mentoring'], location: 'Pune', availability: true, completedTasks: 15, impactHours: 87 },
  { name: 'Pandya Om', email: 'pandyaom@demo.com', skills: ['medical', 'first-aid', 'nursing'], location: 'Nashik', availability: false, completedTasks: 5, impactHours: 30 },
  { name: 'Ananya Desai', email: 'ananya@demo.com', skills: ['IT', 'web development', 'data entry'], location: 'Mumbai', availability: true, completedTasks: 12, impactHours: 60 },
  { name: 'Rohan Patil', email: 'rohan@demo.com', skills: ['construction', 'carpentry', 'logistics'], location: 'Pune', availability: true, completedTasks: 3, impactHours: 18 },
  { name: 'Meera Kulkarni', email: 'meera@demo.com', skills: ['counseling', 'social work', 'teaching'], location: 'Aurangabad', availability: true, completedTasks: 20, impactHours: 110 },
  { name: 'Arjun Nair', email: 'arjun@demo.com', skills: ['medical', 'pharmacology', 'first-aid'], location: 'Mumbai', availability: true, completedTasks: 7, impactHours: 35 },
];

const demoTasks = [
  {
    title: 'Medical Camp – Flood Relief',
    description: 'Provide emergency first aid and basic medical care to flood victims in the Nashik region.',
    requiredSkills: ['medical', 'first-aid'],
    location: 'Nashik',
    urgency: 'high',
    status: 'open',
    estimatedHours: 8,
    assignedVolunteers: [],
    applicants: [],
  },
  {
    title: 'Education Drive – Village Schools',
    description: 'Conduct interactive learning sessions for underprivileged children in rural Pune.',
    requiredSkills: ['teaching', 'mentoring'],
    location: 'Pune',
    urgency: 'medium',
    status: 'open',
    estimatedHours: 12,
    assignedVolunteers: [],
    applicants: [],
  },
  {
    title: 'Supply Chain Coordination',
    description: 'Coordinate logistics for distributing food packages across 15 villages in Nashik district.',
    requiredSkills: ['logistics', 'driving', 'coordination'],
    location: 'Nashik',
    urgency: 'high',
    status: 'open',
    estimatedHours: 6,
    assignedVolunteers: [],
    applicants: [],
  },
  {
    title: 'Digital Literacy Workshop',
    description: 'Teach basic computer skills and internet safety to senior citizens in Mumbai.',
    requiredSkills: ['IT', 'teaching'],
    location: 'Mumbai',
    urgency: 'low',
    status: 'open',
    estimatedHours: 4,
    assignedVolunteers: [],
    applicants: [],
  },
  {
    title: 'Mental Health Support Camp',
    description: 'Provide emotional support and counseling sessions for communities affected by recent disasters.',
    requiredSkills: ['counseling', 'social work'],
    location: 'Aurangabad',
    urgency: 'medium',
    status: 'open',
    estimatedHours: 10,
    assignedVolunteers: [],
    applicants: [],
  },
];

function slugify(value) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

export async function loadDemoData(ngoId, ngoName) {
  const results = { volunteers: 0, tasks: 0, errors: [] };

  for (const vol of demoVolunteers) {
    try {
      const volunteerId = `demo-volunteer-${slugify(vol.name)}`;
      const volunteerRef = doc(db, 'users', volunteerId);
      const existingVolunteer = await getDoc(volunteerRef);

      if (!existingVolunteer.exists()) {
        await setDoc(volunteerRef, {
          ...vol,
          role: 'volunteer',
          createdAt: serverTimestamp(),
          isDemo: true,
          demoAccount: true,
        });
        results.volunteers++;
      }
    } catch (e) {
      results.errors.push(`Volunteer ${vol.name}: ${e.message}`);
    }
  }

  for (const task of demoTasks) {
    try {
      const taskId = `demo-task-${slugify(task.title)}`;
      const taskRef = doc(db, 'tasks', taskId);
      const existingTask = await getDoc(taskRef);

      if (!existingTask.exists()) {
        await setDoc(taskRef, {
          ...task,
          createdBy: ngoId,
          ngoName: ngoName || 'Demo NGO',
          createdAt: serverTimestamp(),
          isDemo: true,
        });
        results.tasks++;
      }
    } catch (e) {
      results.errors.push(`Task ${task.title}: ${e.message}`);
    }
  }

  return results;
}
