import { useState, useEffect } from 'react';
import { apiFetch } from '../lib/api';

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
    <div className="max-w-4xl mx-auto py-8 md:py-12 px-4">
      <h2 className="text-3xl font-extrabold text-zinc-900 mb-8 tracking-tight">Your Reading Journey</h2>
      
      <div className="bg-white p-8 rounded-[2rem] shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-zinc-100 mb-12">
        <h3 className="text-xl font-bold text-zinc-800 mb-6">Set a New Goal</h3>
        <form onSubmit={handleAddGoal} className="flex flex-col sm:flex-row gap-5">
          <div className="flex-1">
            <label className="block text-sm font-semibold text-zinc-700 mb-1.5">Target Books</label>
            <input type="number" required min="1" value={newGoal.target_books} onChange={e => setNewGoal({...newGoal, target_books: e.target.value})} className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-zinc-900 outline-none transition-colors" placeholder="e.g. 12" />
          </div>
          <div className="flex-1">
            <label className="block text-sm font-semibold text-zinc-700 mb-1.5">Target Date</label>
            <input type="date" required value={newGoal.end_date} onChange={e => setNewGoal({...newGoal, end_date: e.target.value})} className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-zinc-900 outline-none transition-colors" />
          </div>
          <div className="flex items-end">
            <button type="submit" className="bg-zinc-900 text-white font-bold py-3 px-8 rounded-xl shadow-md hover:bg-zinc-800 transition h-[50px] w-full sm:w-auto">Set Goal</button>
          </div>
        </form>
      </div>

      <h3 className="text-xl font-bold text-zinc-800 mb-6">Past & Current Goals</h3>
      {loading ? (
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-zinc-900 mx-auto"></div>
      ) : goals.length === 0 ? (
        <p className="text-zinc-500">No reading goals set yet. Start your journey today!</p>
      ) : (
        <div className="space-y-6">
          {goals.map((goal, index) => {
            const progress = Math.min(100, Math.round((goal.read_books / goal.target_books) * 100));
            return (
              <div key={goal.goal_id} className="bg-white p-8 rounded-[2rem] shadow-sm border border-zinc-100 animate-slide-up" style={{ animationDelay: `${index * 0.05}s` }}>
                <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center mb-4">
                  <span className="font-bold text-xl text-zinc-900 mb-1 sm:mb-0">Read {goal.target_books} books</span>
                  <span className="text-sm font-medium text-zinc-500 bg-zinc-100 px-3 py-1 rounded-full w-fit">by {new Date(goal.end_date).toLocaleDateString()}</span>
                </div>
                <div className="w-full bg-zinc-100 rounded-full h-4 mb-3 overflow-hidden">
                  <div className="bg-zinc-900 h-4 rounded-full transition-all duration-1000 ease-out" style={{ width: `${progress}%` }}></div>
                </div>
                <div className="flex justify-between text-sm font-medium text-zinc-600">
                  <span>{goal.read_books} books read</span>
                  <span className="text-zinc-900">{progress}%</span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
