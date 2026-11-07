import { useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { LogOut } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import type { SessionDto } from '../../../shared/api/dtos';
import { Sheet } from '../../../shared/components/Sheet';
import { syncOfflineQueue } from '../../../shared/offline/syncOfflineQueue';
import { saveStrengthAction } from '../../strength/api';

export function QuitWorkout({ session, disabled, onOpen }: {
  session: SessionDto;
  disabled?: boolean;
  onOpen?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const lock = useRef(false);
  const client = useQueryClient();
  const navigate = useNavigate();

  async function cancel() {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError('');
    const cancelled: SessionDto = { ...session, status: 'CANCELLED' };
    try {
      await saveStrengthAction(cancelled, 'CANCEL_SESSION', {});
    } catch {
      lock.current = false;
      setBusy(false);
      setError('Cancellation could not be saved. Your workout is still active. Try again.');
      return;
    }
    const keys = [['sessions', session.id], ['sessions', 'active'], ['strength-session', session.id], ['local-active-sessions']];
    await Promise.all(keys.map(queryKey => client.cancelQueries({ queryKey, exact: true })));
    client.setQueryData(['sessions', session.id], cancelled);
    client.setQueryData(['strength-session', session.id], cancelled);
    client.setQueryData<SessionDto | null>(['sessions', 'active'], current => current?.id === session.id ? null : current);
    client.setQueryData<SessionDto[]>(['local-active-sessions'], current => current?.map(item => item.id === session.id ? cancelled : item));
    void client.invalidateQueries({ queryKey: ['local-active-sessions'] });
    navigate('/today', { replace: true });
    void syncOfflineQueue();
  }

  return <>
    <button className="icon-button" type="button" title="Quit workout" aria-label="Quit workout"
      disabled={disabled} onClick={() => { setError(''); onOpen?.(); setOpen(true); }}>
      <LogOut size={20} aria-hidden="true" />
    </button>
    {open && <Sheet title="Quit workout?" onClose={() => { if (!lock.current) setOpen(false); }}>
      <div className="space-y-3">
        <p>Leave now and resume later, or cancel this workout. Cancelled workouts do not count towards your progress.</p>
        {error && <p role="alert" className="error-notice">{error}</p>}
        <div className="flex flex-wrap gap-2">
          <button className="secondary-button" type="button" disabled={busy} onClick={() => navigate('/today')}>Leave and resume later</button>
          <button className="secondary-button !border-[var(--danger)] !text-[var(--danger)]" type="button" disabled={busy} onClick={() => void cancel()}>
            {busy ? 'Cancelling...' : 'Cancel workout'}
          </button>
        </div>
      </div>
    </Sheet>}
  </>;
}
