alter table workout_template
  add column if not exists session_intent varchar(255) not null default 'NORMAL';

alter table training_sessions
  add column if not exists session_intent varchar(255) not null default 'NORMAL';

create table if not exists progression_snapshot (
  id uuid primary key,
  session_id uuid not null references training_sessions(id) on delete cascade,
  template_id varchar(255) not null,
  exercise_id varchar(255),
  previous_target_text varchar(2048) not null,
  completed_result_text varchar(2048) not null,
  completed_sets bigint not null,
  failed_sets bigint not null,
  skipped_sets bigint not null,
  rpe integer,
  joint_stress varchar(255),
  energy varchar(255),
  total_volume integer not null,
  volume_delta integer,
  classification varchar(255) not null,
  decision varchar(255) not null,
  reason varchar(2048) not null,
  ruleset_version varchar(255) not null,
  created_at timestamp(6) with time zone not null
);

create index if not exists idx_progression_snapshot_session on progression_snapshot(session_id);
create index if not exists idx_progression_snapshot_session_exercise on progression_snapshot(session_id, exercise_id);

create table if not exists benchmark_event (
  id uuid primary key,
  user_id uuid references app_user(id),
  session_id uuid not null references training_sessions(id) on delete cascade,
  exercise_id varchar(255) not null,
  exercise_name varchar(255) not null,
  movement_family varchar(255) not null,
  benchmark_type varchar(255) not null,
  target_text varchar(2048) not null,
  result_text varchar(2048) not null,
  recorded_at timestamp(6) with time zone not null,
  cooldown_until timestamp(6) with time zone not null
);

create index if not exists idx_benchmark_event_user_family_recorded on benchmark_event(user_id, movement_family, recorded_at desc);

update workout_template set session_intent = 'NORMAL' where session_intent is null;
update training_sessions set session_intent = 'NORMAL' where session_intent is null;
