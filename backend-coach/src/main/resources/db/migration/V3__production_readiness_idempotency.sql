alter table training_sessions add column if not exists client_request_id varchar(255);
alter table set_log add column if not exists client_request_id varchar(255);

create unique index if not exists idx_training_sessions_client_request_id
  on training_sessions(client_request_id)
  where client_request_id is not null;

create unique index if not exists idx_set_log_client_request_id
  on set_log(client_request_id)
  where client_request_id is not null;
