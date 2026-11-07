create table schedule_revision (
 id uuid primary key, user_id uuid not null references app_user(id), effective_from date not null,
 created_at timestamp with time zone not null, settings_json text not null
);
create index idx_schedule_revision_owner on schedule_revision(user_id, created_at);
create table schedule_occurrence (
 id varchar(160) primary key, user_id uuid not null references app_user(id), workout_date date not null,
 timezone varchar(100) not null, template_id varchar(255), skipped boolean not null default false
);
create index idx_schedule_occurrence_owner on schedule_occurrence(user_id, workout_date);
