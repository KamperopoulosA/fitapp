create table workout_template (
  id varchar(255) primary key,
  name varchar(255) not null,
  category varchar(255) not null,
  focus varchar(255) not null,
  interval_type varchar(255) not null,
  estimated_duration_minutes integer not null,
  work_seconds integer not null,
  rest_seconds integer not null,
  display_order integer not null,
  enabled boolean not null
);

create table template_exercise (
  id uuid primary key,
  template_id varchar(255) not null references workout_template(id),
  name varchar(255) not null,
  display_order integer not null,
  sets integer not null,
  target_value integer not null,
  target_unit varchar(255) not null,
  interval_label varchar(255) not null,
  progression_profile varchar(255) not null
);

create table training_sessions (
  id uuid primary key,
  template_id varchar(255) not null,
  template_name varchar(255) not null,
  interval_type varchar(255) not null,
  status varchar(255) not null,
  started_at timestamp(6) with time zone not null,
  completed_at timestamp(6) with time zone,
  rpe integer,
  joint_stress varchar(255),
  difficulty varchar(255),
  notes varchar(1024)
);

create table planned_set (
  id uuid primary key,
  session_id uuid not null references training_sessions(id) on delete cascade,
  exercise_id varchar(255) not null,
  exercise_name varchar(255) not null,
  session_order integer not null,
  set_number integer not null,
  target_value integer not null,
  target_unit varchar(255) not null,
  progression_profile varchar(255) not null
);

create table set_log (
  id uuid primary key,
  session_id uuid not null references training_sessions(id) on delete cascade,
  planned_set_id uuid not null references planned_set(id),
  completed_reps integer not null,
  status varchar(255) not null,
  logged_at timestamp(6) with time zone not null
);

create table next_target (
  id uuid primary key,
  template_id varchar(255) not null,
  template_name varchar(255) not null,
  exercise_id varchar(255) not null,
  exercise_name varchar(255) not null,
  classification varchar(255) not null,
  decision varchar(255) not null,
  target_text varchar(255) not null,
  progression_lever varchar(255) not null,
  explanation varchar(1024) not null,
  safety_note varchar(1024),
  confidence double precision not null,
  generated_from_session_id uuid not null,
  created_at timestamp(6) with time zone not null
);

create index idx_training_sessions_status_started_at on training_sessions(status, started_at desc);
create index idx_next_target_created_at on next_target(created_at desc);
create index idx_next_target_template_created_at on next_target(template_id, created_at desc);
create unique index idx_next_target_session on next_target(generated_from_session_id);

insert into workout_template (id, name, category, focus, interval_type, estimated_duration_minutes, work_seconds, rest_seconds, display_order, enabled) values
  ('push-a', 'Push A', 'PUSH', 'Horizontal push volume', 'EMOM', 20, 45, 15, 1, true),
  ('push-b', 'Push B', 'PUSH', 'Dips and shoulder strength', 'DENSITY', 18, 60, 30, 2, true),
  ('pull-a', 'Pull A', 'PULL', 'Pull-up density', 'EMOM', 20, 45, 15, 3, true),
  ('pull-b', 'Pull B', 'PULL', 'Chin-up strength and scap control', 'DENSITY', 16, 60, 30, 4, true),
  ('legs-a', 'Legs A', 'LEGS', 'Single-leg strength and hamstrings', 'EMOM', 24, 45, 15, 5, true);

insert into template_exercise (id, template_id, name, display_order, sets, target_value, target_unit, interval_label, progression_profile) values
  ('11111111-1111-1111-1111-111111111111', 'push-a', 'Ring Push-Up', 1, 10, 8, 'REPS', 'Every minute', 'GENERAL'),
  ('11111111-1111-1111-1111-111111111112', 'push-a', 'Pike Push-Up', 2, 10, 5, 'REPS', 'Every minute', 'GENERAL'),
  ('22222222-2222-2222-2222-222222222221', 'push-b', 'Dip', 1, 8, 5, 'REPS', 'Every 90 seconds', 'DIPS'),
  ('22222222-2222-2222-2222-222222222222', 'push-b', 'Pseudo Planche Lean', 2, 4, 20, 'SECONDS', 'Hold', 'GENERAL'),
  ('33333333-3333-3333-3333-333333333331', 'pull-a', 'Pull-Up', 1, 10, 4, 'REPS', 'Every minute', 'PULL_UPS'),
  ('33333333-3333-3333-3333-333333333332', 'pull-a', 'Ring Row', 2, 10, 8, 'REPS', 'Every minute', 'GENERAL'),
  ('44444444-4444-4444-4444-444444444441', 'pull-b', 'Chin-Up', 1, 8, 5, 'REPS', 'Every 90 seconds', 'PULL_UPS'),
  ('44444444-4444-4444-4444-444444444442', 'pull-b', 'Scap Pull', 2, 6, 6, 'REPS', 'Every minute', 'GENERAL'),
  ('55555555-5555-5555-5555-555555555551', 'legs-a', 'Split Squat', 1, 12, 8, 'REPS', 'Every minute', 'SPLIT_SQUATS'),
  ('55555555-5555-5555-5555-555555555552', 'legs-a', 'Nordic Curl Negative', 2, 6, 3, 'REPS', 'Every 2 minutes', 'GENERAL');
