alter table workout_template add column routine_revision_id varchar(80);
alter table workout_template add column version bigint not null default 0;
alter table template_exercise add column entry_id varchar(120);
alter table template_exercise add column set_plans text;
alter table template_exercise add column group_id varchar(120);
alter table template_exercise add column group_rest_seconds integer;
alter table training_sessions add column routine_revision_id varchar(80);
alter table training_sessions add column schedule_occurrence_id varchar(160);
alter table planned_set add column set_key varchar(120);
alter table planned_set add column target_rir integer;
alter table planned_set add column group_id varchar(120);
alter table planned_set add column group_rest_seconds integer;
create table routine_revision (
  id varchar(80) primary key,
  template_id varchar(255) not null references workout_template(id),
  owner_id uuid references app_user(id),
  snapshot_json text not null,
  created_at timestamp with time zone not null
);
create index idx_revision_template on routine_revision(template_id);
