export interface ExerciseSet {
  id?: number;
  /** 1-based position within the exercise. The API renumbers this from array order. */
  setNumber?: number;
  repetitions: number;
  /** Kilograms. 0 for bodyweight movements. */
  weight: number;
  /** Rate of perceived exertion, 0-10. Null when not recorded. */
  rpe?: number | null;
  isWarmup: boolean;
  notes?: string | null;
}

export interface Exercise {
  id?: number;
  name: string;
  /** 1-based position within the workout. The API renumbers this from array order. */
  order?: number;
  notes?: string | null;
  sets: ExerciseSet[];
  /** Server-computed: sum of reps x weight over working sets. Read only. */
  totalVolume?: number;
}

export interface Workout {
  id?: number;
  /**
   * Sync identity. Generate one client-side (crypto.randomUUID()) when creating
   * a workout offline: posting the same publicId twice updates rather than
   * duplicating, which is what makes a retrying sync queue safe.
   * Omit it and the server assigns one.
   */
  publicId?: string;
  /** Server-stamped. Pass the newest value back as the `since` watermark. */
  updatedAt?: string;
  name: string;
  date: string;
  duration: string;
  description?: string;
  exercises: Exercise[];
  /** Server-computed. Read only. */
  totalVolume?: number;
  /** Server-computed: working sets only. Read only. */
  totalSets?: number;
}
