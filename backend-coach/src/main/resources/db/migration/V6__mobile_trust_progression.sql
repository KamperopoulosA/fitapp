alter table workout_template
  add column if not exists progression_mode varchar(255) not null default 'VOLUME_FIRST';

alter table training_sessions
  add column if not exists progression_mode varchar(255) not null default 'VOLUME_FIRST';

alter table next_target
  add column if not exists reason varchar(2048),
  add column if not exists why_this_target varchar(2048),
  add column if not exists benchmark_cooldown_days integer;

alter table next_target_item
  add column if not exists reason varchar(2048),
  add column if not exists why_this_target varchar(2048),
  add column if not exists benchmark_cooldown_days integer;

update workout_template set progression_mode = 'REPS_FIRST' where id = 'push-a';
update workout_template set progression_mode = 'LOAD_FIRST' where id = 'push-b';
update workout_template set progression_mode = 'VOLUME_FIRST' where id in ('pull-a', 'pull-b', 'legs-a');
update next_target set reason = explanation where reason is null;
update next_target set why_this_target = explanation where why_this_target is null;
update next_target_item set reason = explanation where reason is null;
update next_target_item set why_this_target = explanation where why_this_target is null;
