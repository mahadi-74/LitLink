import React, { useState, useEffect, useCallback } from 'react';
import { apiFetch } from '../lib/api';
import { formatCalendarDate } from '../lib/format';
import { AlertCircle, CheckCircle2 } from 'lucide-react';

export default function ReadingJourney() {
  const [goals, setGoals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitFeedback, setSubmitFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [newGoal, setNewGoal] = useState({ target_books: '', end_date: '' });

  const todayISO = new Date().toISOString().split('T')[0];

  const fetchGoals = useCallback(async () => {
    setError(null);
    try {
      const data = await apiFetch('/api/goals');
      setGoals(Array.isArray(data) ? data : []);
    } catch (err: any) {
      console.error(err);
      setError(err?.message || 'Could not load your reading goals.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchGoals();
  }, [fetchGoals]);

  const handleAddGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setSubmitFeedback(null);
    try {
      await apiFetch('/api/goals', {
        method: 'POST',
        body: JSON.stringify(newGoal),
      });
      const count = newGoal.target_books;
      setNewGoal({ target_books: '', end_date: '' });
      setSubmitFeedback({ type: 'success', text: `Goal created: read ${count} books.` });
      await fetchGoals();
    } catch (err: any) {
      console.error(err);
      setSubmitFeedback({ type: 'error', text: err?.message || 'Could not save your reading goal. Please try again.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="w-full max-w-4xl mx-auto py-8 md:py-12 px-4 sm:px-6">
      <div className="mb-8">
        <h1 className="font-serif text-3xl font-bold text-gray-900 tracking-tight">Your Reading Journey</h1>
        <p className="text-sm text-gray-600 mt-1.5">
          Set personal reading targets and track your progress alongside your community borrows.
        </p>
      </div>

      <section className="bg-white p-6 sm:p-8 rounded-xl shadow-resting border border-gray-200 mb-10">
        <h2 className="font-serif text-xl font-bold text-gray-900 mb-5">Set a New Goal</h2>
        <form onSubmit={handleAddGoal} className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1">
            <label htmlFor="goal-target-input" className="block text-sm font-semibold text-gray-900 mb-1.5">
              Target Books
            </label>
            <input
              id="goal-target-input"
              type="number"
              required
              min="1"
              value={newGoal.target_books}
              onChange={(e) => setNewGoal({ ...newGoal, target_books: e.target.value })}
              className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-300 hover:border-gray-400 rounded-lg focus:bg-white focus:border-blue-600 transition-colors text-gray-900 placeholder:text-gray-500 tabular-nums"
              placeholder="e.g. 12"
            />
          </div>
          <div className="flex-1">
            <label htmlFor="goal-date-input" className="block text-sm font-semibold text-gray-900 mb-1.5">
              Target Date
            </label>
            <input
              id="goal-date-input"
              type="date"
              required
              min={todayISO}
              value={newGoal.end_date}
              onChange={(e) => setNewGoal({ ...newGoal, end_date: e.target.value })}
              className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-300 hover:border-gray-400 rounded-lg focus:bg-white focus:border-blue-600 transition-colors text-gray-900"
            />
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              disabled={submitting}
              className="bg-blue-600 text-white font-semibold py-2.5 px-7 rounded-lg shadow-resting hover:bg-blue-700 active:scale-[0.98] transition h-[46px] w-full sm:w-auto disabled:opacity-50 text-sm"
            >
              {submitting ? 'Saving...' : 'Set Goal'}
            </button>
          </div>
        </form>

        {submitFeedback && (
          <div
            role="status"
            className={`mt-4 p-3.5 rounded-lg text-sm font-medium flex items-center gap-2 border ${
              submitFeedback.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-red-50 border-red-200 text-red-800'
            }`}
          >
            {submitFeedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" aria-hidden="true" />
            ) : (
              <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" aria-hidden="true" />
            )}
            <span>{submitFeedback.text}</span>
          </div>
        )}
      </section>

      <section>
        <h2 className="font-serif text-xl font-bold text-gray-900 mb-5">Past &amp; Current Goals</h2>
        {loading ? (
          <div className="py-10 flex justify-center" role="status" aria-label="Loading reading goals">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
          </div>
        ) : error ? (
          <div role="alert" className="bg-white rounded-xl border border-red-200 shadow-resting p-8 text-center">
            <AlertCircle className="w-7 h-7 text-red-600 mx-auto mb-3" aria-hidden="true" />
            <p className="text-sm text-gray-700 mb-4">{error}</p>
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                fetchGoals();
              }}
              className="px-5 py-2.5 bg-blue-600 text-white rounded-lg shadow-resting text-sm font-semibold hover:bg-blue-700 active:scale-[0.98] transition"
            >
              Retry
            </button>
          </div>
        ) : goals.length === 0 ? (
          <div className="bg-white rounded-xl border border-gray-200 shadow-resting p-8 text-center">
            <p className="text-gray-900 font-semibold">No reading goals set yet</p>
            <p className="text-sm text-gray-600 mt-1">Create your first goal above to start tracking your reading targets.</p>
          </div>
        ) : (
          <div className="space-y-5">
            {goals.map((goal, index) => {
              const target = Number(goal.target_books) || 0;
              const read = Number(goal.read_books) || 0;
              const progress = target > 0 ? Math.min(100, Math.round((read / target) * 100)) : 0;

              return (
                <article
                  key={goal.goal_id}
                  className="bg-white p-6 sm:p-7 rounded-xl shadow-resting border border-gray-200 animate-slide-up"
                  style={{ animationDelay: `${Math.min(index, 8) * 40}ms` }}
                >
                  <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2 mb-4">
                    <h3 className="font-bold text-lg text-gray-900 tabular-nums">
                      Read {target} {target === 1 ? 'book' : 'books'}
                    </h3>
                    <span className="text-xs font-semibold text-gray-700 bg-gray-100 px-3 py-1 rounded-full w-fit">
                      Target: {formatCalendarDate(goal.end_date)}
                    </span>
                  </div>
                  <div
                    className="w-full bg-gray-100 rounded-full h-3.5 mb-3 overflow-hidden"
                    role="progressbar"
                    aria-valuenow={progress}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={`Progress toward reading ${target} books`}
                  >
                    <div
                      className={`h-3.5 rounded-full transition-all duration-700 ease-out ${
                        progress >= 100 ? 'bg-emerald-600' : 'bg-blue-600'
                      }`}
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-sm font-medium text-gray-600 tabular-nums">
                    <span>
                      {read} of {target} read
                    </span>
                    <span className="font-bold text-gray-900">{progress}%</span>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
