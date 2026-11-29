import { getProgress, newGame } from '../save.js';
import { ending } from '../sim/lease.js';
import { cssColor } from '../ui/eras.js';
import { Screen } from '../ui/screen.js';
import { ALPHA, LAYOUT, TEXT } from '../ui/theme.js';
import { frame, spread } from '../visual/asciiChart.js';
import { WIDTH } from '../visual/display.js';
/** How wide the summary's rows are, in characters. */
const SUMMARY_WIDTH = 52;
/**
 * The game's end, once the lease's last Friday is over (sim/lease.ts): a
 * congratulations if Smallware paid it in full, or the computers carried
 * out if not, the story of it, and a summary of the campaign. The save
 * stays ended (continuing it comes back here); Enter goes to the main menu,
 * N starts a new game in the same slot.
 */
export class EndScene extends Screen {
    constructor() {
        super('end');
    }
    create() {
        this.setUp();
        const progress = getProgress();
        const words = ending(progress);
        this.header(words.title, words.subtitle).title.setColor(cssColor(this.era.accent));
        this.text(WIDTH / 2, 186, words.story, TEXT.body).setWordWrapWidth(720).setAlign('center').setLineSpacing(4);
        const rows = words.rows.map(([label, value]) => spread(label, value.slice(0, SUMMARY_WIDTH - label.length - 2), SUMMARY_WIDTH));
        this.text(WIDTH / 2, 346, frame(rows).join('\n'), TEXT.small).setLineSpacing(2);
        this.text(WIDTH / 2, LAYOUT.about, 'THANK YOU FOR PLAYING BIT CYCLER', TEXT.small).setAlpha(ALPHA.about);
        this.hints('[ENTER] MAIN MENU', '[N] NEW GAME');
        this.cue(words.paidInFull ? 'buy' : 'error');
    }
    onKey(key, event) {
        if (event.repeat)
            return true;
        if (key === 'Enter' || key === 'Escape' || key === 'Q') {
            this.cue('confirm');
            this.scene.start('title');
            return true;
        }
        if (key === 'N') {
            // A new campaign in this slot, from TICK's tutorial job.
            newGame();
            this.cue('confirm');
            this.scene.start('board');
            return true;
        }
    }
}
//# sourceMappingURL=EndScene.js.map