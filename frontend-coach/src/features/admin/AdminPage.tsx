import { Navigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '../../shared/api/client';
import { useAuth } from '../../shared/auth/AuthProvider';
import { changePassword } from '../../shared/auth/authApi';
import { Card } from '../../shared/components/Card';
import { StatusPill } from '../../shared/components/StatusPill';

type AdminOverview = {
  totalUsers: number;
  activeUsers: number;
  completedSessions: number;
};

type AdminUserRow = {
  id: string;
  email: string;
  displayName: string;
  role: 'USER' | 'ADMIN';
  enabled: boolean;
  createdAt: string;
  deletedAt?: string;
};

type AdminRecentSession = {
  id: string;
  userId: string;
  templateName: string;
  status: string;
  startedAt: string;
  completedAt?: string;
};

type AdminAuditLog = {
  id: string;
  actorUserId: string;
  targetUserId: string;
  action: string;
  beforeValue?: string;
  afterValue?: string;
  createdAt: string;
};

export function AdminPage() {
  const auth = useAuth();
  const queryClient = useQueryClient();
  const overviewQuery = useQuery({
    queryKey: ['admin', 'overview'],
    queryFn: () => apiRequest<AdminOverview>('/api/v1/admin/overview'),
    enabled: auth.user?.role === 'ADMIN',
  });
  const usersQuery = useQuery({
    queryKey: ['admin', 'users'],
    queryFn: () => apiRequest<AdminUserRow[]>('/api/v1/admin/users'),
    enabled: auth.user?.role === 'ADMIN',
  });
  const sessionsQuery = useQuery({
    queryKey: ['admin', 'sessions', 'recent'],
    queryFn: () => apiRequest<AdminRecentSession[]>('/api/v1/admin/sessions/recent'),
    enabled: auth.user?.role === 'ADMIN',
  });
  const auditQuery = useQuery({
    queryKey: ['admin', 'audit-log'],
    queryFn: () => apiRequest<AdminAuditLog[]>('/api/v1/admin/audit-log'),
    enabled: auth.user?.role === 'ADMIN',
  });
  const updateUser = useMutation({
    mutationFn: (user: AdminUserRow) =>
      apiRequest<AdminUserRow>(`/api/v1/admin/users/${user.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          email: user.email,
          displayName: user.displayName,
          role: user.role,
          enabled: user.enabled,
        }),
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin'] });
    },
  });
  const deleteUser = useMutation({
    mutationFn: (userId: string) =>
      apiRequest<void>(`/api/v1/admin/users/${userId}`, {
        method: 'DELETE',
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin'] });
    },
  });
  const resetPassword = useMutation({
    mutationFn: ({ userId, newPassword }: { userId: string; newPassword: string }) =>
      apiRequest<void>(`/api/v1/admin/users/${userId}/reset-password`, {
        method: 'POST',
        body: JSON.stringify({ newPassword }),
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin'] });
    },
  });
  const changeOwnPassword = useMutation({
    mutationFn: changePassword,
  });

  if (auth.user?.role !== 'ADMIN') {
    return <Navigate to="/today" replace />;
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="section-kicker">Admin</p>
        <h2 className="mt-3 text-3xl font-black text-[var(--text)] sm:text-5xl">Density Coach monitoring</h2>
      </div>

      <Card title="Overview" action={<StatusPill label={overviewQuery.isLoading ? 'Loading' : 'Live'} tone="ready" />}>
        {overviewQuery.data && (
          <div className="grid gap-3 sm:grid-cols-3">
            <Metric label="Total users" value={overviewQuery.data.totalUsers} />
            <Metric label="Active users" value={overviewQuery.data.activeUsers} />
            <Metric label="Completed sessions" value={overviewQuery.data.completedSessions} />
          </div>
        )}
      </Card>

      <Card title="Users" action={<StatusPill label={`${usersQuery.data?.length ?? 0} accounts`} tone="muted" />}>
        <div className="space-y-3">
          {(usersQuery.data ?? []).map((user) => (
            <AdminUserEditor
              key={user.id}
              currentUserId={auth.user?.id}
              isDeleting={deleteUser.isPending}
              isResetting={resetPassword.isPending}
              isSaving={updateUser.isPending}
              onDelete={(userId) => deleteUser.mutate(userId)}
              onResetPassword={(userId, newPassword) => resetPassword.mutate({ userId, newPassword })}
              onSave={(nextUser) => updateUser.mutate(nextUser)}
              user={user}
            />
          ))}
          {usersQuery.isError && <p className="text-sm font-semibold text-rose-700">{usersQuery.error.message}</p>}
          {updateUser.isError && <p className="text-sm font-semibold text-rose-700">{updateUser.error.message}</p>}
          {deleteUser.isError && <p className="text-sm font-semibold text-rose-700">{deleteUser.error.message}</p>}
          {resetPassword.isError && <p className="text-sm font-semibold text-rose-700">{resetPassword.error.message}</p>}
        </div>
      </Card>

      <Card title="Change my password" action={<StatusPill label="Account" tone="muted" />}>
        <form
          className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]"
          onSubmit={(event) => {
            event.preventDefault();
            const form = event.currentTarget;
            const data = new FormData(form);
            changeOwnPassword.mutate(
              {
                currentPassword: String(data.get('currentPassword') ?? ''),
                newPassword: String(data.get('newPassword') ?? ''),
              },
              {
                onSuccess: () => form.reset(),
              },
            );
          }}
        >
          <label className="text-sm font-semibold text-[var(--muted)]">
            Current password
            <input
              className="mt-1 min-h-11 w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 text-sm"
              name="currentPassword"
              required
              type="password"
            />
          </label>
          <label className="text-sm font-semibold text-[var(--muted)]">
            New password
            <input
              className="mt-1 min-h-11 w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 text-sm"
              minLength={8}
              name="newPassword"
              required
              type="password"
            />
          </label>
          <button
            className="min-h-11 self-end rounded-md bg-slate-950 px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
            disabled={changeOwnPassword.isPending}
            type="submit"
          >
            Update
          </button>
        </form>
        {changeOwnPassword.isSuccess && <p className="mt-3 text-sm font-semibold text-teal-700">Password updated.</p>}
        {changeOwnPassword.isError && <p className="mt-3 text-sm font-semibold text-rose-700">{changeOwnPassword.error.message}</p>}
      </Card>

      <Card title="Recent sessions">
        <div className="space-y-2">
          {(sessionsQuery.data ?? []).map((session) => (
            <div key={session.id} className="rounded-md border border-[var(--border)] p-3">
              <p className="font-bold text-[var(--text)]">{session.templateName}</p>
              <p className="text-sm text-[var(--muted)]">{session.status}</p>
            </div>
          ))}
          {sessionsQuery.data?.length === 0 && <p className="text-sm text-[var(--muted)]">No completed sessions yet.</p>}
        </div>
      </Card>

      <Card title="Audit log" action={<StatusPill label={`${auditQuery.data?.length ?? 0} events`} tone="muted" />}>
        <div className="space-y-2">
          {(auditQuery.data ?? []).map((entry) => (
            <div key={entry.id} className="rounded-md border border-[var(--border)] p-3">
              <p className="font-bold text-[var(--text)]">{entry.action.replaceAll('_', ' ')}</p>
              <p className="break-words text-sm text-[var(--muted)]">
                {entry.beforeValue ?? 'empty'} {'->'} {entry.afterValue ?? 'empty'}
              </p>
            </div>
          ))}
          {auditQuery.data?.length === 0 && <p className="text-sm text-[var(--muted)]">No admin changes recorded yet.</p>}
        </div>
      </Card>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-md bg-[var(--subtle)] p-3">
      <p className="text-sm text-[var(--muted)]">{label}</p>
      <p className="text-2xl font-black text-[var(--text)]">{value}</p>
    </div>
  );
}

function AdminUserEditor({
  currentUserId,
  isDeleting,
  isResetting,
  isSaving,
  onDelete,
  onResetPassword,
  onSave,
  user,
}: {
  currentUserId?: string;
  isDeleting: boolean;
  isResetting: boolean;
  isSaving: boolean;
  onDelete: (userId: string) => void;
  onResetPassword: (userId: string, newPassword: string) => void;
  onSave: (user: AdminUserRow) => void;
  user: AdminUserRow;
}) {
  const isSelf = currentUserId === user.id;
  const isDeleted = Boolean(user.deletedAt);
  const disabled = isSaving || isDeleting || isResetting || isDeleted;

  return (
    <form
      className="rounded-lg border border-[var(--border)] bg-[var(--subtle)] p-3"
      onSubmit={(event) => {
        event.preventDefault();
        const form = event.currentTarget;
        const data = new FormData(form);
        onSave({
          ...user,
          email: String(data.get('email') ?? user.email),
          displayName: String(data.get('displayName') ?? user.displayName),
          role: String(data.get('role') ?? user.role) as AdminUserRow['role'],
          enabled: data.get('enabled') === 'true',
        });
      }}
    >
      <div className="grid gap-3 lg:grid-cols-[1fr_1fr_120px_120px]">
        <label className="text-sm font-semibold text-[var(--muted)]">
          Name
          <input
            className="mt-1 min-h-10 w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 text-sm"
            defaultValue={user.displayName}
            name="displayName"
            required
          />
        </label>
        <label className="text-sm font-semibold text-[var(--muted)]">
          Email
          <input
            className="mt-1 min-h-10 w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 text-sm"
            defaultValue={user.email}
            name="email"
            required
            type="email"
          />
        </label>
        <label className="text-sm font-semibold text-[var(--muted)]">
          Role
          <select
            className="mt-1 min-h-10 w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 text-sm"
            defaultValue={user.role}
            disabled={isSelf}
            name="role"
          >
            <option value="USER">USER</option>
            <option value="ADMIN">ADMIN</option>
          </select>
        </label>
        <label className="text-sm font-semibold text-[var(--muted)]">
          Access
          <select
            className="mt-1 min-h-10 w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 text-sm"
            defaultValue={String(user.enabled)}
            disabled={isSelf}
            name="enabled"
          >
            <option value="true">Enabled</option>
            <option value="false">Disabled</option>
          </select>
        </label>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-semibold text-[var(--muted)]">
          {user.role} / {user.enabled ? 'enabled' : 'disabled'}
          {isSelf ? ' / current account' : ''}
        </p>
        <div className="flex gap-2">
          <button
            className="min-h-10 rounded-md bg-slate-950 px-3 py-2 text-sm font-bold text-white disabled:opacity-50"
            disabled={disabled}
            type="submit"
          >
            Save
          </button>
          <button
            className="min-h-10 rounded-md border border-rose-200 bg-[var(--surface)] px-3 py-2 text-sm font-bold text-rose-700 disabled:opacity-50"
            disabled={disabled || isSelf}
            onClick={() => onDelete(user.id)}
            type="button"
          >
            {isDeleted ? 'Deleted' : 'Delete'}
          </button>
        </div>
      </div>
      <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_auto]">
        <input
          className="min-h-10 rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 text-sm"
          minLength={8}
          name={`reset-${user.id}`}
          placeholder="New password for reset"
          type="password"
          disabled={disabled}
        />
        <button
          className="min-h-10 rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm font-bold text-[var(--text)] disabled:opacity-50"
          disabled={disabled}
          onClick={(event) => {
            const form = event.currentTarget.form;
            const input = form?.elements.namedItem(`reset-${user.id}`) as HTMLInputElement | null;
            if (input?.value) {
              onResetPassword(user.id, input.value);
              input.value = '';
            }
          }}
          type="button"
        >
          Reset password
        </button>
      </div>
      {isDeleted && <p className="mt-2 text-xs font-semibold text-rose-700">Soft-deleted account. Training history is retained.</p>}
    </form>
  );
}
