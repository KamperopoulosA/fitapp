alter table workout_template add column if not exists custom_template boolean not null default false;

alter table template_exercise add column if not exists exercise_family varchar(255);
alter table template_exercise add column if not exists variation_name varchar(255);
alter table template_exercise add column if not exists variation_rank integer not null default 0;
alter table template_exercise add column if not exists default_load_kg double precision;
alter table template_exercise add column if not exists benchmark_eligible boolean not null default false;

alter table training_sessions add column if not exists energy varchar(255);

alter table planned_set add column if not exists exercise_family varchar(255);
alter table planned_set add column if not exists variation_name varchar(255);
alter table planned_set add column if not exists variation_rank integer not null default 0;
alter table planned_set add column if not exists default_load_kg double precision;
alter table planned_set add column if not exists benchmark_eligible boolean not null default false;

alter table set_log add column if not exists load_kg double precision;
alter table set_log add column if not exists variation_name varchar(255);
alter table set_log add column if not exists used_bodyweight_fallback boolean not null default false;

create table if not exists exercise_variation (
  id uuid primary key,
  exercise_family varchar(255) not null,
  name varchar(255) not null,
  difficulty_rank integer not null,
  default_progression_profile varchar(255) not null
);

update template_exercise set exercise_family = 'Push-Up', variation_name = 'Ring Push-Up', variation_rank = 4 where id = '11111111-1111-1111-1111-111111111111';
update template_exercise set exercise_family = 'Pike Push-Up', variation_name = 'Pike Push-Up', variation_rank = 2 where id = '11111111-1111-1111-1111-111111111112';
update template_exercise set name = 'Weighted Dip', exercise_family = 'Dip', variation_name = 'Weighted Dip', variation_rank = 3, default_load_kg = 20, benchmark_eligible = true where id = '22222222-2222-2222-2222-222222222221';
update template_exercise set exercise_family = 'Planche Lean', variation_name = 'Pseudo Planche Lean', variation_rank = 2 where id = '22222222-2222-2222-2222-222222222222';
update template_exercise set exercise_family = 'Pull-Up', variation_name = 'Pull-Up', variation_rank = 2 where id = '33333333-3333-3333-3333-333333333331';
update template_exercise set exercise_family = 'Row', variation_name = 'Ring Row', variation_rank = 2 where id = '33333333-3333-3333-3333-333333333332';
update template_exercise set exercise_family = 'Pull-Up', variation_name = 'Chin-Up', variation_rank = 1 where id = '44444444-4444-4444-4444-444444444441';
update template_exercise set exercise_family = 'Scap Pull', variation_name = 'Scap Pull', variation_rank = 1 where id = '44444444-4444-4444-4444-444444444442';
update template_exercise set exercise_family = 'Split Squat', variation_name = 'Split Squat', variation_rank = 1 where id = '55555555-5555-5555-5555-555555555551';
update template_exercise set exercise_family = 'Nordic Curl', variation_name = 'Nordic Curl Negative', variation_rank = 1 where id = '55555555-5555-5555-5555-555555555552';

insert into exercise_variation (id, exercise_family, name, difficulty_rank, default_progression_profile) values
  ('aaaaaaaa-1111-1111-1111-111111111111', 'Push-Up', 'Incline Push-Up', 1, 'GENERAL'),
  ('aaaaaaaa-1111-1111-1111-111111111112', 'Push-Up', 'Push-Up', 2, 'GENERAL'),
  ('aaaaaaaa-1111-1111-1111-111111111113', 'Push-Up', 'Decline Push-Up', 3, 'GENERAL'),
  ('aaaaaaaa-1111-1111-1111-111111111114', 'Push-Up', 'Ring Push-Up', 4, 'GENERAL'),
  ('aaaaaaaa-1111-1111-1111-111111111115', 'Push-Up', 'Pseudo Push-Up', 5, 'GENERAL'),
  ('aaaaaaaa-1111-1111-1111-111111111116', 'Push-Up', 'Weighted Push-Up', 6, 'GENERAL'),
  ('bbbbbbbb-1111-1111-1111-111111111111', 'Row', 'Incline Row', 1, 'GENERAL'),
  ('bbbbbbbb-1111-1111-1111-111111111112', 'Row', 'Ring Row', 2, 'GENERAL'),
  ('bbbbbbbb-1111-1111-1111-111111111113', 'Row', 'Feet-Elevated Ring Row', 3, 'GENERAL'),
  ('cccccccc-1111-1111-1111-111111111111', 'Pike Push-Up', 'Pike Push-Up', 1, 'GENERAL'),
  ('cccccccc-1111-1111-1111-111111111112', 'Pike Push-Up', 'Deficit Pike Push-Up', 2, 'GENERAL'),
  ('dddddddd-1111-1111-1111-111111111111', 'Dip', 'Bodyweight Dip', 1, 'DIPS'),
  ('dddddddd-1111-1111-1111-111111111112', 'Dip', 'Tempo Dip', 2, 'DIPS'),
  ('dddddddd-1111-1111-1111-111111111113', 'Dip', 'Weighted Dip', 3, 'DIPS'),
  ('eeeeeeee-1111-1111-1111-111111111111', 'Pull-Up', 'Chin-Up', 1, 'PULL_UPS'),
  ('eeeeeeee-1111-1111-1111-111111111112', 'Pull-Up', 'Pull-Up', 2, 'PULL_UPS'),
  ('eeeeeeee-1111-1111-1111-111111111113', 'Pull-Up', 'Weighted Pull-Up', 3, 'PULL_UPS'),
  ('ffffffff-1111-1111-1111-111111111111', 'Split Squat', 'Split Squat', 1, 'SPLIT_SQUATS'),
  ('ffffffff-1111-1111-1111-111111111112', 'Split Squat', 'Loaded Split Squat', 2, 'SPLIT_SQUATS')
on conflict (id) do nothing;
