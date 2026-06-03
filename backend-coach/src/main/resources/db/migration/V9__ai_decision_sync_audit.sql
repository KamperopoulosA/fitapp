alter table next_target
  add column if not exists decision_source varchar(255) not null default 'DETERMINISTIC';

alter table ai_progression_advice
  add column if not exists decision_source varchar(255) not null default 'DETERMINISTIC';

create table if not exists sync_mutation_audit (
  id uuid primary key,
  user_id uuid not null references app_user(id) on delete cascade,
  client_mutation_id varchar(255) not null,
  operation varchar(255) not null,
  status varchar(255) not null,
  server_entity_id varchar(255),
  response_json varchar(4096),
  error varchar(2048),
  created_at timestamp(6) with time zone not null,
  updated_at timestamp(6) with time zone not null
);

create unique index if not exists idx_sync_mutation_user_client_id
  on sync_mutation_audit(user_id, client_mutation_id);

create index if not exists idx_sync_mutation_user_updated
  on sync_mutation_audit(user_id, updated_at desc);
