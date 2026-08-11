import { useState, useEffect } from 'react';
import { apiFetch } from './api';

export default function ReadingJourney() {
  const [goals, setGoals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [newGoal, setNewGoal] = useState({ target_books: '', end_date: '' });

  const fetchGoals = async () => {
    try {
      const data = await apiFetch('/api/goals');
      setGoals(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGoals();
  }, []);

  const handleAddGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/goals', {
        method: 'POST',
        body: JSON.stringify(newGoal)
      });
      setNewGoal({ target_books: '', end_date: '' });
      fetchGoals();
    } catch (error) {
      console.error(error);
    }
  };

  return (
    <div className="max-w-4xl mx-auto py-12 px-4">
      <h2 className="text-3xl font-extrabold text-gray-900 mb-8">Your Reading Journey</h2>
      
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 mb-10">
        <h3 className="text-xl font-bold text-gray-800 mb-4">Set a New Goal</h3>
        <form onSubmit={handleAddGoal} className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1">
            <label className="block text-sm font-medium text-gray-700 mb-1">Target Books</label>
            <input type="number" required min="1" value={newGoal.target_books} onChange={e => setNewGoal({...newGoal, target_books: e.target.value})} className="w-full px-4 py-2 border border-gray-300 rounded-md" placeholder="e.g. 12" />
          </div>
          <div className="flex-1">
            <label className="block text-sm font-medium text-gray-700 mb-1">Target Date</label>
            <input type="date" required value={newGoal.end_date} onChange={e => setNewGoal({...newGoal, end_date: e.target.value})} className="w-full px-4 py-2 border border-gray-300 rounded-md" />
          </div>
          <div className="flex items-end">
            <button type="submit" className="bg-indigo-600 text-white font-semibold py-2 px-6 rounded-md shadow hover:bg-indigo-700 transition h-[42px]">Set Goal</button>
          </div>
        </form>
      </div>

      <h3 className="text-xl font-bold text-gray-800 mb-4">Past & Current Goals</h3>
      {loading ? (
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mx-auto"></div>
      ) : goals.length === 0 ? (
        <p className="text-gray-500">No reading goals set yet. Start your journey today!</p>
      ) : (
        <div className="space-y-4">
          {goals.map(goal => {
            const progress = Math.min(100, Math.round((goal.read_books / goal.target_books) * 100));
            return (
              <div key={goal.goal_id} className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                <div className="flex justify-between items-center mb-2">
                  <span className="font-bold text-lg text-gray-900">Read {goal.target_books} books</span>
                  <span className="text-sm text-gray-500">by {new Date(goal.end_date).toLocaleDateString()}</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-4 mb-2">
                  <div className="bg-indigo-600 h-4 rounded-full transition-all duration-500" style={{ width: `${progress}%` }}></div>
                </div>
                <div className="flex justify-between text-sm text-gray-600">
                  <span>{goal.read_books} books read</span>
                  <span>{progress}%</span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
