import {style} from './settings'
import {game} from './game';
import {groupGain, SOUND_GROUP} from './sound-volume';
import {BLOCKS} from './grid';

export function getRadianAngle(fromX, toX, fromY, toY) {
    var dx = toX - fromX;
    var dy = toY - fromY;

    return Math.atan2(dy, dx);
}

export function getDistance(fromX, toX, fromY, toY) {
    const X = toX - fromX;
    const Y = toY - fromY;
    return Math.sqrt(X * X + Y * Y);
}

export function isInCanvas(modifiedPosition, min, max) {
    return !isOutOfRange(modifiedPosition, min , max)
}

export function isOutOfRange(num, min, max) {
    return num <= min || num >= max;
}

export function isInRange(num, min, max) {
    return num >= min && num <= max;
}

/**
 * Check is new user coordinates move on block
 *iK
 * @param objX User x coordinate
 * @param objY User y coordinate
 * @param objRadius User radius
 * @param kind what is blocked: BLOCKS.WALK (walls and trees), BLOCKS.VIEW (walls and fog), BLOCKS.WALL
 * @param skip cells that do not count (a Set of indexes), e.g. the fog patch the viewer stands in
 * @returns {boolean}
 */
export function isOnBlock(objX, objY, objRadius, kind = BLOCKS.WALK, skip = null) {
    // In the game walls are grid cells: look only at the cells around the point.
    if (game.grid) {
        return game.grid.hasBlockInRect(objX - objRadius, objY - objRadius, objX + objRadius, objY + objRadius,
            kind, skip);
    }
    const rect = game.rectanglesForActiveBoard.find(rec => {
        const [x, y, width, height] = rec;
        const minX = x - objRadius;
        const maxX = minX + width + objRadius * 2;
        const minY = y - objRadius;
        const maxY = minY + height + objRadius * 2;

        return isInRange(objX, minX, maxX) && isInRange(objY, minY, maxY)
    })

    return !!rect;
}

export function createArrayFromLength(length) {
    const array = [];

    for (let i = 0; i < length; i++) {
        array.push(i);
    }

    return array;
}

export function getRandom(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min
}

export function prepareCanvas(ctx, canvas_game_board) {
    ctx.fillStyle = style.board.bgColor;
    ctx.fillRect(0, 0, canvas_game_board.width, canvas_game_board.height)
}

export function showGameOver(game) {
    if (game.user.isDead()) {
        game.flyBullets = [];
    }
}

/**
 * Play a gun sound. `volume` is the sound's own loudness; the master volume and the "Shots" volume
 * (0-10 each, 5 = normal) scale it, 0 mutes it.
 */
export function playSound(src, volume = 0.2) {
    const level = game.shootVolume ?? 0;
    const gain = groupGain(SOUND_GROUP.SHOTS);
    if (level <= 0 || gain <= 0) {
        return;
    }
    const audio = new Audio(src);
    audio.volume = Math.min(1, volume * level / 5 * gain);
    audio.play().catch(() => {});   // the browser may block sound until the first click
}

export function changeUserHealth() {
    const user_healt_progress = document.getElementById('user_healt_progress')
    user_healt_progress.value  = game.user.health * 100 / game.user.maxHealth
}

export function renderRectangle(ctx, block, options = {}) {
    const {
        backgroundColor = style.box.bgColor,
        borderColor=style.box.borderColor,
        isBgEnabled=true,
    } = options;

    ctx.beginPath();
    const [x, y, width, height] = block;
    ctx.rect(x, y, width, height);
    if (isBgEnabled) {
        ctx.fillStyle = backgroundColor;
        ctx.fill()
    }
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = style.box.borderLineWidth;
    ctx.stroke();
    ctx.strokeStyle = style.box.borderColor;
    ctx.lineWidth = 1;
}

/**
 * Is there a clear line of sight between the player and the unit? Walls and fog hide, trees do not.
 * byUser: the player looks - from inside a fog patch he still sees out. false: the unit looks at the player,
 * and the fog the player hides in counts.
 */
export function isUnutVisiable(unit, game, byUser = true) {
    const dots = getDotsOnUserUnitLine(unit);
    const skip = byUser ? game.grid?.fogPatchAt(game.user.x, game.user.y) : null;
    const isBlockBetween = dots.some(dot => isOnBlock(dot[0], dot[1], 1, BLOCKS.VIEW, skip))
    return !isBlockBetween;

    /**
     * User can't see unit if block between them.
     * On a line between user and unit we create array of dot's and check if any of dots is in block.
     * If yes we don't show unit.
     * @param unit
     */
    function getDotsOnUserUnitLine(unit) {
        const radianFromUserToUnit = getRadianAngle(game.user.x, unit.x, game.user.y, unit.y);
        const distanceBetweenUserAndUnit = getDistance(game.user.x, unit.x, game.user.y, unit.y);

        const dots = [];

        const DOT_DISTANCE_STEP = 2;
        let dotDistanceAccumulator = 0;
        let lastX = game.user.x;
        let lastY = game.user.y;

        while (dotDistanceAccumulator < distanceBetweenUserAndUnit) {
            lastX = lastX + Math.cos(radianFromUserToUnit) * DOT_DISTANCE_STEP;
            lastY = lastY + Math.sin(radianFromUserToUnit) * DOT_DISTANCE_STEP;

            dots.push([lastX, lastY])

            dotDistanceAccumulator += DOT_DISTANCE_STEP;
        }

        return dots;
    }
}

/** Does the segment cross the inside of the rectangle [x, y, w, h]? (Liang-Barsky clipping) */
function segmentHitsRect(x0, y0, x1, y1, [rx, ry, w, h]) {
    const inset = 0.5;   // touching an edge or a corner does not block
    const dx = x1 - x0;
    const dy = y1 - y0;
    let t0 = 0;
    let t1 = 1;
    const checks = [
        [-dx, x0 - (rx + inset)],
        [dx, (rx + w - inset) - x0],
        [-dy, y0 - (ry + inset)],
        [dy, (ry + h - inset) - y0],
    ];
    for (const [p, q] of checks) {
        if (p === 0) {
            if (q < 0) return false;
        } else {
            const t = q / p;
            if (p < 0) {
                if (t > t1) return false;
                if (t > t0) t0 = t;
            } else {
                if (t < t0) return false;
                if (t < t1) t1 = t;
            }
        }
    }
    return t0 < t1;
}

/**
 * Can a viewer at (x, y) see at least a part of the block? Points along the block edges
 * that face the viewer are checked against all other blocks.
 */
export function isBlockSeen(x, y, block, blocks, isPointInView = () => true) {
    const [bx, by, w, h] = block;
    const SAMPLES = 6;
    const points = [];
    const addEdge = (ax, ay, cx, cy) => {
        for (let i = 0; i <= SAMPLES; i++) {
            const t = i / SAMPLES;
            points.push([ax + (cx - ax) * t, ay + (cy - ay) * t]);
        }
    };
    if (y < by) addEdge(bx, by, bx + w, by);
    if (y > by + h) addEdge(bx, by + h, bx + w, by + h);
    if (x < bx) addEdge(bx, by, bx, by + h);
    if (x > bx + w) addEdge(bx + w, by, bx + w, by + h);
    return points.some(([px, py]) => isPointInView(px, py) &&
        !blocks.some(other => other !== block && segmentHitsRect(x, y, px, py, other)));
}

/**
 * Is the straight line between two points free of blocks?
 * With `radius` it checks a corridor wide enough for a body of that radius.
 * kind: BLOCKS.WALK - can walk it straight (walls, trees), BLOCKS.VIEW - can see along it (walls, fog),
 * BLOCKS.WALL - only walls count (sound).
 */
export function isLineClear(fromX, fromY, toX, toY, radius = 1, kind = BLOCKS.WALK) {
    const distance = getDistance(fromX, toX, fromY, toY);
    const steps = Math.ceil(distance / 4);
    for (let i = 1; i < steps; i++) {
        const t = i / steps;
        if (isOnBlock(fromX + (toX - fromX) * t, fromY + (toY - fromY) * t, radius, kind)) {
            return false;
        }
    }
    return true;
}
