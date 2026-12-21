export type Workout = {
  id: number;
  user_id: number;
  name: string;
  performed_at: Date;
};

export type Exercise = {
  id: number;
  user_id: number;
  name: string;
  target_muscle: string;
  created_at?: Date;
};

export type WorkoutSet = {
  id: number;
  workout_id: number;
  exercise_id: number;
  set_number: number;
  weight: number;
  reps: number;
  rpe?: number;
  created_at?: Date;
};

export type User = {
  username: string;
  email: string;
  id: number;
  password: string;
  created_at: Date;
  last_login?: Date;
};

export type Message = {
  message: string;
};
