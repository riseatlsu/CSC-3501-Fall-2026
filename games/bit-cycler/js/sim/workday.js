import { GRADES, WORKDAY } from '../data/economy.js';
import { companyOf, shortClient } from '../data/companies.js';
import { deliverMail } from './mail.js';
import { formatClock, formatMoney } from '../format.js';
import { programByName } from '../data/programs.js';
import { contractSeconds, fillBoard, isTutorial, payFor, settleJob } from './progress.js';
import { payLease, paymentsLeft } from './lease.js';
import { afterDay } from './reputation.js';
// The calendar: one home for the workday (the decisions are in CHANGELOG.md,
// 2026-11-01). A day is WORKDAY.hours of your CPU's time, from 9:00. Time
// passes only as jobs are finished (each takes its job time, at the pace it
// was played) and when you log off; a job a perfect run couldn't finish
// before the end of the day is locked until tomorrow. Ending the day closes
// its timecard (remembered in the day history), drops the offers whose last
// day it was, and deals new ones. Day 1 is Monday, November 1 (WORKDAY.firstDay);
// the calendar screen shows the month, each day's record and its events.
/** Seconds in a workday, and when it starts and ends (seconds since midnight). */
export const DAY_SECONDS = WORKDAY.hours * 3600;
export const DAY_START = WORKDAY.startHour * 3600;
export const DAY_END = DAY_START + DAY_SECONDS;
/** The days' names, Monday first, and the months'. */
export const WEEKDAYS = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'];
export const MONTHS = ['JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'];
const DAY_MS = 86_400_000;
const FIRST_DAY_MS = Date.UTC(WORKDAY.firstDay.year, WORKDAY.firstDay.month, WORKDAY.firstDay.date);
export function calendarDate(day) {
    const at = new Date(FIRST_DAY_MS + (day - 1) * DAY_MS);
    return { year: at.getUTCFullYear(), month: at.getUTCMonth(), date: at.getUTCDate(), weekday: (at.getUTCDay() + 6) % 7 };
}
/** The game day that falls on a date (0 or less: before the game began). */
export function dayOn(year, month, date) {
    return Math.round((Date.UTC(year, month, date) - FIRST_DAY_MS) / DAY_MS) + 1;
}
export function weekday(day) {
    return WEEKDAYS[calendarDate(day).weekday];
}
/** "NOV 3". */
export function shortDate(day) {
    const { month, date } = calendarDate(day);
    return `${MONTHS[month].slice(0, 3)} ${date}`;
}
/**
 * The month that `day` falls in, as weeks from Monday to Sunday of game
 * days (null in the cells before the 1st and after the last).
 */
export function monthWeeks(day) {
    const { year, month } = calendarDate(day);
    const first = dayOn(year, month, 1);
    const length = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    const cells = [...Array(calendarDate(first).weekday).fill(null), ...Array.from({ length }, (_, i) => first + i)];
    while (cells.length % 7 !== 0)
        cells.push(null);
    return Array.from({ length: cells.length / 7 }, (_, week) => cells.slice(week * 7, week * 7 + 7));
}
/** Seconds since midnight now: the day's start plus the seconds worked. */
export function clockSeconds(progress) {
    return DAY_START + progress.worked;
}
/** Seconds of today's workday left (0 once it's over, overtime included). */
export function timeLeft(progress) {
    return Math.max(0, DAY_SECONDS - progress.worked);
}
/** Today's hours are used up: the day is over, and its timecard is due. */
export function dayOver(progress) {
    return progress.worked >= DAY_SECONDS;
}
/** A perfect run of the job would finish before the end of today (the tutorial job always fits: it takes no time to speak of). */
export function fitsToday(contract, progress) {
    return isTutorial(contract) || contractSeconds(contract, progress) <= timeLeft(progress);
}
/**
 * A real run of a job finished: it pays (half if `late`, at the reputation it
 * was played on), reputation takes the job's change, a new offer takes its
 * place on the board (it never runs out), the clock moves on by the job's
 * time as played (`seconds`; past 5:00 it's overtime, and the day is over),
 * and the day's tally counts it. A job no longer on the board (finished
 * already) changes nothing and settles nothing.
 */
export function finishJob(progress, contract, seconds, late, random) {
    if (!progress.board.some((c) => c.id === contract.id))
        return { progress };
    const job = settleJob(progress, contract, late);
    const today = {
        jobs: progress.today.jobs + 1,
        late: progress.today.late + (late ? 1 : 0),
        earned: progress.today.earned + job.pay,
    };
    // The job counts for its company (the tutorial's bakery is none), whose thanks may now be due.
    const company = companyOf(programByName(contract.program).client)?.id;
    const paid = {
        ...progress,
        money: progress.money + job.pay,
        reputation: job.reputation.after,
        companyJobs: company ? { ...progress.companyJobs, [company]: (progress.companyJobs[company] ?? 0) + 1 } : progress.companyJobs,
        board: progress.board.filter((c) => c.id !== contract.id),
        worked: progress.worked + seconds,
        today,
    };
    return { progress: deliverMail(fillBoard(paid, random)), job };
}
/**
 * Ends the day (logging off, or its hours used up): its timecard, the lease
 * if it's a Friday it's due (sim/lease.ts), then the next morning: offers on
 * their last day go, new ones are dealt (sized to the CPU now), and the tally
 * starts again.
 */
export function endDay(ending, random) {
    const timecard = { ...ending.today, day: ending.day, out: clockSeconds(ending) };
    const progress = payLease(ending);
    const day = progress.day + 1;
    const board = progress.board.filter((contract) => contract.expires >= day);
    const history = [...progress.history, timecard].slice(-WORKDAY.historyDays);
    const morning = fillBoard({ ...progress, day, worked: 0, today: { jobs: 0, late: 0, earned: 0 }, board, history, reputation: afterDay(progress.reputation) }, random);
    return { progress: deliverMail(morning), timecard };
}
/** "MONDAY NOV 1, 1:40 PM": the date and time, for the boot report and the save slots. */
export function dateLine(progress) {
    return `${weekday(progress.day)} ${shortDate(progress.day)}, ${formatClock(clockSeconds(progress))}`;
}
/** A finished day's record, if the calendar still remembers it. */
export function recordOf(progress, day) {
    return progress.history.find((record) => record.day === day);
}
/**
 * What's marked on a day from today on: a lease payment (first, so a day's
 * box shows it: the next one with anything carried over), and the offers on
 * the board whose last day it is, each by who it's from and what it pays now.
 */
export function eventsOn(progress, day) {
    if (day < progress.day)
        return [];
    const events = [];
    const payment = paymentsLeft(progress.lease).find((each) => each.day === day);
    if (payment)
        events.push({ kind: 'lease', n: payment.n, bill: formatMoney(payment.bill) });
    const ending = progress.board.filter((contract) => contract.expires === day && !isTutorial(contract));
    const offer = (contract) => `${shortClient(programByName(contract.program).client) ?? contract.program} ${formatMoney(payFor(progress, contract))}`;
    if (ending.length > 0)
        events.push({ kind: 'offers-end', offers: ending.map(offer) });
    return events;
}
/** A grade's heading on the board (GRADES). */
export function gradeName(contract) {
    return GRADES.find((grade) => grade.id === contract.grade)?.name ?? '';
}
//# sourceMappingURL=workday.js.map