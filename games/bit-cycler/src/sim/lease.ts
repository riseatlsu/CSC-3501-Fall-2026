// The lease: the campaign's goal, one home for its rules (the numbers are
// LEASE in data/economy.ts). Smallware's computers are leased, and the lease
// is paid on each of the six Fridays after the game starts, when the day
// ends (sim/workday.ts endDay). Each payment is half again the last; what
// the money can't cover carries over to the next Friday. Once the last
// Friday is over, so is the game (scenes/EndScene.ts), paid in full or not.

import { LEASE } from '../data/economy.ts';
import { formatMoney } from '../format.ts';
import { cpuLine, type Progress } from './progress.ts';
import { statusLine } from './reputation.ts';
import { calendarDate } from './workday.ts';

/** The lease as a save keeps it: the day it started, and what was paid on each payment day so far, oldest first. */
export type Lease = { readonly start: number; readonly paid: readonly number[] };

/** Payment `n`'s own amount (1 to LEASE.payments), before anything carried over: $350, then half again each week. */
export function paymentAmount(n: number): number {
  return Math.round(LEASE.first * LEASE.growth ** (n - 1));
}

/** The days the payments fall due: the first LEASE.payments Fridays after the lease starts. */
export function paymentDays(lease: Lease): number[] {
  let friday = lease.start + 1;
  while (calendarDate(friday).weekday !== LEASE.weekday) friday++;
  return Array.from({ length: LEASE.payments }, (_, i) => friday + 7 * i);
}

/** Every payment's amount added up: what the whole lease costs. */
export function leaseTotal(): number {
  return Array.from({ length: LEASE.payments }, (_, i) => paymentAmount(i + 1)).reduce((sum, amount) => sum + amount, 0);
}

/** What was due on the payment days so far but not paid: it's added to the next Friday's bill. */
export function owed(lease: Lease): number {
  const due = lease.paid.reduce((sum, _, i) => sum + paymentAmount(i + 1), 0);
  return due - lease.paid.reduce((sum, paid) => sum + paid, 0);
}

/** The next payment: its number, the day it's due, and the bill (its own amount and anything carried over); none once all are made. */
export function nextPayment(lease: Lease): { readonly n: number; readonly day: number; readonly bill: number } | undefined {
  const n = lease.paid.length + 1;
  if (n > LEASE.payments) return undefined;
  return { n, day: paymentDays(lease)[n - 1], bill: paymentAmount(n) + owed(lease) };
}

/** The payments still to make, each with its day and bill: the next one with anything carried over, the later ones at their own amounts (the calendar marks them all). */
export function paymentsLeft(lease: Lease): { readonly n: number; readonly day: number; readonly bill: number }[] {
  const next = nextPayment(lease);
  if (!next) return [];
  const days = paymentDays(lease);
  return [next, ...days.slice(next.n).map((day, i) => ({ n: next.n + 1 + i, day, bill: paymentAmount(next.n + 1 + i) }))];
}

/** The bill due on `day`, if it's the next payment day (for the timecard and paying it). */
export function billOn(lease: Lease, day: number): number | undefined {
  const next = nextPayment(lease);
  return next && next.day === day ? next.bill : undefined;
}

/**
 * Pays the lease as `progress.day` ends, if it's a payment day: as much of
 * the bill as the money covers (what's short carries over). Any other day:
 * the same progress.
 */
export function payLease(progress: Progress): Progress {
  const bill = billOn(progress.lease, progress.day);
  if (bill === undefined) return progress;
  const paid = Math.min(bill, Math.max(0, progress.money));
  return { ...progress, money: progress.money - paid, lease: { ...progress.lease, paid: [...progress.lease.paid, paid] } };
}

/** The last payment day is over: the game has ended. */
export function leaseOver(lease: Lease): boolean {
  return lease.paid.length >= LEASE.payments;
}

/** How the lease went, for the ending: paid in full or not, what was paid, and what was still owed. */
export function leaseOutcome(lease: Lease): { readonly paidInFull: boolean; readonly paid: number; readonly owed: number; readonly total: number } {
  const short = owed(lease);
  return { paidInFull: leaseOver(lease) && short === 0, paid: lease.paid.reduce((sum, paid) => sum + paid, 0), owed: short, total: leaseTotal() };
}

/** A save's lease, checked: an old save's starts on the day it's loaded (so it gets all six Fridays), and nothing out of range survives. */
export function cleanLease(value: unknown, today: number): Lease {
  if (typeof value !== 'object' || value === null) return { start: today, paid: [] };
  const { start, paid } = value as { start?: unknown; paid?: unknown };
  return {
    start: typeof start === 'number' && Number.isFinite(start) && start >= 1 ? Math.round(start) : today,
    paid: Array.isArray(paid)
      ? paid
          .filter((each): each is number => typeof each === 'number' && Number.isFinite(each))
          .map((each, i) => Math.round(Math.min(Math.max(0, each), paymentAmount(i + 1) * 100)))
          .slice(0, LEASE.payments)
      : [],
  };
}

/** The ending's words (scenes/EndScene.ts): its title and subtitle, the story, and a summary as label and value rows. */
export type Ending = { readonly paidInFull: boolean; readonly title: string; readonly subtitle: string; readonly story: string; readonly rows: readonly (readonly [string, string])[] };

/** How the game ended, in words: congratulations if the lease was paid in full, the computers carried out if not. */
export function ending(progress: Progress): Ending {
  const outcome = leaseOutcome(progress.lease);
  const inFull = progress.lease.paid.filter((paid, i) => paid >= paymentAmount(i + 1)).length;
  const rows: [string, string][] = [
    ['LEASE PAID', `${formatMoney(outcome.paid)} OF ${formatMoney(outcome.total)}`],
    ['STILL OWED', formatMoney(outcome.owed)],
    ['FRIDAYS PAID IN FULL', `${inFull} OF ${LEASE.payments}`],
    ['MONEY LEFT', formatMoney(progress.money)],
    ['SMALLWARE', statusLine(progress.reputation)],
    ['YOUR CPU', cpuLine(progress)],
  ];
  return outcome.paidInFull
    ? {
        paidInFull: true,
        title: 'CONGRATULATIONS!',
        subtitle: 'THE LEASE IS PAID IN FULL',
        story: `${LEASE.payments} Fridays, ${LEASE.payments} payments, not a dollar short. Ironclad Leasing signed the computers over to Smallware this morning, and Jo framed the last receipt. Smallware is here to stay, and so are you.`,
        rows,
      }
    : {
        paidInFull: false,
        title: 'GAME OVER',
        subtitle: "THE LEASE WASN'T PAID",
        story: `Smallware ended the lease still owing ${formatMoney(outcome.owed)}. On Monday morning two movers from Ironclad Leasing carried the computers out, yours last. Jo kept the coffee machine. Better luck with the next lease.`,
        rows,
      };
}
