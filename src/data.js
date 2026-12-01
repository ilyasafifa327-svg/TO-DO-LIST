const today = new Date();
const iso = (offset) => {
  const date = new Date(today);
  date.setDate(today.getDate() + offset);
  return date.toISOString().slice(0, 10);
};

export const initialTasks = [
  { id: 'seed-1', title: 'Review project roadmap', description: 'Prepare the key milestones for this week.', category: 'Work', priority: 'High', dueDate: iso(0), important: true, completed: false, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
  { id: 'seed-2', title: 'Complete React study session', description: 'Practice hooks and state management exercises.', category: 'Study', priority: 'Medium', dueDate: iso(2), important: true, completed: false, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
  { id: 'seed-3', title: 'Pick up groceries', description: 'Fruit, vegetables, coffee and pantry essentials.', category: 'Shopping', priority: 'Low', dueDate: iso(1), important: false, completed: false, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
  { id: 'seed-4', title: 'Evening workout', description: 'A relaxed 30 minute strength session.', category: 'Health', priority: 'Medium', dueDate: iso(-1), important: false, completed: true, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
];
