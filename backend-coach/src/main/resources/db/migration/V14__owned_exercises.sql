alter table exercise_catalog add column owner_id uuid references app_user(id);
alter table exercise_catalog add column archived boolean not null default false;
alter table exercise_catalog add column version bigint not null default 0;
create index idx_exercise_catalog_owner on exercise_catalog(owner_id);
alter table next_target_item add column set_plans text;
