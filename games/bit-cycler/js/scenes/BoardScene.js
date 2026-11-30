import { GRADES, LEASE } from '../data/economy.js';
import { companyOf, shortClient } from '../data/companies.js';
import { programByName } from '../data/programs.js';
import { playContract } from '../flow.js';
import { BOARD_TOUR, BOARD_TOUR_ID, FIRST_DAY_ID, FIRST_DAY_TOUR, TIMECARD_TOUR, TIMECARD_TOUR_ID, TUTORIAL_QUESTION, TUTORIAL_REPLY } from '../data/tours.js';
import { formatClock, formatCount, formatDuration, formatHours, formatMoney } from '../format.js';
import { getProgress, setProgress, updateProgress } from '../save.js';
import { teaching, updateSettings } from '../settings.js';
import { UNITS } from '../sim/isa.js';
import { jobSheet } from '../sim/jobSheet.js';
import { showcaseLine } from '../sim/showcase.js';
import { contractSeconds, cpiFor, cpuLine, hasSeen, isLocked, isTight, isTutorial, jobItems, payFor, ratedMhz, withSeen } from '../sim/progress.js';
import { unreadCount } from '../sim/mail.js';
import { billOn, leaseOver, nextPayment, owed } from '../sim/lease.js';
import { statusLine } from '../sim/reputation.js';
import { THERMAL } from '../sim/thermal.js';
import { clockSeconds, DAY_END, DAY_SECONDS, DAY_START, dayOver, endDay, fitsToday, gradeName, shortDate, timeLeft, weekday } from '../sim/workday.js';
import { cssColor } from '../ui/eras.js';
import { Guide } from '../ui/guide.js';
import { ListMenu } from '../ui/list.js';
import { Screen } from '../ui/screen.js';
import { ALPHA, LAYOUT, TEXT } from '../ui/theme.js';
import { Box, panel } from '../ui/widgets.js';
import { bar, calendarPage, deadlineBar, stackedBar, timecard } from '../visual/asciiChart.js';
import { WIDTH } from '../visual/display.js';
const LIST_X = 48;
const LIST_W = 316;
const LIST_TOP = 118;
const ROW_H = 26;
/** The job sheet: the chosen contract in full. */
const SHEET_X = 400;
const SHEET_Y = 92;
const SHEET_W = LAYOUT.right - SHEET_X;
const SHEET_H = 362;
const SHEET_MID = SHEET_X + SHEET_W / 2;
/**
 * Where the job sheet's rows are: who it's for (the company's logo, with its
 * name and the job beside it) at the top; what matters for choosing (the
 * pay, the time against the deadline, the verdict) large in the middle; and
 * the details (the loop, its notes, the memory it uses, the time's working
 * out) small along the bottom.
 */
const SHEET_ROWS = {
    client: SHEET_Y + 16,
    job: SHEET_Y + 42,
    figures: SHEET_Y + 104,
    bar: SHEET_Y + 160,
    verdict: SHEET_Y + 178,
    when: SHEET_Y + 195,
    details: SHEET_Y + 226,
    working: SHEET_Y + SHEET_H - 18,
};
/** The company's logo: a box at the sheet's top left, kept for 7 lines so nothing moves between jobs; the name and the job sit to its right. */
const LOGO = { x: SHEET_X + 12, y: SHEET_Y + 10, w: 173, h: 84 };
const BESIDE_LOGO = LOGO.x + LOGO.w + 15;
/** The three big figures' middles, and the details' columns. */
const FIGURE_XS = [SHEET_MID - 170, SHEET_MID, SHEET_MID + 170];
/** The space between the details' two columns, which are centered together on the sheet. */
const DETAIL_GAP = 44;
const DETAIL_LINE = 14;
/** The memory map's heading, in lines below the details' top (under the notes). */
const MEMORY_ROW = 4.4;
/** The details' text: smaller and dimmer than what matters. */
const DETAIL_SIZE = TEXT.small - 1;
const DETAIL_ALPHA = 0.7;
/** Over the board, but under TICK (who points at it): the timecard as the day ends. */
const OVERLAY_DEPTH = 800;
/** The timecard's box: its middle and size, high enough that TICK fits under it to explain it. */
const CARD = { y: 236, w: 360, h: 230 };
/** The board's tours, by the id BRIEFS replays them with. */
const TOURS = { [BOARD_TOUR_ID]: BOARD_TOUR, [FIRST_DAY_ID]: FIRST_DAY_TOUR };
function standingOf(contract) {
    const progress = getProgress();
    if (isLocked(contract, progress))
        return 'locked';
    if (!fitsToday(contract, progress))
        return 'tomorrow';
    return isTight(contract, progress) ? 'tight' : 'ready';
}
/** What the row says for each standing, and whether it can be taken now. */
const STANDING = {
    ready: { value: 'OK', open: true },
    tight: { value: 'TIGHT', open: true },
    locked: { value: 'SLOW', open: false },
    tomorrow: { value: 'LATER', open: false },
};
/**
 * The contract board: today's offers, sized to your CPU, easy, fair and
 * stretch, listed by client and pay, with the chosen one's job sheet beside
 * them: the job, the loop that does it, the notes it plays, the memory it
 * uses, and how long your CPU would take for all of it (instructions x CPI x
 * clock period). Under the list, the calendar: the day and the clock on a
 * tear-off page, and the workday's hours (sim/workday.ts). Jobs your CPU couldn't finish by their
 * deadline are locked until it's faster, and those it couldn't finish
 * before 5:00 until tomorrow. LOG OFF ends the day with its timecard.
 */
export class BoardScene extends Screen {
    menu;
    contracts = [];
    sheet;
    message;
    guide;
    /** The workday bar along the bottom (showDay). */
    dayBar;
    /** Your status, under the money (sim/reputation.ts): only its name, the rates hidden. */
    reputation;
    /** Where the calendar starts, under the list (for TICK to point at). */
    calendarTop = 0;
    /** The lease's next payment, beside the calendar page (sim/lease.ts), and where it is (for TICK to point at). */
    leaseArea = { x: 0, y: 0, w: 0, h: 0 };
    /** The lease is over: the board hands over to the ending and draws nothing. */
    ended = false;
    /** Where the job sheet's two detail columns start, and how wide they are (they're centered together, so it depends on the job). */
    columns = { left: 0, leftW: 0, right: 0, rightW: 0 };
    /** The timecard over the board, while it's up (the day ending). */
    card;
    constructor() {
        super('board');
    }
    /** A restart (clocking out) reuses this scene: nothing from the last day carries over. */
    init() {
        this.card = undefined;
        this.ended = false;
    }
    /** `tour`: a tour to play even if it's been seen (BRIEFS on the main menu): the board's, or the first day's. */
    create(data) {
        const replayTour = data?.tour;
        this.setUp();
        const progress = getProgress();
        // The last Friday is over: the game has ended (a save continued after its ending comes back to it).
        if (leaseOver(progress.lease)) {
            this.ended = true;
            this.scene.start('end');
            return;
        }
        const worn = progress.chipMaxDial < THERMAL.maxDial ? `   CHIP WORN: MAX ${Math.round(progress.chipMaxDial * 100)}%` : '';
        // The CPU's line starts at the left, so your reputation fits under the money on the right.
        this.header('CONTRACT BOARD', `YOUR CPU: ${cpuLine(progress)}${worn}`).subtitle?.setOrigin(0, 0.5).setX(LAYOUT.left);
        this.corner(formatMoney(progress.money));
        this.reputation = this.text(LAYOUT.right, LAYOUT.subtitle, statusLine(progress.reputation), TEXT.subtitle).setOrigin(1, 0.5);
        // Grade by grade, easy first.
        this.contracts = GRADES.flatMap((grade) => progress.board.filter((c) => c.grade === grade.id));
        const rows = this.contracts.map((contract, i) => {
            const standing = STANDING[standingOf(contract)];
            const first = i === 0 || this.contracts[i - 1].grade !== contract.grade;
            return {
                label: shortClient(programByName(contract.program).client) ?? contract.program,
                middle: formatMoney(payFor(progress, contract)),
                value: standing.value,
                dim: !standing.open,
                group: first ? (isTutorial(contract) ? 'YOUR FIRST JOB' : gradeName(contract)) : undefined,
            };
        });
        this.menu = new ListMenu(this, this.era, { x: LIST_X, top: LIST_TOP, width: LIST_W, rowHeight: ROW_H, size: 15, middle: 58 });
        this.menu.setRows(rows, Math.max(0, this.contracts.findIndex((c) => STANDING[standingOf(c)].open)));
        // Clicking a row chooses it; clicking the chosen one takes it.
        rows.forEach((_, i) => {
            this.add
                .zone(LIST_X - 8, this.menu.rowY(i), LIST_W + 16, ROW_H)
                .setOrigin(0, 0.5)
                .setInteractive({ useHandCursor: true })
                .on('pointerdown', () => (i === this.menu.selected ? this.take() : this.choose(i - this.menu.selected)))
                // Hovering a job shows on the workday bar how long it would take.
                .on('pointerover', () => this.showDay(this.contracts[i]))
                .on('pointerout', () => this.showDay(this.contracts[this.menu.selected]));
        });
        panel(this, this.era, SHEET_X, SHEET_Y, SHEET_W, SHEET_H, 'JOB SHEET');
        this.sheet = this.add.container(0, 0);
        this.textAt(LIST_X, this.menu.rowY(rows.length - 1) + ROW_H + 8, 'FINISH LATE (A SLOPPY RUN): HALF PAY', TEXT.small - 1).setAlpha(ALPHA.subtitle);
        this.drawCalendar();
        this.message = this.messageLine();
        // Mail waiting shows on its key: [E] INBOX (2).
        const unread = unreadCount(progress);
        this.hints('[UP/DOWN] CHOOSE', '[ENTER] TAKE CONTRACT', '[L] LOG OFF', '[C] CALENDAR', unread > 0 ? `[E] INBOX (${unread})` : '[E] INBOX', '[S] SHOP', '[Q] MENU');
        this.drawSheet();
        this.showDay(this.contracts[this.menu.selected]);
        // The mouse leaving the game: back to the chosen job's estimate.
        this.input.on('gameout', () => this.showDay(this.contracts[this.menu.selected]));
        // The first visit: the guide shows the board around.
        this.guide = new Guide(this, this.era);
        // TICK's tours: the board on the first visit (the tutorial job alone), then the first day once the real jobs arrive.
        const tour = replayTour ?? (!teaching().tours ? undefined : !hasSeen(progress, BOARD_TOUR_ID) ? BOARD_TOUR_ID : !progress.board.some(isTutorial) && !hasSeen(progress, FIRST_DAY_ID) ? FIRST_DAY_ID : undefined);
        if (tour && TOURS[tour]) {
            this.guide.tour(TOURS[tour], (target) => this.where(target), () => updateProgress((p) => withSeen(p, tour)));
        }
        else if (dayOver(progress)) {
            // The last job used up the day's hours: its timecard.
            this.showTimecard();
        }
    }
    /**
     * The calendar under the list: a tear-off page with the day and the time,
     * and the workday's hours as a bar along the bottom.
     */
    drawCalendar() {
        const progress = getProgress();
        const top = this.menu.rowY(Math.max(0, this.contracts.length - 1)) + ROW_H + 34;
        this.calendarTop = top;
        const page = this.textAt(LIST_X, top, calendarPage(weekday(progress.day), shortDate(progress.day), formatClock(clockSeconds(progress))).join('\n'), TEXT.small).setLineSpacing(0);
        // Beside the page, the lease's next payment: what it is, and when.
        const next = nextPayment(progress.lease);
        if (next) {
            const carried = owed(progress.lease);
            const when = next.day === progress.day ? 'TODAY, AT LOG OFF' : `${weekday(next.day).slice(0, 3)} ${shortDate(next.day)}`;
            const lines = [`LEASE: PAYMENT ${next.n} OF ${LEASE.payments}`, `${formatMoney(next.bill)} DUE ${when}`, ...(carried > 0 ? [`(${formatMoney(carried)} OF IT OWED)`] : [])];
            const words = this.textAt(page.x + page.width + 28, top + page.height / 2, lines.join('\n'), TEXT.small).setOrigin(0, 0.5).setLineSpacing(4);
            if (next.day === progress.day || progress.money < next.bill)
                words.setColor(cssColor(this.era.accent));
            this.leaseArea = { x: words.x - 8, y: words.y - words.height / 2 - 6, w: words.width + 16, h: words.height + 12 };
        }
        this.dayBar = this.text(WIDTH / 2, LAYOUT.about, '', TEXT.small).setAlpha(ALPHA.about);
    }
    /**
     * The workday's hours along the bottom: those used (#), and how long the
     * chosen or hovered job would take, played perfectly (=), with when it would be done.
     */
    showDay(contract) {
        const progress = getProgress();
        const used = Math.min(DAY_SECONDS, progress.worked);
        const job = contract && !isTutorial(contract) ? contractSeconds(contract, progress) : 0;
        const hours = stackedBar([{ value: used, tone: 'good' }, { value: job, tone: 'warn' }], DAY_SECONDS, 30).text;
        const day = `${formatClock(DAY_START)} [${hours}] ${formatClock(DAY_END)}`;
        const words = job > 0 ? `THIS JOB: ${formatHours(job)}, DONE BY ${formatClock(clockSeconds(progress) + job)}` : `${formatHours(timeLeft(progress))} LEFT TODAY`;
        this.dayBar.setText(`${day}   ${words}`);
    }
    /**
     * The day's timecard, over the board: when it started and ended, the jobs
     * and the money. Enter clocks out (the next morning); before the day's
     * hours are used up, Esc goes back to work.
     */
    showTimecard() {
        if (this.card)
            return;
        const progress = getProgress();
        const over = dayOver(progress);
        const out = formatClock(clockSeconds(progress));
        const bill = billOn(progress.lease, progress.day);
        const lines = timecard({
            date: shortDate(progress.day),
            in: formatClock(DAY_START),
            out,
            jobs: progress.today.jobs,
            late: progress.today.late,
            earned: formatMoney(progress.today.earned),
            lease: bill === undefined ? undefined : formatMoney(bill),
        });
        const shade = this.add.rectangle(0, 0, WIDTH, 540, this.era.bg, 0.75).setOrigin(0).setDepth(OVERLAY_DEPTH).setInteractive();
        const box = new Box(this, this.era, WIDTH / 2, CARD.y, CARD.w, CARD.h, { strokeWidth: 2 }).setDepth(OVERLAY_DEPTH + 1);
        const title = this.text(WIDTH / 2, CARD.y - CARD.h / 2 + 24, over ? "THAT'S THE DAY" : 'LOG OFF?', TEXT.title - 4).setFontStyle('bold').setColor(cssColor(this.era.accent)).setDepth(OVERLAY_DEPTH + 2);
        const card = this.text(WIDTH / 2, CARD.y + 6, lines.join('\n'), TEXT.small).setLineSpacing(2).setDepth(OVERLAY_DEPTH + 2);
        const keys = this.text(WIDTH / 2, CARD.y + CARD.h / 2 - 18, over ? '[ENTER] CLOCK OUT' : '[ENTER] CLOCK OUT    [Q] KEEP WORKING', TEXT.hint).setAlpha(ALPHA.hint).setDepth(OVERLAY_DEPTH + 2);
        this.card = [shade, ...box.parts, title, card, keys];
        this.cue('confirm');
        // The first timecard: TICK says what it is.
        if (teaching().tours && !hasSeen(progress, TIMECARD_TOUR_ID)) {
            this.guide.tour(TIMECARD_TOUR, (target) => this.where(target), () => updateProgress((p) => withSeen(p, TIMECARD_TOUR_ID)));
        }
    }
    /** Clocks out: the timecard's day ends, and the board opens on the next morning. */
    clockOut() {
        const { progress } = endDay(getProgress(), Math.random);
        setProgress(progress);
        this.cue('confirm');
        // The last Friday's payment ends the game.
        if (leaseOver(progress.lease))
            this.scene.start('end');
        else
            this.scene.restart();
    }
    closeTimecard() {
        for (const part of this.card ?? [])
            part.destroy();
        this.card = undefined;
        this.cue('back');
    }
    update() {
        super.update();
        if (this.ended)
            return;
        this.guide.update(performance.now());
    }
    /** No pause menu over the timecard: Esc there goes back to work. */
    pauseItems() {
        return this.card ? undefined : this.places();
    }
    /** Where the parts of the board are, for the guide to point at. */
    where(target) {
        const inner = { x: SHEET_X + 6, w: SHEET_W - 12 };
        const bottom = this.menu.rowY(this.contracts.length - 1) + ROW_H / 2 + 4;
        const top = SHEET_ROWS.details;
        const areas = {
            list: { x: LIST_X - 12, y: LIST_TOP - 30, w: LIST_W + 24, h: bottom - LIST_TOP + 30 },
            job: { ...inner, y: LOGO.y - 4, h: SHEET_ROWS.figures + 50 - (LOGO.y - 4) },
            loop: { x: this.columns.left - 8, y: top - 6, w: this.columns.leftW + 16, h: 7 * DETAIL_LINE + 10 },
            notes: { x: this.columns.right - 8, y: top - 6, w: this.columns.rightW + 16, h: 4 * DETAIL_LINE + 8 },
            memory: { x: this.columns.right - 8, y: top + MEMORY_ROW * DETAIL_LINE - 6, w: this.columns.rightW + 16, h: 3 * DETAIL_LINE + 8 },
            time: { ...inner, y: SHEET_ROWS.figures - 6, h: SHEET_ROWS.when + 20 - (SHEET_ROWS.figures - 6) },
            calendar: { x: LIST_X - 12, y: this.calendarTop - 8, w: LAYOUT.right - LIST_X + 24, h: LAYOUT.about + 12 - (this.calendarTop - 8) },
            workday: { x: this.dayBar.x - this.dayBar.width / 2 - 8, y: LAYOUT.about - 13, w: this.dayBar.width + 16, h: 26 },
            card: { x: WIDTH / 2 - CARD.w / 2 - 6, y: CARD.y - CARD.h / 2 - 6, w: CARD.w + 12, h: CARD.h + 12 },
            lease: this.leaseArea,
            reputation: { x: this.reputation.x - this.reputation.width - 8, y: LAYOUT.subtitle - 12, w: this.reputation.width + 16, h: 24 },
        };
        return areas[target];
    }
    choose(delta) {
        if (delta === 0)
            return;
        this.menu.move(delta);
        this.message.setText('');
        this.drawSheet();
        this.showDay(this.contracts[this.menu.selected]);
    }
    /** The chosen contract's job sheet: what matters large in the middle, the details small along the bottom (SHEET_ROWS). */
    drawSheet() {
        this.sheet.removeAll(true);
        const contract = this.contracts[this.menu.selected];
        if (!contract)
            return;
        const progress = getProgress();
        const spec = programByName(contract.program);
        const job = jobSheet(contract.program);
        const standing = standingOf(contract);
        const seconds = contractSeconds(contract, progress);
        const add = (text) => {
            this.sheet.add(text);
            return text;
        };
        const centered = (y, content, size, alpha = 1) => add(this.textAt(SHEET_MID, y, content, size).setOrigin(0.5, 0).setAlpha(alpha));
        const detail = (x, y, content, alpha = DETAIL_ALPHA) => add(this.textAt(x, y, content, DETAIL_SIZE).setAlpha(alpha));
        const heading = (x, y, content) => detail(x, y, content, 0.8).setColor(cssColor(this.era.accent));
        // The warning color for every standing but ready: the danger red is hard to read on DOS blue.
        const color = cssColor(standing === 'ready' ? this.era.fg : this.colors.warn);
        // Who it's for, and the job in their words: beside the company's logo, or centered for a job of its own (the tutorial's).
        const company = companyOf(spec.client);
        const task = `${spec.verb} ${formatCount(jobItems(contract))} ${spec.unit}`;
        if (company) {
            // Any letter spacing makes Phaser draw a character at a time, so the modern era's font can't join "<=" or "==" into one sign;
            // the padding keeps the last line's underscores, which some fonts draw below the text's measured height.
            const logo = add(this.textAt(LOGO.x + LOGO.w / 2, LOGO.y + LOGO.h / 2, company.logo.join('\n'), TEXT.small).setOrigin(0.5).setLineSpacing(0).setLetterSpacing(0.01).setPadding({ bottom: 4 }));
            logo.setColor(cssColor(this.era.accent)).setScale(Math.min(1, LOGO.w / logo.width, LOGO.h / logo.height));
            add(this.textAt(BESIDE_LOGO, SHEET_ROWS.client, company.name, TEXT.body + 4).setFontStyle('bold'));
            add(this.textAt(BESIDE_LOGO, SHEET_ROWS.job, task, TEXT.body).setAlpha(0.85).setWordWrapWidth(SHEET_X + SHEET_W - 10 - BESIDE_LOGO));
        }
        else {
            centered(SHEET_ROWS.client, spec.client ?? spec.name, TEXT.body + 4).setFontStyle('bold');
            centered(SHEET_ROWS.job, task, TEXT.body, 0.85);
        }
        // The three figures that decide it: the pay, how long your CPU takes (played perfectly), and the deadline.
        const figures = [
            ['PAYS', formatMoney(payFor(progress, contract))],
            ['YOUR CPU TAKES', formatHours(seconds), color],
            ['DUE IN', formatHours(contract.deadline)],
        ];
        figures.forEach(([label, value, tint], i) => {
            add(this.textAt(FIGURE_XS[i], SHEET_ROWS.figures, label, TEXT.small).setOrigin(0.5, 0).setAlpha(ALPHA.subtitle));
            const big = add(this.textAt(FIGURE_XS[i], SHEET_ROWS.figures + 20, value, TEXT.title).setOrigin(0.5, 0).setFontStyle('bold'));
            if (tint)
                big.setColor(tint);
        });
        // The time against the deadline, what that means, and when it would be done.
        centered(SHEET_ROWS.bar, deadlineBar(seconds, contract.deadline, 40).text, TEXT.small).setColor(color);
        const lastDay = contract.expires <= progress.day;
        const verdict = {
            ready: 'YOUR CPU HAS TIME TO SPARE.',
            tight: 'TIGHT: PLAY CLEANLY OR BE LATE.',
            locked: 'TOO SLOW: A FASTER CPU FROM THE SHOP [S] CAN DO IT.',
            tomorrow: lastDay ? "NOT ENOUGH TIME LEFT TODAY, AND IT'S GONE TOMORROW." : "NOT ENOUGH TIME LEFT TODAY: LOG OFF [L], IT'S STILL HERE TOMORROW.",
        }[standing];
        centered(SHEET_ROWS.verdict, verdict, TEXT.small).setColor(color);
        const offer = isTutorial(contract) ? '' : lastDay ? 'LAST DAY ON OFFER' : 'ON OFFER TILL TOMORROW';
        const done = standing === 'ready' || standing === 'tight' ? `DONE BY ${formatClock(clockSeconds(progress) + (isTutorial(contract) ? 0 : seconds))}` : '';
        centered(SHEET_ROWS.when, [done, offer].filter(Boolean).join('   '), TEXT.small, ALPHA.subtitle);
        // The details: a rule, then the loop the song plays, the notes it sends down each lane, and the memory it uses.
        // A job dealt to show off one of your parts says what the part saves on it, in the middle of the rule.
        const ruleY = SHEET_ROWS.details - 13;
        const note = showcaseLine(contract, progress);
        if (note) {
            const words = add(this.textAt(SHEET_MID, ruleY, ` ${note} `, DETAIL_SIZE).setOrigin(0.5, 0).setColor(cssColor(this.era.accent)));
            const dashes = '-'.repeat(Math.max(0, Math.floor((60 - note.length - 2) / 2)));
            add(this.textAt(SHEET_MID - words.width / 2, ruleY, dashes, DETAIL_SIZE).setOrigin(1, 0).setAlpha(0.35));
            add(this.textAt(SHEET_MID + words.width / 2, ruleY, dashes, DETAIL_SIZE).setOrigin(0, 0).setAlpha(0.35));
        }
        else {
            add(this.textAt(SHEET_MID, ruleY, '-'.repeat(60), DETAIL_SIZE).setOrigin(0.5, 0).setAlpha(0.35));
        }
        const top = SHEET_ROWS.details;
        // Each column is drawn at x = 0, measured, then both are moved so they sit centered together.
        const left = [heading(0, top, `THE LOOP, RUN ${job.loopRuns} TIMES`), ...job.loop.map((code, i) => detail(0, top + (i + 1) * DETAIL_LINE, code))];
        const total = UNITS.reduce((sum, unit) => sum + job.notes[unit], 0);
        // Which memory it reads and writes: one character per address (per number, for wider data).
        const memory = top + MEMORY_ROW * DETAIL_LINE;
        const strip = (marks) => marks.map((on) => (on ? '#' : '.')).join('');
        const right = [
            heading(0, top, `${total} NOTES IN THE SONG`),
            ...UNITS.map((unit, i) => detail(0, top + (i + 1) * DETAIL_LINE, `${unit.padEnd(6)} ${bar(job.notes[unit], total, 8)} ${job.notes[unit]}`)),
            // No wider than the marks under it (39 characters), so the columns stay inside the sheet.
            heading(0, memory, job.itemBytes > 1 ? `MEMORY: ADDRESSES 0-${job.reads.length * job.itemBytes - 1}, ${job.itemBytes} BYTES A MARK` : `MEMORY IT USES: ADDRESSES 0-${job.reads.length - 1}`),
            detail(0, memory + DETAIL_LINE, `READS  ${strip(job.reads)}`),
            detail(0, memory + 2 * DETAIL_LINE, `WRITES ${strip(job.writes)}`),
        ];
        const widest = (texts) => Math.max(...texts.map((text) => text.width));
        const [leftW, rightW] = [widest(left), widest(right)];
        const start = Math.round(SHEET_MID - (leftW + DETAIL_GAP + rightW) / 2);
        this.columns = { left: start, leftW, right: start + leftW + DETAIL_GAP, rightW };
        for (const text of left)
            text.setX(this.columns.left);
        for (const text of right)
            text.setX(this.columns.right);
        // How the time is worked out: instructions x CPI x clock period.
        const period = formatDuration(1 / (ratedMhz(progress) * 1e6));
        detail(SHEET_MID, SHEET_ROWS.working, `TIME = ${formatCount(contract.instructions)} INSTRUCTIONS x CPI ${cpiFor(contract.program, progress).toFixed(2)} x ${period} = ${formatDuration(seconds)}`).setOrigin(0.5, 0);
    }
    take() {
        const contract = this.contracts[this.menu.selected];
        if (!contract)
            return;
        const standing = standingOf(contract);
        if (!STANDING[standing].open) {
            this.cue('error');
            this.message.setText(standing === 'tomorrow'
                ? `IT WOULD RUN PAST ${formatClock(DAY_END)}: TAKE A SMALLER JOB, OR LOG OFF [L] AND START FRESH`
                : 'TOO SLOW FOR THIS JOB: A FASTER CLOCK OR NEW PARTS IN THE SHOP [S] WILL GET YOU THERE');
            return;
        }
        this.cue('confirm');
        if (isTutorial(contract)) {
            this.askTutorial(contract);
            return;
        }
        this.menu.press(() => playContract(this, contract));
    }
    /**
     * A new game's first job: TICK asks how much to teach (every instruction up
     * close, each new part, or nothing), keeps the answer in the settings, then the job starts.
     */
    askTutorial(contract) {
        const { say, mood, choices } = TUTORIAL_QUESTION;
        this.guide.ask({
            say,
            mood,
            choices: choices.map((choice) => choice.answer),
            done: (i) => {
                const { level } = choices[i];
                updateSettings({ tutorial: level });
                this.guide.tour(TUTORIAL_REPLY[level], (target) => this.where(target), () => playContract(this, contract));
            },
        });
    }
    onKey(key, event) {
        // TICK's tour: Enter shows the rest of the words, then goes on (a held-down key doesn't race through).
        if (this.guide.waiting) {
            if (key === 'Enter' && !event.repeat)
                this.guide.next();
            else if (key === 'ArrowUp' || key === 'ArrowDown')
                this.guide.move(key === 'ArrowUp' ? -1 : 1);
            return key !== 'M';
        }
        // The timecard: Enter clocks out; Esc (or Q) goes back to work if the day isn't over.
        if (this.card) {
            if (key === 'Enter' && !event.repeat)
                this.clockOut();
            else if ((key === 'Escape' || key === 'Q') && !dayOver(getProgress()))
                this.closeTimecard();
            return true;
        }
        if (this.menu.busy)
            return true;
        if (key === 'L')
            this.showTimecard();
        else if (key === 'C') {
            this.cue('confirm');
            this.scene.start('calendar');
        }
        else if (key === 'E') {
            this.cue('confirm');
            this.scene.start('inbox');
        }
        else if (key === 'ArrowUp')
            this.choose(-1);
        else if (key === 'ArrowDown')
            this.choose(1);
        else if (key === 'Enter' || key === ' ')
            this.take();
        else if (key === 'S') {
            this.cue('confirm');
            this.scene.start('shop');
        }
        else
            return false;
        return true;
    }
}
//# sourceMappingURL=BoardScene.js.map