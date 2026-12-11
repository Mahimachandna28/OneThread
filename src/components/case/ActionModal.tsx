import { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { Button, Field, Modal, inputCls } from '../ui';
import { ACTION_TEMPLATES, DEPT_DEFAULT_OWNER, USERS } from '../../data/users';
import { dayOffset, fromInputDate, toInputDate } from '../../lib/utils';
import type { ActionStatus, Department, Priority, SupportAction } from '../../types';

export type ActionDraft = Omit<SupportAction, 'id' | 'updatedAt'>;

const ownersFor = (d: Department) =>
  USERS.filter((u) => (d === 'Coordinator' ? u.role === 'coordinator' : u.department === d));

export const blankAction = (department: Department = 'Faculty', priority: Priority = 'Standard'): ActionDraft => ({
  department,
  owner: DEPT_DEFAULT_OWNER[department],
  description: ACTION_TEMPLATES[department][0].description,
  studentFacing: ACTION_TEMPLATES[department][0].studentFacing,
  dueDate: dayOffset(7),
  priority,
  status: 'Not Started',
  notes: '',
});

export function ActionModal({
  open,
  onClose,
  initial,
  onSave,
  title,
  lockDepartment,
}: {
  open: boolean;
  onClose: () => void;
  initial: ActionDraft;
  onSave: (a: ActionDraft) => void;
  title: string;
  lockDepartment?: boolean;
}) {
  const [a, setA] = useState<ActionDraft>(initial);
  const [err, setErr] = useState('');
  useEffect(() => {
    if (open) {
      setA(initial);
      setErr('');
    }
  }, [open, initial]);

  const setDept = (d: Department) => {
    const t = ACTION_TEMPLATES[d][0];
    setA({ ...a, department: d, owner: DEPT_DEFAULT_OWNER[d], description: t.description, studentFacing: t.studentFacing });
  };

  const save = () => {
    if (a.description.trim().length < 4) return setErr('Please describe the action.');
    if (!a.dueDate) return setErr('Please set a due date.');
    onSave({ ...a, studentFacing: a.studentFacing.trim() || a.description });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      subtitle="Each action has one owner, a due date and a status, all visible on the shared case view."
      wide
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button icon={Save} onClick={save}>Save action</Button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Department">
          <select className={inputCls} value={a.department} disabled={lockDepartment} onChange={(e) => setDept(e.target.value as Department)}>
            {(['Faculty', 'Finance', 'Counselling', 'Student Affairs', 'Coordinator'] as Department[]).map((d) => (
              <option key={d}>{d}</option>
            ))}
          </select>
        </Field>
        <Field label="Responsible staff member">
          <select className={inputCls} value={a.owner} onChange={(e) => setA({ ...a, owner: e.target.value })}>
            {ownersFor(a.department).map((u) => (
              <option key={u.id} value={u.id}>{u.name}</option>
            ))}
          </select>
        </Field>
        <div className="sm:col-span-2">
          <Field label="Action description" required>
            <input
              className={inputCls}
              list={`tpl-${a.department}`}
              value={a.description}
              onChange={(e) => {
                const t = ACTION_TEMPLATES[a.department].find((x) => x.description === e.target.value);
                setA({ ...a, description: e.target.value, studentFacing: t ? t.studentFacing : a.studentFacing });
              }}
            />
            <datalist id={`tpl-${a.department}`}>
              {ACTION_TEMPLATES[a.department].map((t) => (
                <option key={t.description} value={t.description} />
              ))}
            </datalist>
          </Field>
        </div>
        <div className="sm:col-span-2">
          <Field label="What the student sees" hint="Plain-language version shown in the student portal. Keep sensitive detail out.">
            <input className={inputCls} value={a.studentFacing} onChange={(e) => setA({ ...a, studentFacing: e.target.value })} />
          </Field>
        </div>
        <Field label="Due date" required>
          <input type="date" className={inputCls} value={toInputDate(a.dueDate)} onChange={(e) => e.target.value && setA({ ...a, dueDate: fromInputDate(e.target.value) })} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Priority">
            <select className={inputCls} value={a.priority} onChange={(e) => setA({ ...a, priority: e.target.value as Priority })}>
              {(['Critical', 'High', 'Standard'] as Priority[]).map((p) => <option key={p}>{p}</option>)}
            </select>
          </Field>
          <Field label="Status">
            <select className={inputCls} value={a.status} onChange={(e) => setA({ ...a, status: e.target.value as ActionStatus })}>
              {(['Not Started', 'In Progress', 'Blocked', 'Completed'] as ActionStatus[]).map((p) => <option key={p}>{p}</option>)}
            </select>
          </Field>
        </div>
        <div className="sm:col-span-2">
          <Field label="Notes / brief for the department" hint="Staff-only. Share only what this department needs (need-to-know).">
            <textarea rows={3} className={inputCls} value={a.notes} onChange={(e) => setA({ ...a, notes: e.target.value })} />
          </Field>
        </div>
      </div>
      {err && <p className="mt-3 text-sm font-medium text-red-600">{err}</p>}
    </Modal>
  );
}
