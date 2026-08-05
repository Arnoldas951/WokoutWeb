import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { deleteWorkout, getWorkout } from '../api/workouts';
import { ApiError } from '../api/client';
import { formatDate, formatDuration, formatVolume } from '../lib/format';
import type { Workout } from '../types/workout';

export function WorkoutDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [workout, setWorkout] = useState<Workout | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;

    setLoading(true);
    getWorkout(id)
      .then((data) => {
        if (!cancelled) setWorkout(data);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof ApiError ? err.message : 'Unable to load workout.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  async function handleDelete() {
    if (!id) return;
    if (!window.confirm('Delete this workout? This cannot be undone.')) return;

    setDeleting(true);
    setError(null);
    try {
      await deleteWorkout(id);
      navigate('/workouts');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to delete workout.');
      setDeleting(false);
    }
  }

  return (
    <div className="page">
      <Link to="/workouts" className="back-link">
        ← Back to workouts
      </Link>

      {loading && <p>Loading workout…</p>}
      {error && <p className="form-error">{error}</p>}

      {workout && (
        <>
          <div className="page-header">
            <h1>{workout.name}</h1>
            <div className="detail-actions">
              <Link to={`/workouts/${id}/edit`} className="button secondary">
                Edit
              </Link>
              <button type="button" className="button danger" onClick={handleDelete} disabled={deleting}>
                {deleting ? 'Deleting…' : 'Delete'}
              </button>
            </div>
          </div>
          <p className="workout-date">
            {formatDate(workout.date)} · {formatDuration(workout.duration)}
            {workout.totalSets !== undefined && ` · ${workout.totalSets} sets`}
            {workout.totalVolume !== undefined &&
              ` · ${formatVolume(workout.totalVolume)} total`}
          </p>
          {workout.description && <p className="workout-description">{workout.description}</p>}

          {workout.exercises.map((exercise, index) => (
            <section className="exercise-block" key={exercise.id ?? index}>
              <div className="exercise-block-header">
                <h2>{exercise.name}</h2>
                {exercise.totalVolume !== undefined && exercise.totalVolume > 0 && (
                  <span className="exercise-volume">{formatVolume(exercise.totalVolume)}</span>
                )}
              </div>
              {exercise.notes && <p className="exercise-notes">{exercise.notes}</p>}

              <table className="exercise-table">
                <thead>
                  <tr>
                    <th>Set</th>
                    <th>Reps</th>
                    <th>Weight</th>
                    <th>RPE</th>
                    <th>Notes</th>
                  </tr>
                </thead>
                <tbody>
                  {exercise.sets.map((set, setIndex) => (
                    <tr key={set.id ?? setIndex} className={set.isWarmup ? 'warmup-set' : undefined}>
                      <td>
                        {set.setNumber ?? setIndex + 1}
                        {set.isWarmup && <span className="warmup-tag"> warm-up</span>}
                      </td>
                      <td>{set.repetitions}</td>
                      <td>{set.weight > 0 ? `${set.weight} kg` : 'bodyweight'}</td>
                      <td>{set.rpe ?? '—'}</td>
                      <td>{set.notes}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          ))}
        </>
      )}
    </div>
  );
}
