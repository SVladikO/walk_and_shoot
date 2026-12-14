/**
 * Damage numbers: when the player, an enemy, an animal or a critter loses health,
 * "-12" pops up over its health bar and floats 10 px up while it fades.
 * Health is compared frame to frame, so every kind of damage shows (bullets, blasts, bites, fire, lightning).
 */
const RISE = 10;           // px above the health bar the number floats to
const TIME = 900;          // ms on screen
const MERGE_TIME = 220;    // ms - hits this close together on one unit add up into one number
const DAMAGE_COLOR = '#ff4a3d';   // the same red for everyone: player, gangsters, animals, critters

export class DamageNumbers {
    constructor() {
        this.reset();
    }

    reset() {
        this.seen = new WeakMap();   // unit -> health last frame
        this.list = [];              // {unit, amount, at}
    }

    /** Compare each unit's health with last frame and pop a number for every loss. */
    scan(units, now) {
        units.forEach(unit => {
            if (!unit) return;
            const health = Math.max(0, unit.health);
            const before = this.seen.get(unit);
            this.seen.set(unit, health);
            if (before === undefined || health >= before) return;
            const lost = before - health;
            const last = this.list.find(item => item.unit === unit && now - item.at < MERGE_TIME);
            if (last) {
                last.amount += lost;
            } else {
                this.list.push({unit, amount: lost, at: now});
            }
        });
    }

    /** isShown(unit): is the unit (or its body) on screen and seen by the player. */
    draw(ctx, now, isShown) {
        this.list = this.list.filter(item => now - item.at < TIME);
        this.list.forEach(item => {
            const {unit} = item;
            if (!isShown(unit)) return;
            const t = (now - item.at) / TIME;
            const top = unit.barTop ?? unit.y - (unit.radius || 30) - 30;
            const y = top - 4 - RISE * Math.min(1, t * 1.6);   // quick up, then hangs while fading
            const pop = 1 + 0.4 * Math.max(0, 1 - t * 6);
            const text = `-${Math.max(1, Math.round(item.amount))}`;
            ctx.save();
            ctx.globalAlpha = t < 0.6 ? 1 : 1 - (t - 0.6) / 0.4;
            ctx.translate(unit.x, y);
            ctx.scale(pop, pop);
            ctx.font = `bold 16px 'Bebas Neue', 'Oswald', Impact, sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'bottom';
            ctx.lineJoin = 'round';
            ctx.lineWidth = 4;
            ctx.strokeStyle = 'rgba(26, 20, 18, 0.9)';
            ctx.strokeText(text, 0, 0);
            ctx.fillStyle = DAMAGE_COLOR;
            ctx.fillText(text, 0, 0);
            ctx.restore();
        });
    }
}
