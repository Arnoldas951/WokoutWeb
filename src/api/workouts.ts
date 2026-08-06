import { apiRequest } from './client';
import type { Workout } from '../types/workout';

export function getWorkouts(): Promise<Workout[]> {
  return apiRequest<Workout[]>('/api/workout');
}

export function getWorkout(id: number | string): Promise<Workout> {
  return apiRequest<Workout>(`/api/workout/${id}`);
}

export function createWorkout(workout: Workout): Promise<Workout> {
  return apiRequest<Workout>('/api/workout', {
    method: 'POST',
    body: workout,
  });
}

export function updateWorkout(id: number | string, workout: Workout): Promise<void> {
  return apiRequest<void>(`/api/workout/${id}`, {
    method: 'PUT',
    body: workout,
  });
}

export function deleteWorkout(id: number | string): Promise<void> {
  return apiRequest<void>(`/api/workout/${id}`, {
    method: 'DELETE',
  });
}

export interface WorkoutChanges {
  changed: Workout[];
  /** publicIds of workouts deleted since the watermark. */
  deleted: string[];
  /** Pass this back as `since` on the next call. */
  syncedAt: string;
}

/**
 * Everything created, updated or deleted since a server-issued watermark.
 * Omit `since` for a full sync. Store `syncedAt` from the response, not a
 * locally computed time — the server's clock is the only one that counts.
 */
export function getWorkoutChanges(since?: string): Promise<WorkoutChanges> {
  const query = since ? `?since=${encodeURIComponent(since)}` : '';
  return apiRequest<WorkoutChanges>(`/api/workout/changes${query}`);
}
