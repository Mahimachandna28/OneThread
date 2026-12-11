import { useState } from 'react';
import { CalendarClock, EyeOff, Lock, Mail, MessageCircle, ShieldCheck, Users } from 'lucide-react';
import { useStore } from '../../store/AppStore';
import { DEPT_DEFAULT_OWNER, DEPT_META, userById } from '../../data/users';
import { Avatar, Button, Card, EmptyState, Field, Modal, PageHeader, inputCls } from '../../components/ui';
import { fmtDateTime, nextFollowUp, relDay } from '../../lib/utils';
import { useStudentCases } from './common';
import type { Department } from '../../types';

export function Team() {
  const s = useStore();
  const { current: c } = useStudentCases();
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState('');

  if (!c)
    return (
      <Card>
        <EmptyState icon={Users} title="No support team yet" text="Your team is formed when you request support." action={<Button onClick={() => s.navigate('student-request')}>Request support</Button>} />
      </Card>
    );

  const coord = userById(c.coordinator)!;
  const fu = nextFollowUp(c);
  const depts = c.team.filter((d): d is Exclude<Department, 'Coordinator'> => d !== 'Coordinator');

  return (
    <div>
      <PageHeader eyebrow={`Case ${c.id}`} title="My support team" subtitle="Everyone helping you, and what each person is responsible for. Your coordinator connects them all." />
      <Card className="overflow-hidden">
        <div className="flex flex-col gap-5 bg-gradient-to-r from-navy to-navy-2 p-6 text-white md:flex-row md:items-center">
          <Avatar userId={coord.id} size={64} />
          <div className="flex-1">
            <div className="text-xs font-semibold uppercase tracking-wider text-accent">Your coordinator</div>
            <div className="font-display text-2xl font-bold">{coord.name}</div>
            <p className="mt-1 max-w-xl text-sm text-white/70">Your single point of contact. Ananya brings in the right departments, tracks every action and checks in with you until your support is complete.</p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row md:flex-col">
            <Button variant="accent" icon={MessageCircle} onClick={() => setOpen(true)}>Request an update</Button>
            <a href="#" onClick={(e) => { e.preventDefault(); s.toast('Demo only: in a live system this would open an email to your coordinator.', 'info'); }} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-white/10 px-4 text-sm font-medium ring-1 ring-white/20 hover:bg-white/15">
              <Mail size={16} /> Contact coordinator
            </a>
          </div>
        </div>
        <div className="grid gap-4 p-5 sm:grid-cols-2">
          <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3">
            <CalendarClock size={18} className="text-forest" />
            <div>
              <div className="text-xs text-slate-500">Next follow-up</div>
              <div className="text-sm font-semibold text-navy">{fu ? `${relDay(fu.date)} · ${fmtDateTime(fu.date)} · ${fu.mode}` : 'Your coordinator will schedule one soon'}</div>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3">
            <MessageCircle size={18} className="text-forest" />
            <div>
              <div className="text-xs text-slate-500">Last update request</div>
              <div className="text-sm font-semibold text-navy">{c.updateRequested ? fmtDateTime(c.updateRequested) : 'None yet'}</div>
            </div>
          </div>
        </div>
      </Card>

      <h3 className="mb-3 mt-8 font-display text-lg font-semibold text-navy">Departments supporting you</h3>
      {depts.length === 0 ? (
        <Card><EmptyState icon={Users} title="Departments will appear here" text="After your assessment, your coordinator will bring in the right teams." /></Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {depts.map((d) => {
            const acts = c.actions.filter((a) => a.department === d);
            const owner = userById(acts[0]?.owner ?? DEPT_DEFAULT_OWNER[d])!;
            const doneN = acts.filter((a) => a.status === 'Completed').length;
            return (
              <Card key={d} className="p-5">
                <div className="flex items-center gap-3">
                  <Avatar userId={owner.id} size={42} />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold" style={{ color: DEPT_META[d].color }}>{d}</div>
                    <div className="truncate font-semibold text-navy">{owner.name}</div>
                    <div className="truncate text-xs text-slate-500">{owner.title}</div>
                  </div>
                </div>
                <div className="mt-4 text-xs font-semibold uppercase tracking-wider text-slate-400">Responsible for</div>
                <ul className="mt-2 space-y-1.5">
                  {acts.length ? (
                    acts.map((a) => (
                      <li key={a.id} className="flex gap-2 text-[13px] text-slate-700">
                        <span className={a.status === 'Completed' ? 'text-forest' : 'text-slate-300'}>{a.status === 'Completed' ? '✓' : '•'}</span>
                        {a.studentFacing}
                      </li>
                    ))
                  ) : (
                    <li className="text-[13px] text-slate-500">Actions being agreed.</li>
                  )}
                </ul>
                {acts.length > 0 && <div className="mt-3 text-xs font-medium text-slate-500">{doneN} of {acts.length} complete</div>}
                {d === 'Counselling' && (
                  <div className="mt-3 flex items-start gap-1.5 rounded-lg bg-pink-50 p-2 text-[11.5px] text-pink-800"><Lock size={12} className="mt-0.5 shrink-0" /> What you share with your counsellor stays confidential. It is not passed to other departments.</div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      <Card className="mt-8 p-5">
        <div className="flex gap-3">
          <ShieldCheck size={20} className="shrink-0 text-forest" />
          <div>
            <div className="font-semibold text-navy">Your privacy</div>
            <p className="mt-1 text-sm text-slate-600">
              You gave consent on {fmtDateTime(c.consent.date)}: <i>"{c.consent.scope}"</i>. Each department sees only what it needs for its own actions. Staff working notes are internal and not shown in your portal.
            </p>
            <div className="mt-2 flex items-center gap-1.5 text-xs text-slate-500"><EyeOff size={13} /> To change your consent, tell your coordinator. You can do this at any time.</div>
          </div>
        </div>
      </Card>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Request an update"
        subtitle={`Your message is added to your case for ${coord.name}.`}
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button icon={MessageCircle} onClick={() => { s.requestUpdate(c.id, msg.trim()); setMsg(''); setOpen(false); }}>Send request</Button>
          </>
        }
      >
        <Field label="Message (optional)">
          <textarea rows={4} className={inputCls} value={msg} onChange={(e) => setMsg(e.target.value)} placeholder="e.g. Is there any news on the fee instalment plan?" />
        </Field>
      </Modal>
    </div>
  );
}
