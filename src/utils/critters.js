/**
 * Small animals: raccoons, wolves and rats. They are not part of the mission (not targets),
 * they live their own life on the map:
 *
 * - They appear at random places out of sight: raccoons alone, wolves alone or in a pack, rats mostly in packs.
 * - Now and then a calm one (with its pack) walks to the nearest map edge and disappears; new ones come.
 *   The harder the level, the more of them and the more often.
 * - A critter sleeps (and touches nobody), walks around calmly, runs away or fights.
 * - None of them starts a fight. Hurt by anyone, a critter fights back and its pack joins in,
 *   except raccoons run from wolves and rats run from raccoons (they also run when one comes close).
 * - A pack walks together after its leader.
 * - A shot wakes up the light sleepers nearby and they run from it.
 * - Now and then a calm one (with its pack) goes on a trip to another room, along a grid path.
 */
import {game} from './game';
import {isLineClear, isOnBlock} from './utils';
import {BLOCKS} from './grid';
import {WALL_SOUND_FACTOR} from './gun';
import {playAnimalSound} from './animal-sounds';
import {FOOTPRINT} from './footprints';

export const CRITTER = {
    RACCOON: 'RACCOON',
    WOLF: 'WOLF',
    RAT: 'RAT',
};

export const CRITTER_KINDS = {
    [CRITTER.RACCOON]: {
        label: 'Raccoon', health: 3, damage: 2, biteRate: 800, radius: 8,
        walkSpeed: 0.45, runSpeed: 1.25, notice: 110, braveChance: 0.35, group: [1, 1], loneChance: 1, weight: 0.3,
        colors: ['#8d8a86', '#7a756f', '#9c968e', '#6e6a66'],
        themeColors: {snow: ['#b9b6b1', '#a9a6a0', '#c6c2bb'], jungle: ['#7d6247', '#6e553d', '#8a6d50']},
    },
    [CRITTER.WOLF]: {
        label: 'Wolf', health: 12, damage: 5, biteRate: 900, radius: 11,
        walkSpeed: 0.55, runSpeed: 1.5, notice: 150, braveChance: 0.7, group: [2, 4], loneChance: 0.4, weight: 0.25,
        colors: ['#8e8c88', '#6f6b66', '#a59f94', '#5a554f'],
        // snow: white arctic wolves; jungle: red-brown wild dogs
        themeColors: {snow: ['#eceeef', '#dcdfe2', '#cdd2d6'], jungle: ['#a8683a', '#955c33', '#b87a48']},
    },
    [CRITTER.RAT]: {
        label: 'Rat', health: 2, damage: 1, biteRate: 700, radius: 6,
        walkSpeed: 0.5, runSpeed: 1.35, notice: 80, braveChance: 0.3, group: [2, 5], loneChance: 0.15, weight: 0.45,
        colors: ['#8a8178', '#6f665e', '#a39a90'],
        themeColors: {snow: ['#a7a29b', '#96918a'], jungle: ['#5e5248', '#4c433b', '#6b5d50']},
    },
};

const KINDS = CRITTER_KINDS;

// Who runs from whom: when it comes close, and instead of fighting back.
const PREDATORS = {
    [CRITTER.RACCOON]: [CRITTER.WOLF],
    [CRITTER.RAT]: [CRITTER.RACCOON],
    [CRITTER.WOLF]: [],
};
const PACK_KEEP_UP = 45;      // px - a pack member walks back to the leader when this far
const LEAVE_CHANCE = 0.04;    // at each change of mind while wandering: go away off the map
const LEAVE_GIVE_UP = 25000;  // ms - could not get out by then (walls): stay

const STATE = {SLEEP: 'SLEEP', WANDER: 'WANDER', FLEE: 'FLEE', ATTACK: 'ATTACK'};

const TRIP_CHANCE = 0.3;        // at each change of mind: walk to another room
const TRIP_STEPS = [5, 16];     // cells away
const TRIP_GIVE_UP = 20000;     // ms - could not get there by then: wander again
const ARRIVE_FROM_OUTSIDE = 0.7; // share of new groups that come from outside the map instead of a hidden cell
const FOLLOW_PATH_TIME = 1000;  // ms between two path searches of a pack member behind a wall

const THINK_TIME = 1000;      // ms between looks around for prey / danger
const GROUP_RADIUS = 260;     // px - group members this close join a fight or a run
const GIVE_UP_DISTANCE = 650; // px - a chase ends when the target gets this far
const SWITCH_MARGIN = 16;     // px - a critter turns to another target only when it is this much closer
const BODY = {user: 20};
const FIGHTERS = [CRITTER.WOLF];   // a blast close by: wolves attack, raccoons and rats run
const BLAST_NO_SLEEP_TIME = 30000; // ms - after a blast close by a critter does not lie down to sleep

const rand = (min, max) => min + Math.random() * (max - min);
const randInt = (min, max) => Math.floor(rand(min, max + 1));
const angleDiff = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

// ------------------------------------------------------------------ targets (player, enemy, critter)

function isAlive(target) {
    if (!target) return false;
    if (target.isCritter) return target.health > 0;
    return !target.isDead();
}

function bodyRadius(target) {
    if (target.isCritter) return target.radius;
    if (target === game.user) return BODY.user;
    return target.config?.hitRadius || 20;
}

function hurt(target, damage, attacker) {
    if (target === game.user) {
        game.hurtUser(damage, {x: attacker.x, y: attacker.y});
    } else if (target.isCritter) {
        target.health -= damage;
        target.onHurt(attacker, attacker);
    } else {
        target.health -= damage;
        if (target.isDead()) target.killedByCritter = true;   // not the player's kill
        target.onAttacked?.(attacker);   // a big animal fights back
    }
}

/** The closest point at the outer edge of the land around the map (left, right, top or bottom). */
function nearestEdgePoint(x, y, radius) {
    const pad = radius + 2;
    const options = [
        {x: pad, y},
        {x: game.worldWidth - pad, y},
        {x, y: pad},
        {x, y: game.worldHeight - pad},
    ];
    return options.reduce((best, p) =>
        Math.hypot(p.x - x, p.y - y) < Math.hypot(best.x - x, best.y - y) ? p : best);
}

/** Critters walk the map and the empty land around it. */
function isFree(x, y, radius) {
    return game.isInWorld(x, y, radius)
        && !isOnBlock(x, y, radius);   // hazards do not stop a step: whoever goes in dies
}

/**
 * A spot at the outer edge of the land around the map, out of the player's sight, straight out from a free
 * map edge cell (the way in). {x, y, cell} or null.
 */
function arrivalSpot(radius) {
    const grid = game.grid;
    for (let i = 0; i < 40; i++) {
        const side = randInt(0, 3);
        const col = side === 0 ? 0 : side === 1 ? grid.cols - 1 : randInt(0, grid.cols - 1);
        const row = side === 2 ? 0 : side === 3 ? grid.rows - 1 : randInt(0, grid.rows - 1);
        const cell = row * grid.cols + col;
        if (!grid.isFree(cell)) continue;
        const {x, y} = grid.center(cell);
        const pad = radius + 4;
        const spot = side === 0 ? {x: pad, y} : side === 1 ? {x: game.worldWidth - pad, y}
            : side === 2 ? {x, y: pad} : {x, y: game.worldHeight - pad};
        if (game.isOnScreen(spot.x, spot.y, 40)) continue;
        return {...spot, cell};
    }
    return null;
}

// ------------------------------------------------------------------ one critter

let groupCounter = 0;

export class Critter {
    constructor(kind, x, y, {group, brave, sleeping, color}) {
        const config = KINDS[kind];
        this.isCritter = true;
        this.kind = kind;
        this.footprint = FOOTPRINT[kind];   // RACCOON / WOLF / RAT prints
        this.config = config;
        this.x = x;
        this.y = y;
        this.angle = rand(-Math.PI, Math.PI);
        this.radius = config.radius;
        this.health = config.health;
        this.maxHealth = config.health;
        this.group = group;
        this.brave = brave;
        this.color = color;
        this.walkPhase = 0;
        this.state = STATE.WANDER;
        this.heading = this.angle;
        this.nextTurnAt = 0;
        this.pauseUntil = 0;
        this.nextThinkAt = performance.now() + rand(0, THINK_TIME);
        this.nextBiteAt = 0;
        this.biteFlash = 0;
        this.killer = null;
        if (sleeping) this.sleep(performance.now());
    }

    isDead() {
        return this.health <= 0;
    }

    /** Make a sound ('attack' | 'flee'), not more often than every `gap` ms for this critter. */
    voice(event, gap = 1200) {
        const now = performance.now();
        if (now - (this.lastVoiceAt || 0) < gap) return;
        this.lastVoiceAt = now;
        playAnimalSound(event, this.kind, this.x, this.y);
    }

    sleep(now) {
        if (now < (this.noSleepUntil || 0)) return;   // a blast close by: too restless to sleep
        this.trip = null;
        this.state = STATE.SLEEP;
        this.wakeAt = now + rand(12000, 35000);
        this.target = null;
    }

    wander(now) {
        this.state = STATE.WANDER;
        this.target = null;
        this.nextTurnAt = now;
    }

    flee(from, now, spread = true) {
        this.trip = null;
        if (this.state !== STATE.FLEE) this.voice('flee');
        this.state = STATE.FLEE;
        this.threat = {x: from.x, y: from.y};
        this.fleeUntil = now + rand(2500, 4500);
        this.target = null;
        if (spread) this.tellGroup(member => member.flee(from, now, false));
    }

    attack(target, now, spread = true) {
        if (!isAlive(target) || target === this || (target.isCritter && target.group === this.group)) return;
        // went for the player before the player hurt it: not a peaceful animal any more (no lightning)
        if (target === game.user && !this.hurtByUser) this.attackedUser = true;
        if (this.state !== STATE.ATTACK || this.target !== target) this.voice('attack');
        this.state = STATE.ATTACK;
        this.target = target;
        this.giveUpAt = now + 15000;
        if (spread) this.tellGroup(member => member.attack(target, now, false));
    }

    /** Group members close by do the same (sleepers that close wake up for it). */
    tellGroup(action) {
        game.critters.list.forEach(member => {
            if (member === this || member.group !== this.group || member.isDead()) return;
            if (Math.hypot(member.x - this.x, member.y - this.y) > GROUP_RADIUS) return;
            action(member);
        });
    }

    /** Hurt by a bullet, an explosion or a bite. attacker: who did it (may be null), from: {x, y}. */
    onHurt(attacker, from) {
        if (attacker === game.user) this.hurtByUser = true;
        if (this.isDead()) {
            if (attacker === game.user) this.killer = game.user;
            return;
        }
        const now = performance.now();
        const isPredator = attacker?.isCritter && PREDATORS[this.kind].includes(attacker.kind);
        if (attacker && isAlive(attacker) && !isPredator) {
            // fights back - the closest one it sees, it does not know who hurt it; the pack joins in
            this.attack(this.closerTarget(attacker) || attacker, now);
        } else {
            this.flee(from || attacker || this, now);
        }
    }

    /**
     * A grenade or a mine went off close by (x, y): awake and not sleeping for a while.
     * A wolf goes for the closest one it sees; a raccoon or a rat runs (so does a wolf that sees nobody).
     */
    onBlastNear(x, y, now) {
        if (this.isDead()) return;
        this.noSleepUntil = now + BLAST_NO_SLEEP_TIME;
        if (this.state === STATE.ATTACK) return;
        const target = FIGHTERS.includes(this.kind) ? this.closerTarget(null) : null;
        if (target) this.attack(target, now);
        else this.flee({x, y}, now);
    }

    /** A shot or an explosion was heard. shooter: who fired (may be null). */
    onNoise(x, y, soundDistance) {
        if (this.isDead() || this.state === STATE.ATTACK) return;
        const distance = Math.hypot(x - this.x, y - this.y);
        const heard = isLineClear(this.x, this.y, x, y, 1, BLOCKS.WALL) ? soundDistance : soundDistance * WALL_SOUND_FACTOR;
        if (distance > heard) return;
        const now = performance.now();
        if (this.state === STATE.SLEEP) {
            // deep sleepers do not care; light ones wake up when it is loud and close
            if (distance > heard / 4 || Math.random() < 0.5) return;
        }
        this.flee({x, y}, now);   // a shot scares; only a hurt critter fights
    }

    update(now) {
        if (this.isDead()) return;
        if (this.biteFlash > 0) this.biteFlash -= 1;
        if (this.shockedUntil > now) return;   // stunned by a shock grenade / mine: stands twitching

        switch (this.state) {
            case STATE.SLEEP:
                if (now > this.wakeAt) this.wander(now);
                return;
            case STATE.FLEE: {
                if (now > this.fleeUntil) {
                    this.wander(now);
                    return;
                }
                const away = Math.atan2(this.y - this.threat.y, this.x - this.threat.x);
                this.move(away, this.config.runSpeed);
                return;
            }
            case STATE.ATTACK:
                this.updateAttack(now);
                return;
            default:
                this.updateWander(now);
        }
    }

    updateWander(now) {
        if (now >= this.nextThinkAt) {
            this.nextThinkAt = now + THINK_TIME;
            if (this.think(now)) return;
        }
        if (this.leaving) {
            this.walkOff(now);
            return;
        }
        const leader = this.packLeader();
        if (leader && leader.state !== STATE.SLEEP
            && Math.hypot(leader.x - this.x, leader.y - this.y) > PACK_KEEP_UP) {
            // keep up with the pack: straight when it can, around the walls when not
            if (isLineClear(this.x, this.y, leader.x, leader.y, this.radius, BLOCKS.SAFE)) {
                this.move(Math.atan2(leader.y - this.y, leader.x - this.x), this.config.walkSpeed * 1.2);
            } else {
                if (!this.followPath || now - this.followPathAt > FOLLOW_PATH_TIME) {
                    this.followPathAt = now;
                    this.followPath = game.grid.path(game.grid.cellOf(this.x, this.y), game.grid.cellOf(leader.x, leader.y));
                }
                this.walkPath(this.followPath, this.config.walkSpeed * 1.2);
            }
            return;
        }
        if (this.trip) {
            if (now > this.trip.until || !this.walkPath(this.trip.path, this.config.walkSpeed)) {
                this.trip = null;   // there, or gave up
                this.pauseUntil = now + rand(1000, 3000);
            }
            return;
        }
        if (now >= this.nextTurnAt) {
            this.nextTurnAt = now + rand(2000, 4500);
            const roll = Math.random();
            if (roll < 0.07) {
                this.sleep(now);
                return;
            }
            if (roll < 0.3) {
                this.pauseUntil = now + rand(800, 2500);
            }
            if (!game.range && !this.packLeader() && Math.random() < LEAVE_CHANCE) {
                this.startLeaving(now);
                return;
            }
            if (!game.range && !this.packLeader() && Math.random() < TRIP_CHANCE) {
                this.startTrip(now);
                return;
            }
            this.heading = this.angle + rand(-1.6, 1.6);
        }
        if (now < this.pauseUntil) return;
        this.move(this.heading, this.config.walkSpeed, () => {
            this.heading = rand(-Math.PI, Math.PI);   // walked into a wall: another way
        });
    }

    /** Look around: run from a predator close by (raccoons from wolves, rats from raccoons). Nobody starts a fight. */
    think(now) {
        const predators = PREDATORS[this.kind];
        if (!predators.length) return false;
        const danger = game.critters.list.find(other => other !== this && isAlive(other)
            && predators.includes(other.kind)
            && Math.hypot(other.x - this.x, other.y - this.y) <= this.config.notice
            && isLineClear(this.x, this.y, other.x, other.y, 1, BLOCKS.VIEW));
        if (!danger) return false;
        this.flee(danger, now);
        return true;
    }

    /** Go away: to the nearest map edge, the pack too. */
    startLeaving(now) {
        const exit = nearestEdgePoint(this.x, this.y, this.radius);
        const leaving = {...exit, until: now + LEAVE_GIVE_UP};
        this.leaving = leaving;
        this.tellGroup(member => member.leaving = {...leaving});
    }

    /** Walk to the exit; at the edge the critter is gone (the list drops it). */
    walkOff(now) {
        const {x, y, until} = this.leaving;
        if (now > until) {
            this.leaving = null;   // stuck behind walls: changed its mind
            return;
        }
        if (Math.hypot(x - this.x, y - this.y) < 6) {
            this.hasLeft = true;
            return;
        }
        const toExit = Math.atan2(y - this.y, x - this.x);
        this.move(toExit, this.config.walkSpeed * 1.3, () => {
            this.move(toExit + (Math.random() < 0.5 ? 1 : -1) * Math.PI / 2, this.config.walkSpeed * 1.3);
        });
    }

    /** The first living member of the pack leads; null when this one leads or walks alone. */
    packLeader() {
        const leader = game.critters.list.find(other => other.group === this.group && isAlive(other));
        return leader && leader !== this ? leader : null;
    }

    /** Someone it sees (not its pack, not what hunts it) clearly closer than `current`, or null. */
    closerTarget(current) {
        const gapTo = other => Math.hypot(other.x - this.x, other.y - this.y) - bodyRadius(other);
        const limit = current ? gapTo(current) - SWITCH_MARGIN : Infinity;
        const predators = PREDATORS[this.kind];
        return [game.user, ...game.enemies, ...game.critters.list]
            .filter(other => other !== this && other !== current && isAlive(other)
                && !(other.isCritter && (other.group === this.group || predators.includes(other.kind))))
            .map(other => ({other, gap: gapTo(other)}))
            .filter(({gap}) => gap < limit)
            .sort((a, b) => a.gap - b.gap)
            .find(({other}) => isLineClear(this.x, this.y, other.x, other.y, 1, BLOCKS.VIEW))?.other || null;
    }

    updateAttack(now) {
        if (this.target && isAlive(this.target)) {
            const closer = this.closerTarget(this.target);
            if (closer) this.attack(closer, now, false);   // someone closer came into sight
        }
        const target = this.target;
        const distance = target ? Math.hypot(target.x - this.x, target.y - this.y) : Infinity;
        if (!isAlive(target) || distance > GIVE_UP_DISTANCE || now > this.giveUpAt) {
            this.wander(now);
            return;
        }
        const toTarget = Math.atan2(target.y - this.y, target.x - this.x);
        const reach = this.radius + bodyRadius(target) + 4;
        if (distance > reach) {
            this.move(toTarget, this.config.runSpeed, () => {
                // a wall in the way: try to go around it
                this.move(toTarget + (Math.random() < 0.5 ? 1 : -1) * Math.PI / 2, this.config.runSpeed);
            });
            return;
        }
        this.angle = toTarget;
        if (now >= this.nextBiteAt) {
            this.nextBiteAt = now + this.config.biteRate;
            this.biteFlash = 8;
            this.voice('attack', 1600);
            hurt(target, this.config.damage, this);
        }
    }

    /** Move toward `heading`, sliding along walls. onStuck() when it can not move at all. */
    /** Just came from outside: walk onto the map through `cell` (a map edge cell), then on into it. */
    walkIn(cell, now) {
        const grid = game.grid;
        const options = grid.cellsWithin(cell, 2, TRIP_STEPS[0] + 3);
        const to = options.length ? options[randInt(0, options.length - 1)] : cell;
        this.trip = {path: [cell, ...grid.path(cell, to)], until: now + TRIP_GIVE_UP};
    }

    /** Go to another room: a free cell TRIP_STEPS away, along the grid path. */
    startTrip(now) {
        const grid = game.grid;
        const from = grid.cellOf(this.x, this.y);
        const options = grid.cellsWithin(from, TRIP_STEPS[0], TRIP_STEPS[1]);
        if (!options.length) return;
        const path = grid.path(from, options[Math.floor(Math.random() * options.length)]);
        if (path.length) this.trip = {path, until: now + TRIP_GIVE_UP};
    }

    /** One step along a path of cells (reached cells drop off). Returns false when the path is done. */
    walkPath(path, speed) {
        if (!path?.length) return false;
        const next = game.grid.center(path[0]);
        if (Math.hypot(next.x - this.x, next.y - this.y) < 6) {
            path.shift();
            return path.length > 0;
        }
        this.move(Math.atan2(next.y - this.y, next.x - this.x), speed);
        return true;
    }

    move(heading, speed, onStuck) {
        // turn smoothly, small animals turn fast
        this.angle += Math.max(-0.25, Math.min(0.25, angleDiff(this.angle, heading)));
        const length = speed * game.gameSpeed;
        const nx = this.x + Math.cos(heading) * length;
        const ny = this.y + Math.sin(heading) * length;
        const oldX = this.x, oldY = this.y;
        if (isFree(nx, ny, this.radius)) {
            this.x = nx;
            this.y = ny;
        } else if (isFree(nx, this.y, this.radius)) {
            this.x = nx;
        } else if (isFree(this.x, ny, this.radius)) {
            this.y = ny;
        }
        const moved = Math.hypot(this.x - oldX, this.y - oldY);
        this.walkPhase += moved * 0.45;
        if (moved < 0.05) onStuck?.();
    }
}

// ------------------------------------------------------------------ all critters of the level

export class Critters {
    constructor() {
        this.list = [];
    }

    /**
     * New level. difficulty: 0 for the first level, +1 for each next one.
     * Harder levels: more critters at once, and new ones come more often.
     */
    reset(difficulty = 0) {
        this.list = [];
        this.maxCount = Math.min(18, 3 + difficulty * 2);
        this.spawnEvery = Math.max(5000, 16000 - difficulty * 1500);
        this.nextSpawnAt = performance.now() + this.spawnEvery;
        // some are already there when the level starts
        let guard = 0;
        while (this.list.length < Math.ceil(this.maxCount / 2) && guard++ < 20) {
            this.spawnGroup(false);
        }
    }

    /** A group of one kind at a random free cell out of the player's sight. */
    spawnGroup(outOfSight = true) {
        const room = this.maxCount - this.list.length;
        if (room <= 0) return;
        const roll = Math.random();
        let sum = 0;
        const kind = Object.keys(KINDS).find(k => (sum += KINDS[k].weight) >= roll) || CRITTER.RAT;
        const config = KINDS[kind];
        // raccoons always alone, wolves alone or (more often) in a pack, rats mostly in packs
        const size = Math.min(room, Math.random() < config.loneChance ? 1 : randInt(config.group[0], config.group[1]));

        const grid = game.grid;
        const user = game.user;
        let spot = null;
        // later ones mostly come from outside: from the far edge of the land around the map, walking in
        const arrives = outOfSight && Math.random() < ARRIVE_FROM_OUTSIDE;
        if (arrives) spot = arrivalSpot(config.radius);
        for (let i = 0; i < 40 && !spot; i++) {
            const index = randInt(0, grid.cols * grid.rows - 1);
            if (!grid.isFree(index)) continue;
            const {x, y} = grid.center(index);
            if (Math.hypot(x - user.x, y - user.y) < 320) continue;
            if (outOfSight && game.isOnScreen(x, y, 0)) continue;
            spot = {x, y};
        }
        if (!spot) return;

        const group = ++groupCounter;
        const brave = Math.random() < config.braveChance;
        const sleeping = spot.cell === undefined && Math.random() < 0.3;   // newcomers walk in awake
        for (let i = 0; i < size; i++) {
            let x = spot.x, y = spot.y;
            for (let tries = 0; tries < 6; tries++) {
                const px = spot.x + rand(-18, 18);
                const py = spot.y + rand(-18, 18);
                if (isFree(px, py, config.radius)) {
                    x = px;
                    y = py;
                    break;
                }
            }
            // fur for the mission's land: white wolves in the snow, brown wild dogs in the jungle
            const colors = config.themeColors?.[game.theme] || config.colors;
            const color = colors[randInt(0, colors.length - 1)];
            const critter = new Critter(kind, x, y, {group, brave, sleeping, color});
            if (spot.cell !== undefined) critter.walkIn(spot.cell, performance.now());
            this.list.push(critter);
        }
    }

    update(now) {
        if (now >= this.nextSpawnAt) {
            this.nextSpawnAt = now + this.spawnEvery * rand(0.7, 1.3);
            this.spawnGroup(true);
        }
        if (game.range?.passive) return;   // shooting range: targets stand still
        this.list.forEach(critter => critter.update(now));
        this.list = this.list.filter(critter => !critter.hasLeft);   // walked off the map
    }

    /** Dead critters: returned and removed from the list. */
    takeDead() {
        const dead = this.list.filter(critter => critter.isDead());
        if (dead.length) this.list = this.list.filter(critter => !critter.isDead());
        return dead;
    }

    /** A shot or an explosion at (x, y). shooter may be null. */
    onNoise(x, y, soundDistance, shooter = null) {
        this.list.forEach(critter => critter.onNoise(x, y, soundDistance, shooter));
    }

    /** A bullet at (x, y): the first critter there is hit. Returns the critter it hit, or null. */
    hitByBullet(x, y, damage, attacker, from) {
        const critter = this.list.find(c => !c.isDead() && Math.hypot(c.x - x, c.y - y) <= c.radius + 3);
        if (!critter) return null;
        critter.health -= damage;
        critter.isShot = true;   // its health bar shows from now on
        critter.onHurt(attacker, from);
        return critter;
    }

    /** An explosion: damageAt(distance) for each critter around. onDamage(critter, damage) is told every hit. */
    explode(x, y, radius, damageAt, attacker, onDamage = null) {
        this.list.forEach(critter => {
            if (critter.isDead()) return;
            // from the blast to the edge of its body: a damage ring that touches it counts
            const distance = Math.max(0, Math.hypot(critter.x - x, critter.y - y) - (critter.radius || 0));
            if (distance > radius) return;
            const damage = damageAt(distance);
            critter.health -= damage;
            critter.isShot = true;
            onDamage?.(critter, damage);
            critter.onHurt(attacker, {x, y});
        });
    }
}

// ------------------------------------------------------------------ drawing (local frame facing +X)

/** Small health bar above a critter: left / total inside. */
export function drawCritterBar(ctx, critter) {
    if (critter.isDead()) return;
    const width = 40, barH = 9, pad = 2;
    const x = Math.round(critter.x - width / 2);
    const y = Math.round(critter.y - critter.radius - 22);
    critter.barTop = y - pad;   // damage numbers float up from here
    const part = Math.min(1, Math.max(0, critter.health / critter.maxHealth));
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x - pad, y - pad, width + pad * 2, barH + pad * 2, 3);
    ctx.fillStyle = '#2b2522';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#1a1412';
    ctx.stroke();
    ctx.fillStyle = '#4a403b';
    ctx.fillRect(x, y, width, barH);
    ctx.fillStyle = '#e0332b';
    ctx.fillRect(x, y, width * part, barH);
    ctx.font = 'bold 9px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = 'rgba(26, 20, 18, 0.9)';
    ctx.fillStyle = '#fff6e6';
    const text = `${Math.max(0, Math.ceil(critter.health))}/${critter.maxHealth}`;
    ctx.strokeText(text, critter.x, y + barH / 2 + 0.5);
    ctx.fillText(text, critter.x, y + barH / 2 + 0.5);
    ctx.restore();
}

const OUTLINE = '#2a1a12';

function blob(ctx, x, y, rx, ry, fill, line = 1.5) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.lineWidth = line;
    ctx.strokeStyle = OUTLINE;
    ctx.stroke();
}

function shade(hex, k) {
    const n = parseInt(hex.slice(1), 16);
    const c = v => Math.max(0, Math.min(255, Math.round(v * k)));
    return `rgb(${c(n >> 16)}, ${c((n >> 8) & 255)}, ${c(n & 255)})`;
}

function eyes(ctx, x, spread, mode) {
    [-1, 1].forEach(side => {
        const y = side * spread;
        ctx.strokeStyle = OUTLINE;
        ctx.fillStyle = OUTLINE;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        if (mode === 'dead') {
            ctx.moveTo(x - 1.5, y - 1.5);
            ctx.lineTo(x + 1.5, y + 1.5);
            ctx.moveTo(x + 1.5, y - 1.5);
            ctx.lineTo(x - 1.5, y + 1.5);
            ctx.stroke();
        } else if (mode === 'sleep') {
            ctx.moveTo(x - 1.4, y);
            ctx.lineTo(x + 1.4, y);
            ctx.stroke();
        } else {
            ctx.arc(x, y, 1.2, 0, Math.PI * 2);
            ctx.fill();
        }
    });
}

function legs(ctx, frontX, backX, side, r, fill, phase) {
    const swing = Math.sin(phase) * 2.5;
    [[frontX + swing, -side], [frontX - swing, side], [backX - swing, -side], [backX + swing, side]]
        .forEach(([x, y]) => blob(ctx, x, y, r, r * 0.8, fill, 1));
}

function tail(ctx, fromX, length, width, color, wave) {
    ctx.beginPath();
    ctx.moveTo(fromX, 0);
    ctx.quadraticCurveTo(fromX - length * 0.5, wave, fromX - length, -wave * 0.6);
    ctx.lineCap = 'round';
    ctx.lineWidth = width + 2;
    ctx.strokeStyle = OUTLINE;
    ctx.stroke();
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.stroke();
}

function drawRat(ctx, c, mode, now) {
    const color = c.color;
    const wave = Math.sin(now / 150 + c.walkPhase) * 3;
    tail(ctx, -7, 12, 1.5, '#d9a3a0', mode === 'alive' ? wave : 2);
    if (mode === 'alive') legs(ctx, 4, -4, 4, 1.8, shade(color, 0.8), c.walkPhase);
    blob(ctx, 0, 0, 8, 4.8, color);
    blob(ctx, 7.5, 0, 4, 3.2, color);
    blob(ctx, 5.5, -3.2, 1.8, 1.8, '#e8b4b0', 1);
    blob(ctx, 5.5, 3.2, 1.8, 1.8, '#e8b4b0', 1);
    blob(ctx, 11.3, 0, 1, 1, '#e8b4b0', 0.8);
    eyes(ctx, 9, 1.6, mode);
}

/** Raccoon: grey, black mask over the eyes, round ears, a bushy tail with dark rings. */
function drawRaccoon(ctx, c, mode, now) {
    const color = c.color;
    const wave = Math.sin(now / 260 + c.walkPhase) * 3;
    // ringed bushy tail
    const tailWave = mode === 'alive' ? wave : 4;
    tail(ctx, -9, 13, 5, color, tailWave);
    ctx.save();
    ctx.setLineDash([2.5, 2.5]);
    ctx.beginPath();
    ctx.moveTo(-10, 0);
    ctx.quadraticCurveTo(-15.5, tailWave, -22, -tailWave * 0.6);
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#2e2a27';
    ctx.stroke();
    ctx.restore();
    if (mode === 'alive') legs(ctx, 6, -5, 5, 2.2, '#3a3532', c.walkPhase);
    blob(ctx, 0, 0, 10.5, 6.3, color);
    blob(ctx, 1, 0, 6, 3.3, shade(color, 1.12), 0);
    // round ears with light rims
    blob(ctx, 10, -5.2, 2.4, 2.4, '#dcd6cc', 1.1);
    blob(ctx, 10, 5.2, 2.4, 2.4, '#dcd6cc', 1.1);
    // head: light face, black mask band, dark nose
    blob(ctx, 12.5, 0, 5.4, 5.2, '#d9d3c8');
    ctx.fillStyle = '#26221f';
    ctx.beginPath();
    ctx.ellipse(13.6, 0, 2.2, 4.8, 0, 0, Math.PI * 2);
    ctx.fill();
    blob(ctx, 17.6, 0, 1.1, 1.1, OUTLINE, 0.6);
    // eyes shine in the mask
    ctx.save();
    if (mode === 'alive') {
        ctx.fillStyle = '#f4efe4';
        [-1, 1].forEach(side => {
            ctx.beginPath();
            ctx.arc(14.2, side * 2.2, 1, 0, Math.PI * 2);
            ctx.fill();
        });
    } else {
        ctx.translate(0, 0);
        ctx.strokeStyle = '#f4efe4';
        ctx.lineWidth = 1;
        [-1, 1].forEach(side => {
            ctx.beginPath();
            ctx.moveTo(13.2, side * 2.2);
            ctx.lineTo(15.2, side * 2.2);
            ctx.stroke();
        });
    }
    ctx.restore();
}

/** Wolf: grey, long body, pointed upright ears, long snout, bushy tail held low. */
function drawWolf(ctx, c, mode, now) {
    const color = c.color;
    const sway = Math.sin(now / (c.state === STATE.ATTACK ? 90 : 220) + c.walkPhase) * 2.5;
    tail(ctx, -13, 12, 5, shade(color, 0.9), mode === 'alive' ? sway : 3);
    blob(ctx, -24.5, mode === 'alive' ? -sway * 0.6 : -1.8, 2.2, 2.2, '#2e2a27', 0.8);   // dark tail tip
    if (mode === 'alive') legs(ctx, 8, -8, 6.5, 3, shade(color, 0.78), c.walkPhase);
    blob(ctx, 0, 0, 14.5, 7.5, color);
    blob(ctx, -2, 0, 9, 3.6, shade(color, 0.78), 0);   // darker back
    blob(ctx, 7, 0, 5, 5.5, shade(color, 1.18), 0);    // light chest ruff
    // upright pointed ears
    [-1, 1].forEach(side => {
        ctx.beginPath();
        ctx.moveTo(12.5, side * 2.5);
        ctx.lineTo(11, side * 8.5);
        ctx.lineTo(16, side * 4.5);
        ctx.closePath();
        ctx.fillStyle = shade(color, 0.8);
        ctx.fill();
        ctx.lineWidth = 1.2;
        ctx.strokeStyle = OUTLINE;
        ctx.stroke();
    });
    blob(ctx, 15, 0, 6, 5.6, color);
    blob(ctx, 21, 0, 4, 2.7, shade(color, 1.2));       // long snout
    blob(ctx, 24.8, 0, 1.4, 1.4, OUTLINE, 0.8);
    eyes(ctx, 17, 2.4, mode);
    if (mode === 'alive') {
        // yellow eyes
        ctx.fillStyle = '#f0c24a';
        [-1, 1].forEach(side => {
            ctx.beginPath();
            ctx.arc(17.3, side * 2.4, 0.6, 0, Math.PI * 2);
            ctx.fill();
        });
    }
}

const DRAW = {[CRITTER.RAT]: drawRat, [CRITTER.RACCOON]: drawRaccoon, [CRITTER.WOLF]: drawWolf};

/** A living critter, its bite flash, "z z" when asleep and a small health bar when hurt. */
export function drawCritter(ctx, critter, now) {
    const sleeping = critter.state === STATE.SLEEP;
    ctx.save();
    ctx.translate(critter.x, critter.y);
    // shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
    ctx.beginPath();
    ctx.ellipse(2, 3, critter.radius * 1.2, critter.radius * 0.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.rotate(critter.angle);
    if (sleeping) ctx.scale(0.85, 0.85);   // curled up
    DRAW[critter.kind](ctx, critter, sleeping ? 'sleep' : 'alive', now);
    if (critter.biteFlash > 0) {
        ctx.strokeStyle = `rgba(255, 60, 40, ${critter.biteFlash / 8})`;
        ctx.lineWidth = 2;
        const r = critter.radius * 1.6;
        ctx.beginPath();
        ctx.arc(r, 0, critter.radius * 0.8, -1, 1);
        ctx.stroke();
    }
    ctx.restore();

    if (sleeping) {
        ctx.save();
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(255, 246, 220, 0.9)';
        ctx.strokeStyle = 'rgba(42, 26, 18, 0.8)';
        ctx.lineWidth = 2.5;
        [0, 1].forEach(i => {
            const t = ((now / 1600) + i * 0.5) % 1;
            const zx = critter.x + 6 + t * 8;
            const zy = critter.y - critter.radius - 4 - t * 14;
            ctx.globalAlpha = 1 - t;
            ctx.strokeText('z', zx, zy);
            ctx.fillText('z', zx, zy);
        });
        ctx.restore();
    }

    if (critter.health < critter.maxHealth) {
        const width = 28, height = 4;
        const bx = Math.round(critter.x - width / 2);
        const by = Math.round(critter.y - critter.radius - 12);
        ctx.save();
        ctx.fillStyle = '#2b2522';
        ctx.fillRect(bx - 1, by - 1, width + 2, height + 2);
        ctx.fillStyle = '#4a403b';
        ctx.fillRect(bx, by, width, height);
        ctx.fillStyle = '#e0332b';
        ctx.fillRect(bx, by, width * Math.max(0, critter.health / critter.maxHealth), height);
        ctx.restore();
    }
}

/** A dead critter lying on the ground (drawn once on the map layer). */
export function drawDeadCritter(ctx, critter) {
    ctx.save();
    ctx.translate(critter.x, critter.y);
    ctx.rotate(critter.angle);
    ctx.globalAlpha = 0.9;
    DRAW[critter.kind](ctx, critter, 'dead', 0);
    ctx.fillStyle = 'rgba(160, 20, 15, 0.55)';
    ctx.beginPath();
    ctx.ellipse(-2, 3, critter.radius * 0.9, critter.radius * 0.5, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
}
