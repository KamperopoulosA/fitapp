alter table app_user add column if not exists deleted_at timestamp(6) with time zone;
alter table app_user add column if not exists deleted_by_user_id uuid references app_user(id);

create table if not exists admin_audit_log (
  id uuid primary key,
  actor_user_id uuid,
  target_user_id uuid,
  action varchar(255) not null,
  before_value varchar(1024),
  after_value varchar(1024),
  created_at timestamp(6) with time zone not null
);

create index if not exists idx_admin_audit_log_created_at on admin_audit_log(created_at desc);
create index if not exists idx_admin_audit_log_target_user on admin_audit_log(target_user_id);
