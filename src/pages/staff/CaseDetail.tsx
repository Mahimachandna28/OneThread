import { useMemo, useState } from 'react';
import {
  AlertOctagon,
  ArrowLeft,
  CalendarClock,
  CalendarPlus,
  CheckCircle2,
  ClipboardCheck,
  Eye,
  EyeOff,
  FileText,
  History,
  Lock,
  MessageSquareHeart,
  NotebookPen,
  Plus,
  Send,
  ShieldCheck,
  Siren,
  Sparkles,
  Stethoscope,
  UserRound,
  Users,
  XCircle,
  type LucideIcon,
} from 'lucide-react';
import { useCase, useStore, type CaseTab } from '../../store/AppStore';
import { ACTION_TEMPLATES, CATEGORY_TO_DEPT, DEPARTMENTS, DEPT_DEFAULT_OWNER, DEPT_META, userName } from '../../data/users';
import {
  Avatar,
  Badge,
  Button,
  Card,
  CardHeader,
  DeptBadge,
  EmptyState,
  Field,
  PriorityBadge,
  Progress,
  StatusBadge,
  Tabs,
  inputCls,
  PRIORITY_STYLE,
} from '../../components/ui';
import { ActionRow } from '../../components/case/ActionRow';
import { ActionModal, blankAction, type ActionDraft } from '../../components/case/ActionModal';
import { FollowUpOutcomeModal, ScheduleFollowUpModal } from '../../components/case/FollowUpModal';
import { cx, dayOffset, fmtDate, fmtDateTime, nextFollowUp, planProgress, relDay, timeAgo } from '../../lib/utils';
import type { Department, FollowUp, Priority, SupportAction, SupportCase } from '../../types';

export function CaseDetail() {
  const s = useStore();
  const c = useCase(s.caseId);
  const [schedOpen, setSchedOpen] = useState(false);

  if (!c)
    return (
      <Card>
        <EmptyState icon={FileText} title="Case not found" text="It may have been removed by a demo reset." action={<Button onClick={() => s.navigate('cases')}>Back to cases</Button>} />
      </Card>
    );

  const tabs: { id: CaseTab; label: string; icon: LucideIcon; count?: number }[] = [
    { id: 'overview', label: 'Overview', icon: UserRound },
    { id: 'assessment', label: 'Assessment', icon: ClipboardCheck },
    { id: 'plan', label: 'Support plan', icon: Users, count: c.actions.length },
    { id: 'followups', label: 'Follow-ups', icon: CalendarClock, count: c.followUps.length },
    { id: 'notes', label: 'Internal notes', icon: Lock, count: c.notes.length },
    { id: 'feedback', label: 'Feedback & closure', icon: MessageSquareHeart },
  ];
  const progress = planProgress(c);
  const fu = nextFollowUp(c);

  return (
    <div>
      <button onClick={() => s.navigate('cases')} className="mb-4 flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-navy">
        <ArrowLeft size={16} /> All cases
      </button>

      {/* header */}
      <Card className={cx('overflow-hidden', s.flash === c.id && 'ring-2 ring-accent/50')}>
        {c.priority === 'Critical' && (
          <div className="flex items-center gap-2 bg-red-600 px-5 py-2 text-sm font-semibold text-white">
            <Siren size={16} /> Critical pathway: immediate escalation to qualified professionals. Do not wait for the weekly case meeting.
          </div>
        )}
        <div className="flex flex-col gap-5 p-5 lg:flex-row lg:items-center">
          <div className="flex min-w-0 flex-1 items-center gap-4">
            <Avatar name={c.studentName} size={52} color="#24506F" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-2xl font-bold text-navy">{c.studentName}</h1>
                <PriorityBadge p={c.priority} />
                <StatusBadge s={c.status} />
              </div>
              <div className="mt-0.5 flex flex-wrap gap-x-3 text-sm text-slate-500">
                <span className="font-mono font-semibold text-navy">{c.id}</span>
                <span>{c.course} · {c.year}</span>
                <span>Opened {fmtDate(c.createdAt)}</span>
              </div>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3 lg:w-[440px]">
            <div className="rounded-xl bg-slate-50 p-3">
              <div className="text-[11px] text-slate-500">Coordinator</div>
              <div className="mt-1 flex items-center gap-1.5 truncate text-sm font-semibold text-navy"><Avatar userId={c.coordinator} size={20} />{userName(c.coordinator).split(' ')[0]}</div>
            </div>
            <div className="rounded-xl bg-slate-50 p-3">
              <div className="text-[11px] text-slate-500">Plan progress</div>
              <div className="mt-1 text-sm font-semibold text-navy">{progress}%</div>
              <Progress value={progress} className="mt-1 h-1.5" />
            </div>
            <div className="rounded-xl bg-slate-50 p-3">
              <div className="text-[11px] text-slate-500">Next follow-up</div>
              <div className="mt-1 truncate text-sm font-semibold text-navy">{fu ? relDay(fu.date) : 'None'}</div>
            </div>
          </div>
        </div>
        <div className="flex items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/50 px-4 py-2.5">
          <div className="min-w-0 flex-1"><Tabs tabs={tabs} value={s.caseTab} onChange={s.setCaseTab} /></div>
          <div className="hidden shrink-0 gap-2 md:flex">
            {c.status !== 'Closed' && <Button size="sm" variant="secondary" icon={CalendarPlus} onClick={() => setSchedOpen(true)}>Schedule follow-up</Button>}
          </div>
        </div>
      </Card>

      <div className="mt-6" key={s.caseTab}>
        <div className="animate-fadeUp">
          {s.caseTab === 'overview' && <OverviewTab c={c} />}
          {s.caseTab === 'assessment' && <AssessmentTab c={c} />}
          {s.caseTab === 'plan' && <PlanTab c={c} />}
          {s.caseTab === 'followups' && <FollowUpsTab c={c} onSchedule={() => setSchedOpen(true)} />}
          {s.caseTab === 'notes' && <NotesTab c={c} />}
          {s.caseTab === 'feedback' && <FeedbackTab c={c} />}
        </div>
      </div>
      <ScheduleFollowUpModal open={schedOpen} onClose={() => setSchedOpen(false)} caseId={c.id} studentName={c.studentName} />
    </div>
  );
}

/* ================================================================== */
function OverviewTab({ c }: { c: SupportCase }) {
  const s = useStore();
  const [showStaff, setShowStaff] = useState(true);
  const events = [...c.timeline].sort((a, b) => b.date.localeCompare(a.date)).filter((e) => showStaff || e.visibility === 'student');
  return (
    <div className="grid gap-6 xl:grid-cols-3">
      <div className="space-y-6 xl:col-span-1">
        <Card>
          <CardHeader icon={UserRound} title="Student profile" />
          <dl className="space-y-2.5 p-5 text-sm">
            {[
              ['Student ID', c.studentId],
              ['Course', `${c.course}, ${c.year}`],
              ['Email', c.email],
              ['Preferred contact', c.contactMethod],
              ['Urgency (self-reported)', c.urgency],
              ['Private conversation requested', c.privateConversation ? 'Yes' : 'No'],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-3">
                <dt className="text-slate-500">{k}</dt>
                <dd className="truncate text-right font-medium text-navy">{v}</dd>
              </div>
            ))}
          </dl>
        </Card>
        <Card>
          <CardHeader icon={ShieldCheck} title="Consent status" />
          <div className="p-5">
            <div className={cx('flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold', c.consent.given ? 'bg-forest-soft text-forest' : 'bg-red-50 text-red-700')}>
              {c.consent.given ? <CheckCircle2 size={16} /> : <XCircle size={16} />}
              {c.consent.given ? `Consent given · ${fmtDate(c.consent.date)}` : 'Consent not given: coordinator only'}
            </div>
            <p className="mt-3 text-[13px] text-slate-600">{c.consent.scope}</p>
            <p className="mt-2 text-xs text-slate-400">Safeguarding duties may override consent only where there is serious risk of harm.</p>
          </div>
        </Card>
        <Card>
          <CardHeader icon={Users} title="Assigned support team" action={<Button size="sm" variant="ghost" onClick={() => s.setCaseTab('plan')}>Manage</Button>} />
          <ul className="divide-y divide-slate-100">
            {c.team.map((d) => {
              const owner = c.actions.find((a) => a.department === d)?.owner ?? (d === 'Coordinator' ? c.coordinator : DEPT_DEFAULT_OWNER[d]);
              const n = c.actions.filter((a) => a.department === d);
              return (
                <li key={d} className="flex items-center gap-3 px-5 py-3">
                  <Avatar userId={owner} size={32} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold text-navy">{userName(owner)}</div>
                    <div className="text-xs" style={{ color: DEPT_META[d].color }}>{d === 'Coordinator' ? 'Case coordinator' : d}</div>
                  </div>
                  <span className="text-xs text-slate-500">{n.filter((a) => a.status === 'Completed').length}/{n.length} done</span>
                </li>
              );
            })}
          </ul>
        </Card>
      </div>

      <div className="space-y-6 xl:col-span-2">
        <Card>
          <CardHeader icon={Sparkles} title="Request & identified concerns" />
          <div className="p-5">
            <div className="flex flex-wrap gap-1.5">
              {c.categories.map((cat) => <Badge key={cat} className="bg-navy/5 text-navy ring-1 ring-navy/10">{cat}</Badge>)}
            </div>
            <blockquote className="mt-4 rounded-xl border-l-4 border-accent bg-slate-50 p-4 text-[14px] italic leading-relaxed text-slate-700">"{c.description}"</blockquote>
            <div className="mt-4">
              <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">Identified concerns (after assessment)</div>
              {c.concerns.length ? (
                <div className="flex flex-wrap gap-2">
                  {c.concerns.map((x) => (
                    <span key={x} className="rounded-lg bg-amber-50 px-2.5 py-1 text-[13px] font-medium text-amber-900 ring-1 ring-amber-200">{x}</span>
                  ))}
                </div>
              ) : (
                <div className="flex items-center justify-between rounded-xl bg-blue-50 p-3 text-sm text-blue-800">
                  Not assessed yet.
                  <Button size="sm" onClick={() => s.setCaseTab('assessment')}>Start assessment</Button>
                </div>
              )}
            </div>
          </div>
        </Card>
        <Card>
          <CardHeader
            icon={History}
            title="Case history"
            subtitle="Every step, from every department, in one place"
            action={
              <button onClick={() => setShowStaff((v) => !v)} className="flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium text-slate-500 hover:bg-slate-100">
                {showStaff ? <Eye size={14} /> : <EyeOff size={14} />} {showStaff ? 'Staff + student view' : 'Student view only'}
              </button>
            }
          />
          <ol className="max-h-[520px] overflow-y-auto px-5 py-4">
            {events.map((e, i) => (
              <li key={e.id} className="relative flex gap-3 pb-4 last:pb-0">
                {i < events.length - 1 && <span className="absolute left-[7px] top-5 h-full w-px bg-slate-200" />}
                <span className={cx('relative z-10 mt-1.5 h-[15px] w-[15px] shrink-0 rounded-full border-[3px] border-white ring-1', e.kind === 'escalation' ? 'bg-red-500 ring-red-200' : e.visibility === 'staff' ? 'bg-slate-400 ring-slate-200' : 'bg-accent ring-[#cfe3d6]')} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-navy">{e.title}</span>
                    {e.visibility === 'staff' && <Badge className="bg-slate-100 text-slate-500"><Lock size={10} /> Staff only</Badge>}
                  </div>
                  <div className="text-[13px] text-slate-600">{e.detail}</div>
                  <div className="text-[11px] text-slate-400">{e.actor} · {fmtDateTime(e.date)}</div>
                </div>
              </li>
            ))}
          </ol>
        </Card>
      </div>
    </div>
  );
}

/* ================================================================== */
const CONCERN_OPTIONS = [
  'Declining attendance',
  'Declining academic performance',
  'Financial difficulties',
  'Emotional stress',
  'Risk of dropping out',
  'Accommodation insecurity',
  'Health condition',
  'Family / caring responsibilities',
  'Social isolation',
  'Immediate safety concern',
];

const PRIORITY_INFO: Record<Priority, { title: string; points: string[] }> = {
  Critical: { title: 'Immediate safety or safeguarding concern', points: ['Escalate now, the same day', 'Connect to emergency / qualified professionals', 'Never waits for a weekly meeting'] },
  High: { title: 'Serious, interconnected or at-risk', points: ['Risk of dropping out / disengagement', 'Multiple connected needs', 'Significant financial or personal distress'] },
  Standard: { title: 'Routine support', points: ['Routine academic support', 'Non-urgent adjustments', 'General assistance'] },
};

function AssessmentTab({ c }: { c: SupportCase }) {
  const s = useStore();
  const suggestedDepts = useMemo(() => {
    const set = new Set<Department>();
    c.categories.forEach((cat) => {
      const d = CATEGORY_TO_DEPT[cat];
      if (d) set.add(d);
    });
    return set;
  }, [c.categories]);
  const [priority, setPriority] = useState<Priority>(c.priority);
  const [concerns, setConcerns] = useState<string[]>(c.concerns);
  const [custom, setCustom] = useState('');
  const [team, setTeam] = useState<Department[]>(c.team.filter((d) => d !== 'Coordinator').length ? c.team.filter((d) => d !== 'Coordinator') : Array.from(suggestedDepts));
  const [note, setNote] = useState('');
  const [err, setErr] = useState('');

  const options = Array.from(new Set([...CONCERN_OPTIONS, ...concerns]));
  const toggle = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

  const save = () => {
    if (!concerns.length) return setErr('Select at least one identified concern.');
    if (!team.length) return setErr('Assign at least one department.');
    setErr('');
    s.assessCase(c.id, { priority, concerns, team, note });
    s.setCaseTab('plan');
  };

  return (
    <div className="grid gap-6 xl:grid-cols-3">
      <div className="space-y-6 xl:col-span-2">
        <Card>
          <CardHeader icon={ClipboardCheck} title="1 · Identified concerns" subtitle="Agreed with the student in one conversation, so they never repeat their story" />
          <div className="p-5">
            <div className="mb-3 rounded-xl bg-slate-50 p-3 text-[13px] italic text-slate-600">"{c.description}"</div>
            <div className="flex flex-wrap gap-2">
              {options.map((o) => {
                const on = concerns.includes(o);
                return (
                  <button
                    key={o}
                    onClick={() => setConcerns(toggle(concerns, o))}
                    className={cx('rounded-xl border px-3 py-1.5 text-[13px] font-medium transition', on ? (o === 'Immediate safety concern' ? 'border-red-400 bg-red-50 text-red-700' : 'border-forest bg-forest-soft text-forest') : 'border-slate-200 text-slate-600 hover:border-slate-300')}
                  >
                    {on ? '✓ ' : ''}{o}
                  </button>
                );
              })}
            </div>
            <div className="mt-3 flex gap-2">
              <input className={inputCls} placeholder="Add another concern…" value={custom} onChange={(e) => setCustom(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && custom.trim()) { setConcerns([...concerns, custom.trim()]); setCustom(''); } }} />
              <Button variant="secondary" icon={Plus} onClick={() => { if (custom.trim()) { setConcerns([...concerns, custom.trim()]); setCustom(''); } }}>Add</Button>
            </div>
            {concerns.includes('Immediate safety concern') && priority !== 'Critical' && (
              <div className="mt-3 flex items-center justify-between gap-3 rounded-xl bg-red-50 p-3 text-sm text-red-800 ring-1 ring-red-200">
                An immediate safety concern should be handled on the Critical pathway.
                <Button size="sm" variant="danger" onClick={() => setPriority('Critical')}>Set Critical</Button>
              </div>
            )}
          </div>
        </Card>

        <Card>
          <CardHeader icon={AlertOctagon} title="2 · Priority" subtitle="Three levels. Priority decides how fast the team must act." />
          <div className="grid gap-3 p-5 md:grid-cols-3">
            {(['Critical', 'High', 'Standard'] as Priority[]).map((p) => (
              <button
                key={p}
                onClick={() => setPriority(p)}
                className={cx('rounded-2xl border-2 p-4 text-left transition', priority === p ? 'shadow-card' : 'border-slate-200 hover:border-slate-300')}
                style={priority === p ? { borderColor: PRIORITY_STYLE[p].hex, background: `${PRIORITY_STYLE[p].hex}0D` } : undefined}
              >
                <PriorityBadge p={p} />
                <div className="mt-2 text-sm font-semibold text-navy">{PRIORITY_INFO[p].title}</div>
                <ul className="mt-1.5 space-y-0.5 text-xs text-slate-600">
                  {PRIORITY_INFO[p].points.map((x) => <li key={x}>• {x}</li>)}
                </ul>
              </button>
            ))}
          </div>
          {priority === 'Critical' && (
            <div className="mx-5 mb-5 rounded-xl bg-red-600 p-4 text-sm text-white">
              <div className="flex items-center gap-2 font-bold"><Siren size={16} /> Critical escalation pathway</div>
              <ol className="mt-2 list-decimal space-y-0.5 pl-5 text-white/90">
                <li>Ensure the student is not alone and is safe right now.</li>
                <li>Contact the on-call counsellor / qualified professional immediately.</li>
                <li>If there is immediate danger, call emergency services (112) and campus security.</li>
                <li>Inform the designated safeguarding lead the same day.</li>
                <li>Coordinators do not diagnose. They connect the student to qualified help.</li>
              </ol>
            </div>
          )}
        </Card>

        <Card>
          <CardHeader icon={Users} title="3 · Assign departments" subtitle="Suggested from the student's request. Each department sees only its own part." />
          <div className="grid gap-3 p-5 sm:grid-cols-2">
            {DEPARTMENTS.map((d) => {
              const on = team.includes(d);
              return (
                <button
                  key={d}
                  onClick={() => setTeam(toggle(team, d))}
                  className={cx('flex items-start gap-3 rounded-2xl border-2 p-4 text-left transition', on ? 'shadow-card' : 'border-slate-200 hover:border-slate-300')}
                  style={on ? { borderColor: DEPT_META[d].color, background: DEPT_META[d].bg } : undefined}
                >
                  <Avatar userId={DEPT_DEFAULT_OWNER[d]} size={36} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-navy">{d}</span>
                      {suggestedDepts.has(d) && <Badge className="bg-white text-forest ring-1 ring-forest/30">Suggested</Badge>}
                    </div>
                    <div className="text-xs text-slate-500">{userName(DEPT_DEFAULT_OWNER[d])}</div>
                    <div className="mt-1 text-[11.5px] text-slate-500">{DEPT_META[d].services.join(' · ')}</div>
                  </div>
                  <span className={cx('grid h-5 w-5 shrink-0 place-items-center rounded-md border', on ? 'border-transparent bg-forest text-white' : 'border-slate-300')}>{on && <CheckCircle2 size={13} />}</span>
                </button>
              );
            })}
          </div>
        </Card>
      </div>

      <div className="space-y-6">
        <Card className="sticky top-20">
          <CardHeader title="Assessment summary" />
          <div className="space-y-4 p-5">
            <div className="flex items-center justify-between text-sm"><span className="text-slate-500">Priority</span><PriorityBadge p={priority} /></div>
            <div className="text-sm"><span className="text-slate-500">Concerns</span><div className="mt-1 font-medium text-navy">{concerns.length ? concerns.join(', ') : '—'}</div></div>
            <div className="text-sm"><span className="text-slate-500">Departments</span><div className="mt-1 flex flex-wrap gap-1">{team.length ? team.map((d) => <DeptBadge key={d} d={d} />) : '—'}</div></div>
            <Field label="Assessment note (staff-only)">
              <textarea rows={3} className={inputCls} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Reasoning for priority, risks, student's wishes…" />
            </Field>
            {err && <p className="text-sm font-medium text-red-600">{err}</p>}
            <Button className="w-full" size="lg" icon={CheckCircle2} onClick={save}>{c.assessed ? 'Update assessment' : 'Save assessment'}</Button>
            <p className="flex gap-1.5 text-[11.5px] text-slate-500"><Stethoscope size={13} className="mt-0.5 shrink-0" /> Coordinators do not diagnose mental-health conditions. Counselling and medical matters are handled by qualified professionals.</p>
          </div>
        </Card>
      </div>
    </div>
  );
}

/* ================================================================== */
function PlanTab({ c }: { c: SupportCase }) {
  const s = useStore();
  const [modal, setModal] = useState<{ mode: 'add' | 'edit'; draft: ActionDraft; id?: string } | null>(null);
  const deptsInPlan = Array.from(new Set<Department>([...c.team, ...c.actions.map((a) => a.department)]));
  const order: Department[] = ['Faculty', 'Finance', 'Counselling', 'Student Affairs', 'Coordinator'];
  const groups = order.filter((d) => deptsInPlan.includes(d));
  const open = c.actions.filter((a) => a.status !== 'Completed').length;
  const allDone = c.actions.length > 0 && open === 0;

  const quickAdd = (d: Department, t: { description: string; studentFacing: string }) =>
    s.addAction(c.id, { ...blankAction(d, c.priority === 'Critical' ? 'Critical' : c.priority), description: t.description, studentFacing: t.studentFacing, dueDate: dayOffset(d === 'Coordinator' ? 3 : 7) });

  return (
    <div className="space-y-6">
      {!c.assessed && (
        <div className="flex flex-col justify-between gap-3 rounded-2xl bg-blue-50 p-4 text-sm text-blue-900 ring-1 ring-blue-200 sm:flex-row sm:items-center">
          This case hasn't been assessed yet. Assess the student's needs first so the plan targets the right departments.
          <Button size="sm" onClick={() => s.setCaseTab('assessment')}>Go to assessment</Button>
        </div>
      )}
      <Card className="p-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-center">
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <h2 className="font-display text-lg font-bold text-navy">Individual support plan</h2>
              {c.planReady ? <Badge className="bg-forest-soft text-forest">Shared with team</Badge> : <Badge className="bg-amber-50 text-amber-800 ring-1 ring-amber-200">Draft: not yet shared</Badge>}
            </div>
            <p className="mt-0.5 text-sm text-slate-500">{c.actions.length} actions across {groups.length} teams · {open} open · one coordinator monitoring all of them</p>
            <Progress value={planProgress(c)} className="mt-3 max-w-md" />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" icon={Plus} onClick={() => setModal({ mode: 'add', draft: blankAction(groups.find((g) => g !== 'Coordinator') ?? 'Faculty', c.priority) })}>Add action</Button>
            {!c.planReady && (
              <Button icon={Send} disabled={!c.actions.length} onClick={() => s.publishPlan(c.id)}>Share plan with team</Button>
            )}
          </div>
        </div>
        {allDone && c.status !== 'Closed' && (
          <div className="mt-4 flex flex-col justify-between gap-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-200 sm:flex-row sm:items-center">
            <span>All actions are complete, but <b>the case stays open</b> until a follow-up and closure review confirm the student's needs are met.</span>
            <Button size="sm" variant="secondary" onClick={() => s.setCaseTab('feedback')}>Go to closure review</Button>
          </div>
        )}
      </Card>

      {groups.map((d) => {
        const acts = c.actions.filter((a) => a.department === d);
        const used = new Set(acts.map((a) => a.description));
        const suggestions = ACTION_TEMPLATES[d].filter((t) => !used.has(t.description));
        return (
          <Card key={d}>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5">
              <div className="flex items-center gap-3">
                <span className="h-8 w-1.5 rounded-full" style={{ background: DEPT_META[d].color }} />
                <div>
                  <div className="font-display font-semibold text-navy">{d === 'Coordinator' ? 'Coordinator' : d}</div>
                  <div className="text-xs text-slate-500">{userName(acts[0]?.owner ?? (d === 'Coordinator' ? c.coordinator : DEPT_DEFAULT_OWNER[d]))} · {acts.filter((a) => a.status === 'Completed').length}/{acts.length} complete</div>
                </div>
              </div>
              <Button size="sm" variant="ghost" icon={Plus} onClick={() => setModal({ mode: 'add', draft: blankAction(d, c.priority) })}>Add {d === 'Coordinator' ? 'task' : 'action'}</Button>
            </div>
            <div className="space-y-2.5 p-4">
              {acts.map((a) => (
                <ActionRow key={a.id} caseId={c.id} a={a} showDept={false} canEscalate={d !== 'Coordinator'} canRemove onEdit={() => setModal({ mode: 'edit', draft: stripAction(a), id: a.id })} />
              ))}
              {!acts.length && <p className="px-1 text-sm text-slate-500">No actions yet. Add one from the suggestions below.</p>}
              {suggestions.length > 0 && c.status !== 'Closed' && (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Suggested:</span>
                  {suggestions.map((t) => (
                    <button key={t.description} onClick={() => quickAdd(d, t)} className="flex items-center gap-1 rounded-lg border border-dashed border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:border-forest hover:bg-forest-soft hover:text-forest">
                      <Plus size={12} /> {t.description}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </Card>
        );
      })}

      <ActionModal
        open={!!modal}
        onClose={() => setModal(null)}
        initial={modal?.draft ?? blankAction()}
        title={modal?.mode === 'edit' ? 'Edit action' : 'Add action to plan'}
        onSave={(a) => {
          if (modal?.mode === 'edit' && modal.id) s.updateAction(c.id, modal.id, a);
          else s.addAction(c.id, a);
        }}
      />
    </div>
  );
}

const stripAction = (a: SupportAction): ActionDraft => {
  const { id: _id, updatedAt: _u, ...rest } = a;
  void _id;
  void _u;
  return rest;
};

/* ================================================================== */
function FollowUpsTab({ c, onSchedule }: { c: SupportCase; onSchedule: () => void }) {
  const s = useStore();
  const [m, setM] = useState<{ fu: FollowUp; mode: 'outcome' | 'reschedule' } | null>(null);
  const list = [...c.followUps].sort((a, b) => b.date.localeCompare(a.date));
  return (
    <Card>
      <CardHeader icon={CalendarClock} title="Follow-up history" subtitle="Scheduled follow-ups are visible to the student. Outcome notes are staff-only." action={c.status !== 'Closed' && <Button size="sm" icon={CalendarPlus} onClick={onSchedule}>Schedule follow-up</Button>} />
      {list.length === 0 ? (
        <EmptyState icon={CalendarClock} title="No follow-ups yet" text="Schedule a check-in so the student knows exactly when they'll hear from you." action={<Button icon={CalendarPlus} onClick={onSchedule}>Schedule follow-up</Button>} />
      ) : (
        <ul className="divide-y divide-slate-100">
          {list.map((f) => (
            <li key={f.id} className="flex flex-col gap-3 px-5 py-4 md:flex-row md:items-center">
              <div className={cx('grid h-11 w-11 shrink-0 place-items-center rounded-xl', f.status === 'Completed' ? 'bg-forest-soft text-forest' : f.status === 'Missed' ? 'bg-red-50 text-red-600' : 'bg-blue-50 text-blue-600')}>
                {f.status === 'Completed' ? <CheckCircle2 size={20} /> : <CalendarClock size={20} />}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-navy">{fmtDateTime(f.date)}</span>
                  <span className="text-sm text-slate-500">· {f.mode}</span>
                  <Badge className={f.status === 'Completed' ? 'bg-forest-soft text-forest' : f.status === 'Missed' ? 'bg-red-50 text-red-700' : 'bg-blue-50 text-blue-700'}>{f.status}</Badge>
                  {f.status === 'Scheduled' && <span className="text-xs text-slate-500">{relDay(f.date)}</span>}
                </div>
                <div className="text-sm text-slate-600">{f.purpose}</div>
                {f.outcome && <div className="mt-1 text-[13px] text-navy"><b>Outcome:</b> {f.outcome}</div>}
                {f.notes && <div className="mt-0.5 text-xs text-slate-500"><Lock size={11} className="-mt-0.5 mr-1 inline" />{f.notes}</div>}
              </div>
              {f.status === 'Scheduled' && (
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" icon={CheckCircle2} onClick={() => setM({ fu: f, mode: 'outcome' })}>Record outcome</Button>
                  <Button size="sm" variant="secondary" onClick={() => setM({ fu: f, mode: 'reschedule' })}>Reschedule</Button>
                  <Button size="sm" variant="ghost" onClick={() => s.updateFollowUp(c.id, f.id, { status: 'Missed' }, 'missed')}>Missed</Button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      <FollowUpOutcomeModal open={!!m} onClose={() => setM(null)} caseId={c.id} fu={m?.fu ?? null} mode={m?.mode ?? 'outcome'} />
    </Card>
  );
}

/* ================================================================== */
function NotesTab({ c }: { c: SupportCase }) {
  const s = useStore();
  const [text, setText] = useState('');
  const [vis, setVis] = useState<'Coordinators only' | 'Case team'>('Coordinators only');
  const notes = [...c.notes].sort((a, b) => b.date.localeCompare(a.date));
  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <Card className="lg:col-span-2">
        <CardHeader icon={Lock} title="Internal notes" subtitle="Restricted visibility. Never shown in the student portal." />
        {notes.length === 0 ? (
          <EmptyState icon={NotebookPen} title="No internal notes yet" />
        ) : (
          <ul className="divide-y divide-slate-100">
            {notes.map((n) => (
              <li key={n.id} className="flex gap-3 px-5 py-4">
                <Avatar userId={n.author} size={32} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-navy">{userName(n.author)}</span>
                    <Badge className={n.restrictedTo === 'Coordinators only' ? 'bg-navy text-white' : 'bg-slate-100 text-slate-600'}><Lock size={10} /> {n.restrictedTo}</Badge>
                    <span className="text-xs text-slate-400">{timeAgo(n.date)}</span>
                  </div>
                  <p className="mt-1 text-[13.5px] leading-relaxed text-slate-700">{n.text}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
      <Card className="h-fit p-5">
        <h3 className="font-display font-semibold text-navy">Add a note</h3>
        <textarea rows={5} className={cx(inputCls, 'mt-3')} value={text} onChange={(e) => setText(e.target.value)} placeholder="Context, decisions, risks…" />
        <div className="mt-3 grid grid-cols-2 gap-2">
          {(['Coordinators only', 'Case team'] as const).map((v) => (
            <button key={v} onClick={() => setVis(v)} className={cx('rounded-xl border py-2 text-xs font-semibold', vis === v ? 'border-navy bg-navy text-white' : 'border-slate-200 text-slate-600')}>{v}</button>
          ))}
        </div>
        <p className="mt-2 text-xs text-slate-500">{vis === 'Coordinators only' ? 'Only coordinators can read this note.' : 'Visible to coordinators and staff assigned to this case. Not to the student.'}</p>
        <Button className="mt-4 w-full" icon={NotebookPen} disabled={!text.trim()} onClick={() => { s.addNote(c.id, text.trim(), vis); setText(''); }}>Add note</Button>
      </Card>
    </div>
  );
}

/* ================================================================== */
function FeedbackTab({ c }: { c: SupportCase }) {
  const s = useStore();
  const [summary, setSummary] = useState('');
  const [safe, setSafe] = useState(false);
  const fb = c.feedback;
  const deptActions = c.actions.filter((a) => a.department !== 'Coordinator');
  const checks = [
    { ok: deptActions.length > 0 && deptActions.every((a) => a.status === 'Completed'), label: 'All departmental actions completed', fix: `${deptActions.filter((a) => a.status !== 'Completed').length} action(s) still open` },
    { ok: c.followUps.some((f) => f.status === 'Completed'), label: 'At least one follow-up completed with the student', fix: 'Record a follow-up outcome' },
    { ok: !!fb, label: 'Student feedback received', fix: 'Waiting for the student to submit feedback' },
    { ok: !!fb && fb.supportReceived === 'Yes' && !fb.unresolved.trim(), label: 'Student reports their needs are met', fix: fb ? `Student said "${fb.supportReceived}"${fb.unresolved ? ' and listed unresolved needs' : ''}` : 'No feedback yet' },
  ];
  const canClose = checks.every((x) => x.ok) && safe && summary.trim().length >= 10;

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader icon={MessageSquareHeart} title="Student feedback" />
        {fb ? (
          <div className="p-5">
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-xl bg-slate-50 p-3 text-center"><div className="text-xs text-slate-500">Support received</div><div className={cx('mt-1 font-display text-xl font-bold', fb.supportReceived === 'Yes' ? 'text-forest' : 'text-amber-600')}>{fb.supportReceived}</div></div>
              <div className="rounded-xl bg-slate-50 p-3 text-center"><div className="text-xs text-slate-500">Felt heard</div><div className="mt-1 font-display text-xl font-bold text-navy">{fb.feltHeard}/5</div></div>
              <div className="rounded-xl bg-slate-50 p-3 text-center"><div className="text-xs text-slate-500">Process clear</div><div className="mt-1 font-display text-xl font-bold text-navy">{fb.processClear}/5</div></div>
            </div>
            <div className="mt-4 space-y-2 text-sm">
              <div><span className="text-slate-500">Still unresolved: </span><span className={cx('font-medium', fb.unresolved ? 'text-amber-700' : 'text-navy')}>{fb.unresolved || 'Nothing reported'}</span></div>
              {fb.comments && <div><span className="text-slate-500">Comments: </span><span className="text-navy">"{fb.comments}"</span></div>}
              <div className="text-xs text-slate-400">Received {fmtDateTime(fb.date)}</div>
            </div>
          </div>
        ) : (
          <EmptyState icon={MessageSquareHeart} title="No feedback yet" text="The student can submit feedback from their portal at any time. Closure requires it." />
        )}
      </Card>

      <Card>
        <CardHeader icon={ClipboardCheck} title="Closure review" subtitle="Cases never close automatically. A coordinator must review." />
        <div className="p-5">
          {c.status === 'Closed' ? (
            <div>
              <div className="flex items-center gap-2 rounded-xl bg-forest-soft p-3 font-semibold text-forest"><CheckCircle2 size={18} /> Closed after review on {fmtDate(c.closure?.date)}</div>
              {c.closure?.summary && <p className="mt-3 text-sm text-slate-700">{c.closure.summary}</p>}
              <Button className="mt-4" variant="secondary" onClick={() => s.reopenCase(c.id)}>Reopen case</Button>
            </div>
          ) : (
            <>
              <ul className="space-y-2">
                {checks.map((x) => (
                  <li key={x.label} className={cx('flex items-start gap-2.5 rounded-xl p-2.5 text-sm', x.ok ? 'bg-forest-soft/60' : 'bg-slate-50')}>
                    {x.ok ? <CheckCircle2 size={17} className="mt-px shrink-0 text-forest" /> : <XCircle size={17} className="mt-px shrink-0 text-slate-400" />}
                    <div>
                      <div className={cx('font-medium', x.ok ? 'text-navy' : 'text-slate-600')}>{x.label}</div>
                      {!x.ok && <div className="text-xs text-slate-500">{x.fix}</div>}
                    </div>
                  </li>
                ))}
              </ul>
              <label className="mt-3 flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-200 p-2.5 text-sm">
                <input type="checkbox" className="mt-0.5 h-4 w-4 accent-[#246443]" checked={safe} onChange={(e) => setSafe(e.target.checked)} />
                <span className="text-navy">I confirm no safeguarding concern remains outstanding and the student knows how to seek help again.</span>
              </label>
              <div className="mt-3">
                <Field label="Review summary">
                  <textarea rows={3} className={inputCls} value={summary} onChange={(e) => setSummary(e.target.value)} placeholder="What was achieved, what (if anything) remains, and why this decision?" />
                </Field>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button icon={CheckCircle2} disabled={!canClose} onClick={() => s.closureReview(c.id, { outcome: 'Closed', summary })}>Close case</Button>
                <Button variant="secondary" disabled={summary.trim().length < 5} onClick={() => { s.closureReview(c.id, { outcome: 'Kept open', summary }); setSummary(''); }}>Keep open: needs unresolved</Button>
              </div>
              {!canClose && <p className="mt-2 text-xs text-slate-500">Closing requires every check above, the safeguarding confirmation and a short summary.</p>}
            </>
          )}
        </div>
      </Card>
    </div>
  );
}

