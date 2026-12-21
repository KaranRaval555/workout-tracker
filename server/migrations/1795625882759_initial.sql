-- Up Migration

-- Add user_id to workouts table
ALTER TABLE workouts ADD COLUMN IF NOT EXISTS user_id INTEGER REFERENCES users(id);

-- Create workout_sets table
CREATE TABLE IF NOT EXISTS workout_sets (
    id SERIAL PRIMARY KEY,
    workout_id INTEGER REFERENCES workouts(id) ON DELETE CASCADE,
    exercise_id INTEGER REFERENCES exercises(id) ON DELETE CASCADE,
    set_number INTEGER NOT NULL,
    weight DECIMAL(5,2) NOT NULL,
    reps INTEGER NOT NULL,
    rpe DECIMAL(3,1),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_workouts_user_id ON workouts(user_id);
CREATE INDEX IF NOT EXISTS idx_workout_sets_workout_id ON workout_sets(workout_id);

-- Down Migration

DROP INDEX IF EXISTS idx_workout_sets_workout_id;
DROP INDEX IF EXISTS idx_workouts_user_id;
DROP TABLE IF EXISTS workout_sets;
ALTER TABLE workouts DROP COLUMN IF EXISTS user_id;
