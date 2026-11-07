create table training_workspace (
  user_id uuid primary key references app_user(id),
  settings_json text not null,
  version bigint not null default 0
);
