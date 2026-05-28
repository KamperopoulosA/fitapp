alter table workout_template
  add column if not exists routine_folder varchar(255) not null default 'Strength',
  add column if not exists tags varchar(1024) not null default '',
  add column if not exists level varchar(255) not null default 'INTERMEDIATE',
  add column if not exists equipment varchar(1024) not null default 'rings,pull-up bar';

create table if not exists exercise_catalog (
  id varchar(255) primary key,
  name varchar(255) not null,
  movement_family varchar(255) not null,
  primary_muscles varchar(1024) not null,
  equipment varchar(1024) not null,
  modality varchar(255) not null,
  difficulty varchar(255) not null,
  skill_track_id varchar(255),
  skill_track_name varchar(255),
  skill_progression_order integer not null default 0,
  instructions varchar(2048) not null,
  bodyweight_capable boolean not null default true,
  load_capable boolean not null default false,
  template_hint varchar(1024) not null default ''
);

create index if not exists idx_exercise_catalog_family_order on exercise_catalog(movement_family, skill_progression_order, name);
create index if not exists idx_exercise_catalog_skill_track on exercise_catalog(skill_track_id, skill_progression_order);

create table if not exists training_profile (
  id uuid primary key,
  user_id uuid not null references app_user(id) on delete cascade,
  goal varchar(255) not null,
  experience_level varchar(255) not null,
  training_days_per_week integer not null,
  preferred_session_minutes integer not null,
  equipment varchar(1024) not null,
  constraint_notes varchar(1024) not null,
  progression_aggressiveness varchar(255) not null,
  updated_at timestamp(6) with time zone not null
);

create unique index if not exists idx_training_profile_user on training_profile(user_id);

create table if not exists ai_progression_advice (
  id uuid primary key,
  user_id uuid not null references app_user(id) on delete cascade,
  session_id uuid not null references training_sessions(id) on delete cascade,
  next_target_id uuid not null references next_target(id) on delete cascade,
  provider varchar(255) not null,
  model varchar(255) not null,
  context_hash varchar(255) not null,
  status varchar(255) not null,
  summary varchar(2048) not null,
  personalized_explanation varchar(2048) not null,
  coaching_cues varchar(2048) not null,
  risk_flags varchar(2048) not null,
  suggested_adjustment varchar(1024),
  accepted_adjustment boolean not null default false,
  confidence double precision not null,
  latency_ms bigint not null,
  error varchar(2048),
  created_at timestamp(6) with time zone not null
);

create index if not exists idx_ai_advice_user_created on ai_progression_advice(user_id, created_at desc);
create index if not exists idx_ai_advice_user_session on ai_progression_advice(user_id, session_id, created_at desc);

update workout_template
   set routine_folder = 'Push / Pull / Legs',
       tags = 'density,strength-endurance,push',
       level = 'INTERMEDIATE',
       equipment = 'rings,parallel bars'
 where id in ('push-a', 'push-b');

update workout_template
   set routine_folder = 'Push / Pull / Legs',
       tags = 'density,strength-endurance,pull',
       level = 'INTERMEDIATE',
       equipment = 'rings,pull-up bar'
 where id in ('pull-a', 'pull-b');

update workout_template
   set routine_folder = 'Push / Pull / Legs',
       tags = 'density,single-leg,posterior-chain',
       level = 'BEGINNER',
       equipment = 'bodyweight,bench'
 where id = 'legs-a';

insert into exercise_catalog (
  id, name, movement_family, primary_muscles, equipment, modality, difficulty,
  skill_track_id, skill_track_name, skill_progression_order, instructions,
  bodyweight_capable, load_capable, template_hint
) values
  ('incline-push-up', 'Incline Push-Up', 'Push-Up', 'chest,triceps,shoulders', 'bench,bar', 'BODYWEIGHT', 'BEGINNER', 'push-up-track', 'Push-Up Strength', 1, 'Keep a straight body line and use a height that lets every rep finish cleanly.', true, false, 'Use as a deload or entry progression.'),
  ('ring-push-up', 'Ring Push-Up', 'Push-Up', 'chest,triceps,shoulders,core', 'rings', 'BODYWEIGHT', 'INTERMEDIATE', 'push-up-track', 'Push-Up Strength', 4, 'Keep rings quiet, ribs down, and finish each rep before adding volume.', true, false, 'Seeded in Push A.'),
  ('weighted-dip', 'Weighted Dip', 'Dip', 'chest,triceps,shoulders', 'parallel bars,dip belt', 'WEIGHTED', 'ADVANCED', 'dip-track', 'Dip Strength', 3, 'Use load only when reps stay smooth and shoulder stress is low.', true, true, 'Seeded in Push B.'),
  ('pull-up', 'Pull-Up', 'Pull-Up', 'lats,biceps,upper back', 'pull-up bar,rings', 'BODYWEIGHT', 'INTERMEDIATE', 'pull-up-track', 'Pull-Up Strength', 2, 'Start from control, finish chin over bar, and avoid grinding early sets.', true, true, 'Seeded in Pull A.'),
  ('chin-up', 'Chin-Up', 'Pull-Up', 'lats,biceps,upper back', 'pull-up bar,rings', 'BODYWEIGHT', 'BEGINNER', 'pull-up-track', 'Pull-Up Strength', 1, 'Use a strong hollow body and clean bottom position.', true, true, 'Seeded in Pull B.'),
  ('ring-row', 'Ring Row', 'Row', 'upper back,biceps,rear delts', 'rings', 'BODYWEIGHT', 'BEGINNER', 'row-track', 'Row Strength', 2, 'Move the feet to scale intensity and keep the torso rigid.', true, false, 'Good accessory for pull density.'),
  ('pike-push-up', 'Pike Push-Up', 'Vertical Push', 'shoulders,triceps,upper chest', 'bodyweight', 'BODYWEIGHT', 'INTERMEDIATE', 'handstand-track', 'Handstand Push Strength', 1, 'Stack hips over shoulders and keep every rep pain-free.', true, false, 'Seeded in Push A.'),
  ('wall-handstand-hold', 'Wall Handstand Hold', 'Vertical Push', 'shoulders,triceps,core', 'wall', 'SKILL', 'INTERMEDIATE', 'handstand-track', 'Handstand Push Strength', 2, 'Accumulate quality time with calm breathing and locked elbows.', true, false, 'Use for skill density blocks.'),
  ('split-squat', 'Split Squat', 'Single-Leg Squat', 'quads,glutes,adductors', 'bodyweight,dumbbell', 'BODYWEIGHT', 'BEGINNER', 'single-leg-track', 'Single-Leg Strength', 1, 'Keep front foot planted and control the bottom range.', true, true, 'Seeded in Legs A.'),
  ('nordic-curl-negative', 'Nordic Curl Negative', 'Knee Flexion', 'hamstrings,glutes', 'anchor,partner', 'BODYWEIGHT', 'ADVANCED', 'posterior-chain-track', 'Posterior Chain Strength', 2, 'Use slow negatives and stop before hamstring quality collapses.', true, false, 'Seeded in Legs A.'),
  ('tabata-squat', 'Tabata Air Squat', 'Conditioning', 'quads,glutes,calves', 'bodyweight', 'INTERVAL', 'BEGINNER', 'conditioning-track', 'Density Conditioning', 1, 'Keep reps crisp; the score is quality intervals, not collapse.', true, false, 'Use for short offline finishers.'),
  ('hollow-body-hold', 'Hollow Body Hold', 'Core', 'abs,hip flexors', 'bodyweight', 'SKILL', 'BEGINNER', 'core-track', 'Core Control', 1, 'Scale by bending knees while keeping the low back connected.', true, false, 'Pairs well with skill days.')
on conflict (id) do update set
  name = excluded.name,
  movement_family = excluded.movement_family,
  primary_muscles = excluded.primary_muscles,
  equipment = excluded.equipment,
  modality = excluded.modality,
  difficulty = excluded.difficulty,
  skill_track_id = excluded.skill_track_id,
  skill_track_name = excluded.skill_track_name,
  skill_progression_order = excluded.skill_progression_order,
  instructions = excluded.instructions,
  bodyweight_capable = excluded.bodyweight_capable,
  load_capable = excluded.load_capable,
  template_hint = excluded.template_hint;
