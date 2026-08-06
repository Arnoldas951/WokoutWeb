import { useState, type FormEvent } from 'react';
import { ApiError } from '../api/client';
import { durationToHoursMinutes, formatVolume, isoToDatetimeLocal } from '../lib/format';
import type { Exercise, ExerciseSet, Workout } from '../types/workout';

// Local rows carry a stable `key` so React reconciles correctly while ids are
// still undefined. The key is stripped again on submit.
interface SetRow extends ExerciseSet {
  key: string;
}

interface ExerciseRow extends Omit<Exercise, 'sets'> {
  key: string;
  sets: SetRow[];
}

function emptySetRow(previous?: SetRow): SetRow {
  return {
    key: crypto.randomUUID(),
    // Carrying the previous set's load forward is the common case in the gym:
    // you usually repeat the weight and adjust reps, not start from zero.
    repetitions: previous?.repetitions ?? 0,
    weight: previous?.weight ?? 0,
    rpe: null,
    isWarmup: previous?.isWarmup ?? false,
    notes: '',
  };
}

function emptyExerciseRow(): ExerciseRow {
  return {
    key: crypto.randomUUID(),
    name: '',
    notes: '',
    sets: [emptySetRow()],
  };
}

function pad(value: number): string {
  return value.toString().padStart(2, '0');
}

function exerciseRowsFrom(workout: Workout | undefined): ExerciseRow[] {
  if (!workout || workout.exercises.length === 0) return [emptyExerciseRow()];

  return workout.exercises.map((exercise) => ({
    ...exercise,
    key: crypto.randomUUID(),
    sets:
      exercise.sets.length > 0
        ? exercise.sets.map((set) => ({ ...set, key: crypto.randomUUID() }))
        : [emptySetRow()],
  }));
}

interface WorkoutFormProps {
  initialWorkout?: Workout;
  submitLabel: string;
  submittingLabel: string;
  onSubmit: (workout: Workout) => Promise<void>;
}

export function WorkoutForm({
  initialWorkout,
  submitLabel,
  submittingLabel,
  onSubmit,
}: WorkoutFormProps) {
  const initialDuration = durationToHoursMinutes(initialWorkout?.duration ?? '00:00:00');

  const [name, setName] = useState(initialWorkout?.name ?? '');
  const [date, setDate] = useState(
    initialWorkout ? isoToDatetimeLocal(initialWorkout.date) : '',
  );
  const [hours, setHours] = useState(initialDuration.hours);
  const [minutes, setMinutes] = useState(initialDuration.minutes);
  const [description, setDescription] = useState(initialWorkout?.description ?? '');
  const [exercises, setExercises] = useState<ExerciseRow[]>(exerciseRowsFrom(initialWorkout));
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function updateExerciseField(key: string, field: 'name' | 'notes', value: string) {
    setExercises((rows) =>
      rows.map((row) => (row.key === key ? { ...row, [field]: value } : row)),
    );
  }

  function addExerciseRow() {
    setExercises((rows) => [...rows, emptyExerciseRow()]);
  }

  function removeExerciseRow(key: string) {
    setExercises((rows) => rows.filter((row) => row.key !== key));
  }

  function updateSet(
    exerciseKey: string,
    setKey: string,
    patch: Partial<Omit<SetRow, 'key'>>,
  ) {
    setExercises((rows) =>
      rows.map((row) =>
        row.key === exerciseKey
          ? {
              ...row,
              sets: row.sets.map((set) => (set.key === setKey ? { ...set, ...patch } : set)),
            }
          : row,
      ),
    );
  }

  function addSet(exerciseKey: string) {
    setExercises((rows) =>
      rows.map((row) =>
        row.key === exerciseKey
          ? { ...row, sets: [...row.sets, emptySetRow(row.sets[row.sets.length - 1])] }
          : row,
      ),
    );
  }

  function removeSet(exerciseKey: string, setKey: string) {
    setExercises((rows) =>
      rows.map((row) =>
        row.key === exerciseKey
          ? { ...row, sets: row.sets.filter((set) => set.key !== setKey) }
          : row,
      ),
    );
  }

  function exerciseVolume(row: ExerciseRow): number {
    return row.sets
      .filter((set) => !set.isWarmup)
      .reduce((total, set) => total + set.repetitions * set.weight, 0);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);

    if (!date) {
      setError('Please choose a date and time.');
      return;
    }
    if (exercises.length === 0) {
      setError('Add at least one exercise.');
      return;
    }
    if (exercises.some((exercise) => exercise.sets.length === 0)) {
      setError('Every exercise needs at least one set.');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        id: initialWorkout?.id,
        name,
        date: `${date}:00`,
        duration: `${pad(hours)}:${pad(minutes)}:00`,
        description: description || undefined,
        // Order and setNumber are assigned server side from array position,
        // so sending things in display order is enough.
        exercises: exercises.map(({ key: _key, sets, ...exercise }) => ({
          ...exercise,
          sets: sets.map(({ key: _setKey, ...set }) => set),
        })),
      });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to save workout.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="workout-form" onSubmit={handleSubmit}>
      {error && <p className="form-error">{error}</p>}

      <label htmlFor="name">Name</label>
      <input
        id="name"
        type="text"
        value={name}
        onChange={(e) => setName(e.target.value)}
        required
      />

      <label htmlFor="date">Date &amp; time</label>
      <input
        id="date"
        type="datetime-local"
        value={date}
        onChange={(e) => setDate(e.target.value)}
        required
      />

      <label>Duration</label>
      <div className="duration-inputs">
        <input
          type="number"
          min={0}
          value={hours}
          onChange={(e) => setHours(Number(e.target.value))}
          aria-label="Hours"
        />
        <span>hours</span>
        <input
          type="number"
          min={0}
          max={59}
          value={minutes}
          onChange={(e) => setMinutes(Number(e.target.value))}
          aria-label="Minutes"
        />
        <span>minutes</span>
      </div>

      <label htmlFor="description">Description</label>
      <textarea
        id="description"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        rows={3}
      />

      <h2>Exercises</h2>
      <div className="exercise-cards">
        {exercises.map((exercise, exerciseIndex) => (
          <fieldset className="exercise-card" key={exercise.key}>
            <legend className="exercise-card-legend">Exercise {exerciseIndex + 1}</legend>

            <div className="exercise-card-header">
              <input
                type="text"
                placeholder="Exercise name"
                value={exercise.name}
                onChange={(e) => updateExerciseField(exercise.key, 'name', e.target.value)}
                aria-label="Exercise name"
                required
              />
              <input
                type="text"
                placeholder="Notes (optional)"
                value={exercise.notes ?? ''}
                onChange={(e) => updateExerciseField(exercise.key, 'notes', e.target.value)}
                aria-label="Exercise notes"
              />
              <button
                type="button"
                className="link-button remove-row"
                onClick={() => removeExerciseRow(exercise.key)}
                disabled={exercises.length === 1}
                aria-label={`Remove ${exercise.name || 'exercise'}`}
              >
                ✕
              </button>
            </div>

            <div className="set-rows">
              <div className="set-row set-row-header" aria-hidden="true">
                <span>#</span>
                <span>Reps</span>
                <span>Weight (kg)</span>
                <span>RPE</span>
                <span>Warm-up</span>
                <span></span>
              </div>

              {exercise.sets.map((set, setIndex) => (
                <div className="set-row" key={set.key}>
                  <span className="set-number">{setIndex + 1}</span>
                  <input
                    type="number"
                    min={0}
                    value={set.repetitions}
                    onChange={(e) =>
                      updateSet(exercise.key, set.key, { repetitions: Number(e.target.value) })
                    }
                    aria-label={`Set ${setIndex + 1} repetitions`}
                    required
                  />
                  <input
                    type="number"
                    min={0}
                    step="0.5"
                    value={set.weight}
                    onChange={(e) =>
                      updateSet(exercise.key, set.key, { weight: Number(e.target.value) })
                    }
                    aria-label={`Set ${setIndex + 1} weight`}
                    required
                  />
                  <input
                    type="number"
                    min={0}
                    max={10}
                    step="0.5"
                    placeholder="—"
                    value={set.rpe ?? ''}
                    onChange={(e) =>
                      updateSet(exercise.key, set.key, {
                        rpe: e.target.value === '' ? null : Number(e.target.value),
                      })
                    }
                    aria-label={`Set ${setIndex + 1} RPE`}
                  />
                  <input
                    type="checkbox"
                    checked={set.isWarmup}
                    onChange={(e) =>
                      updateSet(exercise.key, set.key, { isWarmup: e.target.checked })
                    }
                    aria-label={`Set ${setIndex + 1} is a warm-up`}
                  />
                  <button
                    type="button"
                    className="link-button remove-row"
                    onClick={() => removeSet(exercise.key, set.key)}
                    disabled={exercise.sets.length === 1}
                    aria-label={`Remove set ${setIndex + 1}`}
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>

            <div className="exercise-card-footer">
              <button
                type="button"
                className="link-button add-set"
                onClick={() => addSet(exercise.key)}
              >
                + Add set
              </button>
              <span className="exercise-volume">
                Volume {formatVolume(exerciseVolume(exercise))}
              </span>
            </div>
          </fieldset>
        ))}
      </div>

      <button type="button" className="button secondary" onClick={addExerciseRow}>
        Add Exercise
      </button>

      <button type="submit" disabled={submitting}>
        {submitting ? submittingLabel : submitLabel}
      </button>
    </form>
  );
}
