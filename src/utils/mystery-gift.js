/**
 * Mystery gifts: a glowing blue zone on the ground with a strange gift box in the middle.
 * Step into the zone to take it. Nobody knows what is inside:
 *   health    - +40% of max health at once
 *   grenades  - +1..2 grenades
 *   mine      - +1 mine
 *   lightning - a curse: two lightning strikes take half of the health
 * Each level has 1-3 of them (more on bigger maps), away from the player start and the exit.
 */
export const GIFT_ZONE_RADIUS = 42;      // px - stepping this close to the box takes it
const TEXT_TIME = 1600;                  // ms the "what was inside" text floats

export const GIFT = {
    HEALTH: 'HEALTH',
    GRENADES: 'GRENADES',
    MINE: 'MINE',
    LIGHTNING: 'LIGHTNING',
};

const CHANCES = [
    [GIFT.HEALTH, 0.3],
    [GIFT.GRENADES, 0.25],
    [GIFT.MINE, 0.25],
    [GIFT.LIGHTNING, 0.2],
];

export const GIFT_HEAL_SHARE = 0.4;      // of max health

const MIN_CELLS_FROM_START = 5;          // grid steps between the player start and a gift

/** What is inside: picked when the gift is opened. */
export function rollGift() {
    let roll = Math.random();
    for (const [type, chance] of CHANCES) {
        roll -= chance;
        if (roll < 0) return type;
    }
    return GIFT.HEALTH;
}

/**
 * Gift spots for a level: free cells the player can walk to, not near the start,
 * not on the exit door and not on top of each other.
 */
export function createGifts(grid, startIndex, avoid = []) {
    const cells = grid.cols * grid.rows;
    const count = cells > 900 ? 3 : cells > 400 ? 2 : 1;
    // walking distance from the start (BFS over free cells)
    const steps = new Map([[startIndex, 0]]);
    const queue = [startIndex];
    for (let i = 0; i < queue.length; i++) {
        grid.neighbors(queue[i]).forEach(next => {
            if (!steps.has(next)) {
                steps.set(next, steps.get(queue[i]) + 1);
                queue.push(next);
            }
        });
    }
    const options = [...steps.keys()].filter(index => steps.get(index) >= MIN_CELLS_FROM_START && !avoid.includes(index));
    const gifts = [];
    for (let guard = 0; gifts.length < count && options.length && guard < 200; guard++) {
        const index = options.splice(Math.floor(Math.random() * options.length), 1)[0];
        const spot = grid.center(index);
        const minGap = Math.min(grid.stepX, grid.stepY) * 4;
        if (gifts.some(gift => Math.hypot(gift.x - spot.x, gift.y - spot.y) < minGap)) continue;
        gifts.push({...spot, index, seed: Math.random() * 1000, takenAt: null, type: null});
    }
    return gifts;
}

export function isInGiftZone(gift, x, y) {
    return !gift.takenAt && Math.hypot(gift.x - x, gift.y - y) <= GIFT_ZONE_RADIUS;
}

const LOOK = {
    [GIFT.HEALTH]: {color: '#7dffb5'},
    [GIFT.GRENADES]: {color: '#f6e9cf'},
    [GIFT.MINE]: {color: '#f6e9cf'},
    [GIFT.LIGHTNING]: {color: '#8fb8ff'},
};

/** The blue zone with the gift box, or the floating text once it was opened. */
export function drawGift(ctx, gift, now) {
    if (gift.takenAt) {
        const t = (now - gift.takenAt) / TEXT_TIME;
        if (t >= 1) return;
        drawGiftOpening(ctx, gift, now, t);
        return;
    }
    const pulse = 0.5 + 0.5 * Math.sin(now / 380 + gift.seed);
    const {x, y} = gift;
    ctx.save();

    // the blue zone: soft disc, dashed rim turning slowly, a few rising motes
    const zone = ctx.createRadialGradient(x, y, 4, x, y, GIFT_ZONE_RADIUS);
    zone.addColorStop(0, `rgba(120, 190, 255, ${0.35 + 0.15 * pulse})`);
    zone.addColorStop(1, 'rgba(60, 130, 255, 0.06)');
    ctx.fillStyle = zone;
    ctx.beginPath();
    ctx.arc(x, y, GIFT_ZONE_RADIUS, 0, Math.PI * 2);
    ctx.fill();
    ctx.setLineDash([7, 6]);
    ctx.lineDashOffset = -now / 60;
    ctx.lineWidth = 2;
    ctx.strokeStyle = `rgba(140, 200, 255, ${0.6 + 0.3 * pulse})`;
    ctx.stroke();
    ctx.setLineDash([]);
    for (let i = 0; i < 6; i++) {
        const k = ((now / 1800) + i / 6 + gift.seed) % 1;
        const a = i * 1.7 + gift.seed;
        const r = GIFT_ZONE_RADIUS * (0.3 + 0.5 * ((i * 37) % 10) / 10);
        ctx.globalAlpha = Math.sin(k * Math.PI) * 0.9;
        ctx.fillStyle = '#d8ecff';
        ctx.beginPath();
        ctx.arc(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.6 - k * 26, 1.8, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.globalAlpha = 1;

    // the gift box, floating a little
    const bob = Math.sin(now / 420 + gift.seed) * 2.5;
    ctx.fillStyle = 'rgba(20, 30, 60, 0.3)';
    ctx.beginPath();
    ctx.ellipse(x + 1, y + 11, 11, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.translate(x, y - 4 + bob);
    ctx.shadowColor = '#7fc4ff';
    ctx.shadowBlur = 10 + 8 * pulse;
    ctx.fillStyle = '#3d6fd1';
    ctx.fillRect(-10, -7, 20, 16);
    ctx.shadowBlur = 0;
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#1b2440';
    ctx.strokeRect(-10, -7, 20, 16);
    // lid
    ctx.fillStyle = '#5b8ef0';
    ctx.fillRect(-12, -11, 24, 6);
    ctx.strokeRect(-12, -11, 24, 6);
    // ribbon and bow
    ctx.fillStyle = '#d6ecff';
    ctx.fillRect(-2, -11, 4, 20);
    ctx.strokeStyle = '#1b2440';
    ctx.lineWidth = 1.2;
    [-1, 1].forEach(side => {
        ctx.beginPath();
        ctx.ellipse(side * 5, -13, 5, 3, side * 0.5, 0, Math.PI * 2);
        ctx.fillStyle = '#d6ecff';
        ctx.fill();
        ctx.stroke();
    });
    // question mark
    ctx.font = `bold 13px 'Bebas Neue', 'Oswald', Impact, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#1b2440';
    ctx.strokeText('?', -6, 2);
    ctx.strokeText('?', 6, 2);
    ctx.fillStyle = '#fff6c9';
    ctx.fillText('?', -6, 2);
    ctx.fillText('?', 6, 2);
    ctx.restore();
}

/** The box bursts open in a blue flash and says what was inside. */
function drawGiftOpening(ctx, gift, now, t) {
    const {x, y} = gift;
    ctx.save();
    if (t < 0.35) {
        const k = t / 0.35;
        ctx.globalAlpha = 1 - k;
        const flash = ctx.createRadialGradient(x, y, 0, x, y, GIFT_ZONE_RADIUS * (1 + k));
        flash.addColorStop(0, 'rgba(230, 245, 255, 0.9)');
        flash.addColorStop(1, 'rgba(90, 160, 255, 0)');
        ctx.fillStyle = flash;
        ctx.beginPath();
        ctx.arc(x, y, GIFT_ZONE_RADIUS * (1 + k), 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.globalAlpha = Math.min(1, 3 * (1 - t));
    ctx.font = `bold 22px 'Bebas Neue', 'Oswald', Impact, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(26, 20, 18, 0.9)';
    const ty = y - 30 - t * 30;
    ctx.strokeText(gift.text, x, ty);
    ctx.fillStyle = LOOK[gift.type].color;
    ctx.fillText(gift.text, x, ty);
    ctx.restore();
}
