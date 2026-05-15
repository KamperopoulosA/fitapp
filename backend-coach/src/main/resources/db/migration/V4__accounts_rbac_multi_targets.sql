create table if not exists app_user (
  id uuid primary key,
  email varchar(255) not null unique,
  password_hash varchar(255) not null,
  display_name varchar(255) not null,
  role varchar(255) not null,
  enabled boolean not null,
  created_at timestamp(6) with time zone not null
);

alter table workout_template add column if not exists owner_user_id uuid references app_user(id);
alter table training_sessions add column if not exists user_id uuid references app_user(id);
alter table next_target add column if not exists user_id uuid references app_user(id);

create table if not exists next_target_item (
  id uuid primary key,
  next_target_id uuid not null references next_target(id) on delete cascade,
  exercise_id varchar(255) not null,
  exercise_name varchar(255) not null,
  classification varchar(255) not null,
  decision varchar(255) not null,
  target_text varchar(255) not null,
  progression_lever varchar(255) not null,
  explanation varchar(1024) not null,
  safety_note varchar(1024),
  confidence double precision not null,
  display_order integer not null
);

create index if not exists idx_training_sessions_user_status_started_at on training_sessions(user_id, status, started_at desc);
create index if not exists idx_next_target_user_created_at on next_target(user_id, created_at desc);
create index if not exists idx_next_target_item_target on next_target_item(next_target_id, display_order);
