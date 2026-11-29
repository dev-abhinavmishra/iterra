import { useMemo } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { selectTermCourses, useFolio } from '../store';
import { calendarEvents, monthDates, monthLabel, shiftMonth } from '../lib/monthCalendar';
import { courseColorVar } from '../lib/colors';
import { fromISODate, fmtTime12, localTimeHHMM } from '../lib/utils';
import type { ISODate } from '../lib/types';

export function MonthCalendar({ anchor, onAnchorChange, onInspect, today, navigation = false, onDaySelect }: {
  anchor: ISODate; onAnchorChange: (date: ISODate) => void; onInspect: (id: string) => void; today: ISODate; navigation?: boolean; onDaySelect?: (date: ISODate) => void;
}) {
  const courses = useFolio(useShallow(selectTermCourses));
  const commitments = useFolio(s => s.commitments);
  const blocks = useFolio(s => s.blocks);
  const weekStartsOn = useFolio(s => s.settings.weekStartsOn);
  const selected = anchor;
  const days = useMemo(() => monthDates(anchor, weekStartsOn), [anchor, weekStartsOn]);
  const events = useMemo(() => calendarEvents(courses, commitments, blocks), [courses, commitments, blocks]);
  const selectedEvents = events.get(selected) ?? [];
  const weekdays = weekStartsOn === 1 ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const setDate = (date: ISODate) => { onAnchorChange(date); onDaySelect?.(date); };
  const prettyDate = (date: ISODate) => fromISODate(date).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
  return (
    <section className="syl-month" aria-label="Monthly schedule">
      {navigation && <div className="syl-month-head"><div><span className="syl-month-kicker">TERM CALENDAR</span><h2 className="syl-month-title">{monthLabel(anchor)}</h2></div><div className="syl-month-controls"><button type="button" onClick={() => onAnchorChange(shiftMonth(anchor, -1))} aria-label="Previous month"><ChevronLeft size={16} /></button><button type="button" className="syl-month-now" onClick={() => onAnchorChange(today)}>Today</button><button type="button" onClick={() => onAnchorChange(shiftMonth(anchor, 1))} aria-label="Next month"><ChevronRight size={16} /></button></div></div>}
      <div className="syl-month-grid" aria-label={monthLabel(anchor)}>
        {weekdays.map(day => <div className="syl-month-weekday" key={day} aria-hidden="true">{day}</div>)}
        {days.map(date => {
          const items = events.get(date) ?? [];
          const inMonth = date.slice(0, 7) === anchor.slice(0, 7);
          return <button type="button" key={date} className={`syl-month-day${date === selected ? ' is-selected' : ''}${date === today ? ' is-today' : ''}${!inMonth ? ' is-outside' : ''}`} onClick={() => setDate(date)} aria-pressed={date === selected} aria-current={date === today ? 'date' : undefined} aria-label={`${onDaySelect ? 'Move selected study block to ' : ''}${prettyDate(date)}${date === today ? ', today' : ''}, ${items.length} ${items.length === 1 ? 'item' : 'items'}`}>
            <span className="syl-month-daytop"><span className="syl-month-number">{Number(date.slice(8))}</span>{items.length > 0 && <span className="syl-month-count">{items.length}</span>}</span>
            <span className="syl-month-preview">{items.slice(0, 2).map(item => <span className="syl-month-item" key={`${item.kind}-${item.id}`}><i style={{ background: courseColorVar(item.course.color) }} /><span>{item.title}</span></span>)}{items.length > 2 && <span className="syl-month-more">+{items.length - 2} more</span>}</span>
            {items.length > 0 && <span className="syl-month-dots" aria-hidden="true">{items.slice(0, 3).map(item => <i key={`${item.kind}-${item.id}`} style={{ background: courseColorVar(item.course.color) }} />)}</span>}
          </button>;
        })}
      </div>
      <div className="syl-month-detail" aria-live="polite"><div className="syl-month-detail-head"><div><span className="syl-month-kicker">SELECTED DAY</span><h3>{prettyDate(selected)}</h3></div><span className="syl-month-detail-count">{selectedEvents.length} {selectedEvents.length === 1 ? 'item' : 'items'}</span></div>
        {selectedEvents.length === 0 ? <p className="syl-month-empty">Nothing scheduled or due on this day.</p> : <ul className="syl-month-events">{selectedEvents.map(item => <li key={`${item.kind}-${item.id}`}><button type="button" onClick={() => onInspect(item.commitmentId)}><span className="syl-month-event-dot" style={{ background: courseColorVar(item.course.color) }} /><span className="syl-month-event-body"><strong>{item.title}</strong><small>{item.course.code} · {item.kind === 'due' ? `${selected < today ? 'Overdue' : 'Due'} · ${fmtTime12(localTimeHHMM(item.time))}` : `${fmtTime12(item.time)} · Study block${item.state === 'done' ? ' · Done' : ''}`}</small></span><span className="syl-month-event-arrow" aria-hidden="true">↗</span></button></li>)}</ul>}
      </div>
    </section>
  );
}
