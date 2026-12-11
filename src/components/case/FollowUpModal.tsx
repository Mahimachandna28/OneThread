import { useEffect, useState } from 'react';
import { CalendarPlus, CheckCircle2, CalendarClock } from 'lucide-react';
import { Button, Field, Modal, inputCls } from '../ui';
import { dayOffset, fromInputDate, toInputDate } from '../../lib/utils';
import type { FollowUp } from '../../types';
import { useStore } from '../../store/AppStore';

export function ScheduleFollowUpModal({ open, onClose, caseId, studentName }: { open: boolean; onClose: () => void; caseId: string; studentName: string }) {
  const s = useStore();
  const [date, setDate] = useState(toInputDate(dayOffset(3)));
  const [time, setTime] = useState('14:00');
  const [mode, setMode] = useState<FollowUp['mode']>('Phone call');
  const [purpose, setPurpose] = useState('Check the support plan is working for the student');
  useEffect(() => {
    if (open) {
      setDate(toInputDate(dayOffset(3)));
      setPurpose('Check the support plan is working for the student');
    }
  }, [open]);
  const save = () => {
    const d = new Date(fromInputDate(date));
    const [h, m] = time.split(':').map(Number);
    d.setHours(h || 10, m || 0);
    s.scheduleFollowUp(caseId, { date: d.toISOString(), mode, purpose });
    onClose();
  };
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Schedule follow-up"
      subtitle={`With ${studentName}. The student will see this in their portal.`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button icon={CalendarPlus} onClick={save}>Schedule</Button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Date"><input type="date" className={inputCls} value={date} onChange={(e) => setDate(e.target.value)} /></Field>
        <Field label="Time"><input type="time" className={inputCls} value={time} onChange={(e) => setTime(e.target.value)} /></Field>
        <div className="sm:col-span-2">
          <Field group label="Mode">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {(['Phone call', 'In person', 'Video call', 'Email check-in'] as const).map((m) => (
                <button key={m} type="button" onClick={() => setMode(m)} className={`rounded-xl border py-2 text-xs font-semibold ${mode === m ? 'border-forest bg-forest-soft text-forest' : 'border-slate-200 text-slate-600'}`}>
                  {m}
                </button>
              ))}
            </div>
          </Field>
        </div>
        <div className="sm:col-span-2">
          <Field label="Purpose" hint="Visible to the student, so keep it supportive and non-sensitive.">
            <input className={inputCls} value={purpose} onChange={(e) => setPurpose(e.target.value)} />
          </Field>
        </div>
      </div>
    </Modal>
  );
}

export function FollowUpOutcomeModal({ open, onClose, caseId, fu, mode }: { open: boolean; onClose: () => void; caseId: string; fu: FollowUp | null; mode: 'outcome' | 'reschedule' }) {
  const s = useStore();
  const [outcome, setOutcome] = useState('');
  const [notes, setNotes] = useState('');
  const [date, setDate] = useState(toInputDate(dayOffset(2)));
  useEffect(() => {
    if (open) {
      setOutcome('');
      setNotes('');
      setDate(toInputDate(dayOffset(2)));
    }
  }, [open]);
  if (!fu) return null;
  const save = () => {
    if (mode === 'outcome') s.updateFollowUp(caseId, fu.id, { status: 'Completed', outcome: outcome || 'Check-in completed.', notes }, 'outcome');
    else {
      const d = new Date(fromInputDate(date));
      const old = new Date(fu.date);
      d.setHours(old.getHours(), old.getMinutes());
      s.updateFollowUp(caseId, fu.id, { date: d.toISOString(), notes: notes || fu.notes }, 'reschedule');
    }
    onClose();
  };
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={mode === 'outcome' ? 'Record follow-up outcome' : 'Reschedule follow-up'}
      subtitle={fu.purpose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button icon={mode === 'outcome' ? CheckCircle2 : CalendarClock} onClick={save}>{mode === 'outcome' ? 'Save outcome' : 'Reschedule'}</Button>
        </>
      }
    >
      <div className="space-y-4">
        {mode === 'outcome' ? (
          <Field label="Outcome" hint="How is the student doing? Is the plan working?">
            <textarea rows={3} className={inputCls} value={outcome} onChange={(e) => setOutcome(e.target.value)} placeholder="e.g. Rahul has submitted the scholarship form; attendance improving." />
          </Field>
        ) : (
          <Field label="New date"><input type="date" className={inputCls} value={date} onChange={(e) => setDate(e.target.value)} /></Field>
        )}
        <Field label="Internal notes (staff-only)">
          <textarea rows={2} className={inputCls} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </Field>
      </div>
    </Modal>
  );
}
