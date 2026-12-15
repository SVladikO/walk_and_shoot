/**
 * Mission enemies with simple AI.
 *
 * - They see only inside a view cone (field of view + distance) and not through walls,
 *   so you can sneak up from behind. Very close they feel you anyway.
 * - They turn with a limited speed: `turnTime` seconds for a half turn (180deg).
 *   They shoot only when the gun points at you and run only roughly forward,
 *   so turning costs them time.
 * - They hear your shots within the gun's sound distance (a third of it through walls),
 *   turn to the sound and get ready: no reaction delay once they see you.
 * - When they see a dead body they walk to it with the gun ready.
 * - A hit always gives you away.
 * - Calm enemies keep their gun lowered.
 * - Gangsters and animals fight each other: an animal attacks a gangster in its aggression radius, and a gangster
 *   shoots an animal that goes for it (or a dangerous one that comes close), unless the player is the nearer threat.
 * - Some carry a mine (or a shock mine) and leave it on their way while walking: the player or an animal sets it off.
 */
/*
 * Animals (tiger, bear, elephant and the snow ones) have their own rules, see updateAnimal():
 * - They attack anyone (the player, another animal, a raccoon, wolf or rat) that comes within
 *   their aggression radius: the gap between the two bodies, in px. Without a radius an animal never starts a fight.
 * - A fight (an animal with anyone, a gangster with an animal) only STARTS while the player sees it:
 *   the one who starts it is in the player's view (isWatched) and the other one is on the screen.
 *   Nothing starts behind the scene; a fight that has started goes on wherever it leads.
 * - Territory: a big animal guards the area around its resting spot (TERRITORY_CELLS) and attacks any other
 *   big animal that comes in (not its own herd), elephants too. A badly hurt animal runs away from such a fight,
 *   and the owner stops chasing once the intruder is out of its land.
 * - Sleep: an animal may lie asleep (some from the start, some after a walk). A sleeper does not move or attack;
 *   it wakes up when hurt, at a loud noise close by, or when someone walks right up to it.
 * - Roaming: a calm animal walks across the map from room to room, rests, then goes on;
 *   its territory moves with it.
 * - Hurt by anyone, they fight back.
 * - Herd animals (elephants, mammoths) walk together and defend each other.
 *   A lone one placed on a level may bring a companion or two (makeHerds).
 * - Now and then a calm animal walks off the map: to the nearest edge, where it disappears (its herd goes too).
 */
import {Unit} from './unit';
import {
    enemy_flamethrower,
    enemy_laser,
    enemy_machine_gun,
    enemy_revolver,
    enemy_rocket,
    enemy_sniper,
    enemy_ak47,
    enemy_pistol,
    enemy_plasma,
    enemy_shotgun,
    weapon_gun1,
} from './gun';
import {ENEMY_KIND, UNIT_TYPE} from './types';
import {FOOTPRINT} from './footprints';
import {game} from './game';
import {isLineClear, isOnBlock, isUnutVisiable} from './utils';
import {BLOCKS} from './grid';
import {WALL_SOUND_FACTOR} from './gun';
import {style} from './settings';
import {drawAlertMarker, drawDeadUnit, drawSleepMarks, drawProtectedRadius, drawHearingArea, drawShadow, drawUnit, drawUnitBars, drawVisionCone} from './sprites';
import {drawAnimal, drawDeadAnimal} from './animal-sprites';
import {playAnimalSound} from './animal-sounds';
import {GRENADE} from './explosives';

const deg = d => d * Math.PI / 180;

export const ENEMY_STATE = {
    CALM: 'CALM',
    SUSPICIOUS: 'SUSPICIOUS',
    ALERT: 'ALERT',
};

// Gunners carry 1-2 grenades and now and then throw one at the player they see.
const ENEMY_GRENADES = [1, 2];
const GRENADE_MIN_DISTANCE = 110;   // px - closer than that it would hurt the thrower: shoot instead
const GRENADE_THINK_TIME = 1500;    // ms between two "throw one?" thoughts
const GRENADE_CHANCE = 0.25;        // at each thought
const GRENADE_COOLDOWN = 8000;      // ms after a throw before the next one
const GRENADE_MISS = 18;            // px - how far off the throw can land
// Some gunners carry a mine (now and then a shock mine) and put it on their way: a trap for the player.
const MINE_CARRY_CHANCE = 0.4;
const SHOCK_MINE_SHARE = 0.3;       // of the mines they carry
const MINE_THINK_TIME = 3000;       // ms between two "put it here?" thoughts
const MINE_CHANCE_CALM = 0.06;      // walking its round
const MINE_CHANCE_ALARMED = 0.3;    // heard you / lost sight of you: covers its way
const ANIMAL_DANGER_DISTANCE = 260; // px - a gangster shoots a dangerous (attacking) animal this close first

const MEMORY_TIME = 3500;        // ms an alerted enemy keeps hunting after losing sight of you
const SUSPICIOUS_TIME = 3000;    // ms it looks at a noise before calming down
const INVESTIGATE_TIME = 20000;  // ms max to walk to a dead body
const BODY_REACHED = 30;         // px - close enough to the body
const AIM_TOLERANCE = 0.12;      // rad - shoots only when the gun points at you
const RUN_TOLERANCE = 1.0;       // rad - runs only when roughly facing the way
const PATH_REFRESH = 250;        // ms between path recalculations
const LOOK_AROUND_TIME = 3000;   // ms - a calm enemy turns to look around this often
const LOOK_AROUND_ANGLE = 100;   // deg - how far it turns (left or right, at random)
const BODY_RADIUS = style.user.dorRadius;
export const VIEW_ANGLE = deg(130); // field of view in front of the face - the same for everyone
export const HEAR_STEPS_DISTANCE = 20; // px - steps behind the back (out of the view cone) are heard this close
const STEP_SOUND_TIME = 150;           // ms - a unit that moved this recently makes step sounds
const FIGHT_GIVE_UP_DISTANCE = 700;    // px - an animal stops chasing when the foe gets this far
const FIGHT_GIVE_UP_TIME = 15000;      // ms - and after this long
const SWITCH_FOE_MARGIN = 24;         // px - an animal turns to another foe only when it is this much closer
const HERD_DISTANCE = 4;               // cells - herd animals this close at the start make one herd
const HERD_KEEP_UP = 110;              // px - a herd member walks back to the leader when this far
const USER_BODY = 20;                  // px - the player's body radius for animal fights
const LEAVE_CHECK_TIME = [20000, 40000];   // ms between two "shall I go?" thoughts of a calm animal
const LEAVE_CHANCE = 0.3;
const SLEEP_START_CHANCE = 0.35;        // asleep when the level starts
const SLEEP_AFTER_WALK_CHANCE = 0.3;    // falls asleep where a walk ends
const SLEEP_TIME = [15000, 40000];      // ms of a nap
const WAKE_GAP = 60;                    // px between bodies: someone this close wakes a sleeper (a still player does not)
const NOISE_WAKE_SHARE = 0.5;           // a shot within this share of its sound distance wakes it
const ROAM_STEPS = [6, 22];             // cells away a walk goes: usually into another room
const ROAM_REST = [3000, 9000];         // ms of rest between two walks
const TERRITORY_CELLS = 2.2;            // cells around the resting spot an animal guards
const TERRITORY_GIVE_UP_TIME = 7000;    // ms a territory fight lasts at most
const FLEE_HEALTH = 0.3;                // share of health: below it an animal runs from another animal
const FLEE_TIME = 3500;                 // ms of running away
const BLAST_NO_SLEEP_TIME = 30000;      // ms - after a blast close by an animal does not lie down to sleep
const rand = (min, max) => min + Math.random() * (max - min);
const WATCH_TIME = 250;                 // ms - seen by the player this recently counts as "in view now"

/** Is the player looking at this unit right now (game sets visibleAt every frame it is in view)? */
const isWatched = unit => performance.now() - (unit.visibleAt || 0) < WATCH_TIME;
/** Is (the unit) on the screen now? */
const isOnScreen = unit => game.isCellOnScreen(unit.x, unit.y);
const HERD_COMPANION_CHANCE = 0.5;     // a lone herd animal brings 1-2 companions

let soloCounter = 0;

function isAliveFoe(foe) {
    if (!foe) return false;
    return foe.isCritter ? foe.health > 0 : !foe.isDead();
}

function bodyRadiusOf(foe) {
    if (foe.isCritter) return foe.radius;
    if (foe === game.user) return USER_BODY;
    return foe.config?.hitRadius || 20;
}

/** Is the unit walking right now (its steps can be heard)? */
export function isStepping(unit, now) {
    return unit.lastStepAt !== undefined && now - unit.lastStepAt < STEP_SOUND_TIME;
}

const GUNNER = {
    isAnimal: false,
    isTarget: true,              // level is complete when every target is dead
    footprint: FOOTPRINT.BOOT,
    fov: VIEW_ANGLE,
    viewDistance: 430,
    turnTime: 1,
    reaction: 350,               // ms from spotting you to the first shot
    hitRadius: 20,
    patrolSpeed: 0.55,
    chaseSpeed: 0.85,
    onSpot: 'hold',
    aggro: 'sight',
    burst: 1,
    burstGap: 0,
};

const ANIMAL = {
    isAnimal: true,
    isTarget: false,
    onSpot: 'chase',
    aggro: 'sight',
    reaction: 0,
};

export const ENEMY_KINDS = {
    [ENEMY_KIND.PISTOL]: {
        ...GUNNER, label: 'Pistol gangster', weapon: enemy_pistol, health: 40, skin: 'gangster',
        fireInterval: 900, range: 260,
    },
    [ENEMY_KIND.AK47]: {
        ...GUNNER, label: 'AK gangster', weapon: enemy_ak47, health: 40, skin: 'raider',
        fireInterval: 1400, burst: 3, burstGap: 120, range: 330,
    },
    [ENEMY_KIND.SHOTGUN]: {
        ...GUNNER, label: 'Shotgun gangster', weapon: enemy_shotgun, health: 40, skin: 'gangster',
        fireInterval: 1500, range: 170, chaseSpeed: 0.95,
    },
    [ENEMY_KIND.PLASMA]: {
        ...GUNNER, label: 'Plasma gunner', weapon: enemy_plasma, health: 40, skin: 'trooper',
        fireInterval: 1400, burst: 2, burstGap: 280, range: 320,
    },
    [ENEMY_KIND.REVOLVER]: {
        ...GUNNER, label: 'Revolver gangster', weapon: enemy_revolver, health: 40, skin: 'gangster',
        fireInterval: 1100, range: 280,
    },
    [ENEMY_KIND.FLAMER]: {
        ...GUNNER, label: 'Flamer', weapon: enemy_flamethrower, health: 40, skin: 'trooper',
        fireInterval: 1000, burst: 8, burstGap: 60, range: 170, chaseSpeed: 0.9, onSpot: 'chase',
    },
    [ENEMY_KIND.ROCKETEER]: {
        ...GUNNER, label: 'Rocketeer', weapon: enemy_rocket, health: 40, skin: 'trooper',
        fireInterval: 3000, range: 500, reaction: 600,
    },
    [ENEMY_KIND.LASER]: {
        ...GUNNER, label: 'Laser trooper', weapon: enemy_laser, health: 40, skin: 'trooper',
        fireInterval: 1500, range: 500, viewDistance: 520,
    },
    [ENEMY_KIND.MACHINE_GUN]: {
        ...GUNNER, label: 'Heavy gunner', weapon: enemy_machine_gun, health: 40, skin: 'trooper',
        fireInterval: 1600, burst: 6, burstGap: 90, range: 380, chaseSpeed: 0.6,
    },
    [ENEMY_KIND.SNIPER]: {
        ...GUNNER, label: 'Sniper', weapon: enemy_sniper, health: 40, skin: 'raider',
        viewDistance: 750, reaction: 700, fireInterval: 2600, range: 700, turnTime: 1.4,
    },
    [ENEMY_KIND.BOSS]: {
        ...GUNNER, label: 'Gang boss', weapon: enemy_laser, health: 40, skin: 'trooper',
        fireInterval: 1100, burst: 2, burstGap: 250, range: 450, turnTime: 0.8, viewDistance: 520,
    },
    [ENEMY_KIND.TIGER]: {
        ...ANIMAL, label: 'Tiger', health: 35, footprint: FOOTPRINT.TIGER,
        fov: VIEW_ANGLE, viewDistance: 380, turnTime: 0.5, hitRadius: 24,
        patrolSpeed: 0.6, chaseSpeed: 1.25, damage: 20, attackRate: 700, reach: 46,
        aggroRadius: 160,
    },
    [ENEMY_KIND.BEAR]: {
        ...ANIMAL, label: 'Bear', health: 65, footprint: FOOTPRINT.BEAR,
        fov: VIEW_ANGLE, viewDistance: 300, turnTime: 1, hitRadius: 28,
        patrolSpeed: 0.45, chaseSpeed: 0.9, damage: 25, attackRate: 1000, reach: 50,
        aggroRadius: 320,
    },
    [ENEMY_KIND.ELEPHANT]: {
        ...ANIMAL, label: 'Elephant', health: 70, footprint: FOOTPRINT.ELEPHANT,
        fov: VIEW_ANGLE, viewDistance: 260, turnTime: 1.6, hitRadius: 38,
        patrolSpeed: 0.35, chaseSpeed: 0.8, damage: 30, attackRate: 1400, reach: 66,
        herd: true,
    },
};

// Animals of the north: copies of the desert animals with their own look (sprite + palette).
ENEMY_KINDS[ENEMY_KIND.SNOW_LEOPARD] = {
    ...ENEMY_KINDS[ENEMY_KIND.TIGER], label: 'Snow leopard', sprite: ENEMY_KIND.TIGER, palette: 'snow',
    aggroRadius: 320, footprint: FOOTPRINT.SNOW_LEOPARD,
};
ENEMY_KINDS[ENEMY_KIND.POLAR_BEAR] = {
    ...ENEMY_KINDS[ENEMY_KIND.BEAR], label: 'Polar bear', sprite: ENEMY_KIND.BEAR, palette: 'snow', health: 75,
    aggroRadius: 480, footprint: FOOTPRINT.POLAR_BEAR,
};
ENEMY_KINDS[ENEMY_KIND.MAMMOTH] = {
    ...ENEMY_KINDS[ENEMY_KIND.ELEPHANT], label: 'Mammoth', sprite: ENEMY_KIND.ELEPHANT, palette: 'snow', health: 75,
    footprint: FOOTPRINT.MAMMOTH,
};

// Animals of the jungle: copies of the desert animals with their own look.
ENEMY_KINDS[ENEMY_KIND.JAGUAR] = {
    ...ENEMY_KINDS[ENEMY_KIND.TIGER], label: 'Jaguar', sprite: ENEMY_KIND.TIGER, palette: 'jungle',
    aggroRadius: 280, chaseSpeed: 1.35,
};
ENEMY_KINDS[ENEMY_KIND.SLOTH_BEAR] = {
    ...ENEMY_KINDS[ENEMY_KIND.BEAR], label: 'Sloth bear', sprite: ENEMY_KIND.BEAR, palette: 'jungle', health: 60,
    aggroRadius: 360,
};
ENEMY_KINDS[ENEMY_KIND.FOREST_ELEPHANT] = {
    ...ENEMY_KINDS[ENEMY_KIND.ELEPHANT], label: 'Forest elephant', sprite: ENEMY_KIND.ELEPHANT, palette: 'jungle',
};

/** Smallest signed difference between two angles, in -PI..PI. */
function angleDiff(from, to) {
    let diff = (to - from) % (Math.PI * 2);
    if (diff > Math.PI) diff -= Math.PI * 2;
    if (diff < -Math.PI) diff += Math.PI * 2;
    return diff;
}

/** Can a body stand at (x, y)? Gangsters stay on the map; animals walk the empty land around it too. */
function isFreeSpot(x, y, isAnimal = false) {
    const inside = isAnimal
        ? game.isInWorld(x, y, BODY_RADIUS)
        : x > game.boardWidthFrom && x < game.boardWidthTo && y > game.boardHeightFrom && y < game.boardHeightTo;
    return inside && !isOnBlock(x, y, BODY_RADIUS);   // hazards do not stop a step: whoever goes in dies (see game.checkUnitHazard)
}

export class Enemy extends Unit {
    constructor(x, y, options) {
        const config = {...ENEMY_KINDS[options.kind], ...options};
        super(x, y, config.health, UNIT_TYPE.UNIT, config.weapon || weapon_gun1, config.skin);

        this.ai = true;
        this.kind = options.kind;
        this.sprite = config.sprite || options.kind;   // which animal body to draw
        this.palette = config.palette || 'default';
        this.config = config;
        this.isAnimal = config.isAnimal;
        this.isTarget = config.isTarget;
        this.footprint = config.footprint;
        this.isUnarmed = !!config.unarmed;   // shooting range dummy: no gun, never shoots
        this.grenadeCount = config.isAnimal || this.isUnarmed ? 0
            : ENEMY_GRENADES[0] + Math.floor(Math.random() * (ENEMY_GRENADES[1] - ENEMY_GRENADES[0] + 1));
        this.nextGrenadeAt = 0;
        this.shieldCount = config.isAnimal || this.isUnarmed ? 0 : 1;   // one shield, set in a fight (see tryPlaceShield)
        this.enemyMines = config.isAnimal || this.isUnarmed || Math.random() >= MINE_CARRY_CHANCE ? 0 : 1;
        this.shockMine = Math.random() < SHOCK_MINE_SHARE;
        this.nextMineAt = performance.now() + MINE_THINK_TIME * (1 + Math.random());
        this.group = options.group ?? `solo_${++soloCounter}`;   // herd animals share one
        this.foe = null;                     // animals: who it fights now
        this.calmMove = options.move || 'stand';

        this.angle = options.facing || 0;
        this.baseFacing = this.angle;
        this.home = game.grid.cellOf(x, y);
        this.state = ENEMY_STATE.CALM;
        this.provoked = config.aggro !== 'hurt';
        this.weaponLowered = true;

        this.lastSeen = null;
        this.lastSeenAt = 0;
        this.noise = null;
        this.suspiciousUntil = 0;

        this.nextShotAt = 0;
        this.burstLeft = config.burst;
        this.nextAttackAt = 0;
        this.attackFlash = 0;

        this.seenBodies = new Set();
        this.investigating = false;

        this.path = [];
        this.pathAt = 0;
        this.pathTarget = null;
        this.directMove = false;
        this.patrolTarget = null;
        this.prevCell = null;
        this.pauseUntil = 0;
        this.walkPhase = 0;
        this.scanPhase = Math.random() * Math.PI * 2;
        // not all at once: the first look around comes at a random moment
        this.nextLookAt = performance.now() + Math.random() * LOOK_AROUND_TIME;
        this.leaveExit = null;               // animals: {x, y} at the outer edge of the land around the map, to leave
        this.hasLeft = false;
        this.nextLeaveCheckAt = performance.now() + LEAVE_CHECK_TIME[0]
            + Math.random() * (LEAVE_CHECK_TIME[1] - LEAVE_CHECK_TIME[0]);
        // animals: sleep, walks across the map, territory
        this.sleeping = false;
        this.roamTarget = null;
        this.nextRoamAt = performance.now() + rand(ROAM_REST[0], ROAM_REST[1] * 2);
        this.territorial = false;            // the current fight is over its land
        this.fleeFrom = null;
        this.fleeUntil = 0;
        if (this.isAnimal && !game.range && Math.random() < SLEEP_START_CHANCE) this.fallAsleep(performance.now());
    }

    fallAsleep(now, until = now + rand(SLEEP_TIME[0], SLEEP_TIME[1])) {
        if (now < (this.noSleepUntil || 0)) return;   // a blast close by: too restless to sleep
        this.sleeping = true;
        this.sleepUntil = until;
        this.roamTarget = null;
        this.foe = null;
        this.state = ENEMY_STATE.CALM;
    }

    wakeUp(now) {
        if (!this.sleeping) return;
        this.sleeping = false;
        this.nextRoamAt = now + rand(ROAM_REST[0], ROAM_REST[1]);
        this.voice('attack', 4000);   // a grumpy growl
    }

    /**
     * A grenade or a mine went off close by (x, y): awake and not sleeping for a while.
     * A dangerous animal (with an aggression radius: cats, bears) goes for the closest foe it sees,
     * an elephant / mammoth runs from the blast. One that already fights or runs goes on with that.
     */
    onBlastNear(x, y, now) {
        if (this.isDead()) return;
        this.noSleepUntil = now + BLAST_NO_SLEEP_TIME;
        this.wakeUp(now);
        if (this.foe || now < this.fleeUntil) return;
        if (this.config.aggroRadius) {
            const foe = this.closerFoe(null);
            if (foe) {
                this.territorial = false;
                this.fight(foe, now);
            }
            return;
        }
        this.fleeFrom = {x, y};
        this.fleeUntil = now + FLEE_TIME;
        this.voice('flee', 2000);
    }

    /** Someone walks right up to a sleeper (the player only if moving: you can sneak past). */
    isDisturbed(now) {
        return this.animalFoes().some(other => this.gapTo(other) <= WAKE_GAP
            && (other !== game.user || isStepping(other, now)));
    }

    /** The middle of the land it guards: where it rests now. */
    territoryCenter() {
        return game.grid.center(this.home);
    }

    territoryRadius() {
        return TERRITORY_CELLS * Math.max(game.grid.stepX, game.grid.stepY);
    }

    /** Another big animal (not of its herd, not asleep) inside its land. */
    findIntruder() {
        const center = this.territoryCenter();
        const radius = this.territoryRadius();
        return game.enemies.find(other => other !== this && other.isAnimal && !other.isDead()
            && other.group !== this.group && !other.sleeping
            && Math.hypot(other.x - center.x, other.y - center.y) <= radius
            && isLineClear(this.x, this.y, other.x, other.y, 1, BLOCKS.VIEW));   // sees it: not through walls
    }

    isDead() {
        return this.health <= 0;
    }

    isBulletOn(x, y) {
        return Math.hypot(x - this.x, y - this.y) <= this.config.hitRadius;
    }

    /** Called by a bullet or a blast of the player. */
    onHit() {
        if (this.isAnimal) {
            this.onAttacked(game.user);
            return;
        }
        this.provoked = true;
        this.lastHurtAt = performance.now();   // under fire: time for the shield
        this.becomeAlert(performance.now());
        this.lastSeen = {x: game.user.x, y: game.user.y};
        this.lastSeenAt = performance.now();
    }

    /**
     * A shot or an explosion at (x, y) heard up to `soundDistance` in the open,
     * a third of it when a wall is in between. The enemy turns to the sound, gun ready.
     */
    onNoise(x, y, soundDistance, now) {
        if (this.isAnimal) {
            // a loud shot or blast close by wakes a sleeping animal; otherwise animals go by their radius
            const distance = Math.hypot(x - this.x, y - this.y);
            const heard = isLineClear(this.x, this.y, x, y, 1, BLOCKS.WALL) ? soundDistance : soundDistance * WALL_SOUND_FACTOR;
            if (this.sleeping && distance <= heard * NOISE_WAKE_SHARE) this.wakeUp(now);
            return;
        }
        if (!this.provoked || this.state === ENEMY_STATE.ALERT) {
            return;
        }
        const distance = Math.hypot(x - this.x, y - this.y);
        if (distance > soundDistance) {
            return;
        }
        if (distance > soundDistance * WALL_SOUND_FACTOR && !isLineClear(this.x, this.y, x, y, 1, BLOCKS.WALL)) {
            return;
        }
        this.isReady = true;              // heard a shot: will fire without the reaction delay
        this.state = ENEMY_STATE.SUSPICIOUS;
        this.noise = {x, y};
        this.suspiciousUntil = now + SUSPICIOUS_TIME;
        this.investigating = false;
        this.patrolTarget = null;
    }

    /**
     * A dead body in the view cone: walk to it, gun ready.
     * Each body is checked once per enemy.
     */
    lookForBodies(now) {
        game.bodies.forEach(body => {
            if (this.seenBodies.has(body)) return;
            const distance = Math.hypot(body.x - this.x, body.y - this.y);
            if (distance > this.config.viewDistance) return;
            const angle = Math.atan2(body.y - this.y, body.x - this.x);
            if (Math.abs(angleDiff(this.angle, angle)) > this.config.fov / 2) return;
            if (!isLineClear(this.x, this.y, body.x, body.y, 1, BLOCKS.VIEW)) return;

            this.seenBodies.add(body);
            this.state = ENEMY_STATE.SUSPICIOUS;
            this.noise = {x: body.x, y: body.y};
            this.investigating = true;
            this.suspiciousUntil = now + INVESTIGATE_TIME;
            this.patrolTarget = null;
        });
    }

    /** Big animals: roar / growl / trumpet, not more often than every `gap` ms. */
    voice(event, gap = 1500) {
        if (!this.isAnimal) return;
        const now = performance.now();
        if (now - (this.lastVoiceAt || 0) < gap) return;
        this.lastVoiceAt = now;
        playAnimalSound(event, this.sprite, this.x, this.y);
    }

    becomeAlert(now) {
        if (this.state !== ENEMY_STATE.ALERT) {
            this.voice('attack');   // an animal charges
            const reaction = this.isReady ? 0 : this.config.reaction;
            this.nextShotAt = Math.max(this.nextShotAt, now + reaction);
        }
        this.state = ENEMY_STATE.ALERT;
        this.patrolTarget = null;
    }

    canSee(user, distance, angleToUser) {
        if (!this.provoked || user.isDead()) {
            return false;
        }
        // Sight is fair both ways: the enemy sees the player only while the player can see the enemy -
        // the map cell it stands on is fully on the screen (no wall between) - and the player is in its view cone.
        // Then it sees however far. Off the screen (above / below / to the side) it never sees the player.
        // From behind its back the player stays unseen too (until a shot or a hit gives him away).
        const inRange = game.isCellOnScreen(this.x, this.y);
        const inCone = inRange && Math.abs(angleDiff(this.angle, angleToUser)) <= this.config.fov / 2;
        const hearsSteps = distance <= HEAR_STEPS_DISTANCE && isStepping(user, performance.now());
        if (!inCone && !hearsSteps) return false;
        return isUnutVisiable(this, game, false);   // walls block, and fog hides the player in it
    }

    /** How far the enemy sees now: its own range, or the whole screen while it is on the screen. */
    sightDistance() {
        if (!game.isCellOnScreen(this.x, this.y)) {
            return this.config.viewDistance;
        }
        return Math.max(this.config.viewDistance, Math.hypot(game.viewWidth, game.viewHeight));
    }

    /**
     * One AI step. dt - ms since the previous frame.
     */
    update(dt, now) {
        if (this.isDead()) {
            return;
        }
        if (this.isAnimal) {
            this.updateAnimal(dt, now);
            return;
        }
        const user = game.user;
        const distance = Math.hypot(user.x - this.x, user.y - this.y);
        const angleToUser = Math.atan2(user.y - this.y, user.x - this.x);
        const sees = this.canSee(user, distance, angleToUser);

        if (sees) {
            this.becomeAlert(now);
            this.lastSeen = {x: user.x, y: user.y};
            this.lastSeenAt = now;
        } else if (this.state === ENEMY_STATE.ALERT && now - this.lastSeenAt > MEMORY_TIME) {
            this.state = ENEMY_STATE.SUSPICIOUS;
            this.noise = this.lastSeen;
            this.suspiciousUntil = now + SUSPICIOUS_TIME;
        } else if (this.state !== ENEMY_STATE.ALERT && this.provoked) {
            this.lookForBodies(now);
        }

        if (this.state === ENEMY_STATE.SUSPICIOUS && now > this.suspiciousUntil) {
            this.state = ENEMY_STATE.CALM;
            this.isReady = false;
            this.baseFacing = this.angle;
            this.path = [];
        }

        this.weaponLowered = this.state === ENEMY_STATE.CALM;

        // An animal going for it (or a dangerous one close by): shoot it first, unless the player is nearer.
        const animal = this.findAnimalTarget(now);
        if (animal) {
            const animalDistance = Math.hypot(animal.x - this.x, animal.y - this.y);
            if (!sees || animalDistance < distance) {
                this.fightAnimal(animal, animalDistance, dt, now);
                return;
            }
        }
        const runs = this.isAnimal || this.config.onSpot === 'chase';
        let targetAngle = this.angle;
        let heading = null;

        if (this.state === ENEMY_STATE.ALERT) {
            if (sees) {
                targetAngle = angleToUser;
                if (this.isAnimal) {
                    if (distance > this.config.reach * 0.8) {
                        heading = this.goTo(user.x, user.y, this.config.chaseSpeed, now, true);
                    }
                    this.tryAttack(now, distance, angleToUser);
                } else {
                    if (runs && distance > this.config.range) {
                        heading = this.goTo(user.x, user.y, this.config.chaseSpeed, now, true);
                    }
                    this.tryPlaceShield(now, distance);
                    if (!this.tryThrowGrenade(now, distance)) this.tryShoot(now, distance, angleToUser);
                }
            } else {
                const {x, y} = this.lastSeen;
                targetAngle = Math.atan2(y - this.y, x - this.x);
                if (runs) {
                    heading = this.goTo(x, y, this.config.chaseSpeed, now, true);   // hunting the player down: reckless too
                }
            }
        } else if (this.state === ENEMY_STATE.SUSPICIOUS) {
            const {x, y} = this.noise;
            if (this.investigating && Math.hypot(x - this.x, y - this.y) < BODY_REACHED) {
                // Reached the body: look around for the killer.
                this.investigating = false;
                this.baseFacing = this.angle;
                this.suspiciousUntil = now + SUSPICIOUS_TIME * 2;
            }
            if (this.investigating) {
                targetAngle = Math.atan2(y - this.y, x - this.x);
                heading = this.goTo(x, y, this.config.patrolSpeed, now);
            } else if (Math.hypot(x - this.x, y - this.y) < BODY_REACHED) {
                targetAngle = this.baseFacing + Math.sin(now / 700 + this.scanPhase) * deg(120);
            } else {
                targetAngle = Math.atan2(y - this.y, x - this.x);
                if (runs) {
                    heading = this.goTo(x, y, this.config.patrolSpeed, now);
                }
            }
        } else if (this.calmMove === 'patrol') {
            this.lookAround(now);
            heading = this.patrol(now);
            if (heading === null) {
                targetAngle = this.baseFacing + Math.sin(now / 900 + this.scanPhase) * 0.6;
            }
        } else {
            this.lookAround(now);
            targetAngle = this.config.scan
                ? this.baseFacing + Math.sin(now / 1300 + this.scanPhase) * deg(65)
                : this.baseFacing;
        }

        if (heading !== null && !sees) this.tryPlaceMine(now);

        // While moving without seeing you the body looks where it goes.
        if (heading !== null && !(this.state === ENEMY_STATE.ALERT && sees)) {
            targetAngle = heading;
        }
        this.turnTo(targetAngle, dt);

        if (this.attackFlash > 0) this.attackFlash -= 1;
    }

    // ------------------------------------------------------------------ animals

    /** Everyone an animal may fight: the player, gangsters, other animals (not its own herd), raccoons, wolves and rats. */
    animalFoes() {
        return [
            game.user,
            ...game.enemies.filter(other => other !== this && (!other.isAnimal || other.group !== this.group)),
            ...(game.critters?.list || []),
        ].filter(isAliveFoe);
    }

    /** Gap between the bodies, px. */
    gapTo(foe) {
        return Math.hypot(foe.x - this.x, foe.y - this.y) - this.config.hitRadius - bodyRadiusOf(foe);
    }

    /** Gap at which the animal reaches the foe with its bite / claws / trunk. */
    biteGap() {
        return Math.max(4, this.config.reach - this.config.hitRadius - USER_BODY + 4);
    }

    herdMembers() {
        return game.enemies.filter(other => other !== this && other.group === this.group && !other.isDead());
    }

    /** The first living member of the herd leads; null when this animal leads or walks alone. */
    herdLeader() {
        if (!this.config.herd) return null;
        const leader = game.enemies.find(other => other.group === this.group && !other.isDead());
        return leader && leader !== this ? leader : null;
    }

    /** Start (or keep) fighting a foe. A herd joins in. */
    fight(foe, now = performance.now(), spread = true) {
        if (!isAliveFoe(foe) || foe === this) return;
        if (this.foe !== foe) this.voice('attack');
        this.foe = foe;
        this.giveUpAt = now + FIGHT_GIVE_UP_TIME;
        if (spread && this.config.herd) {
            this.herdMembers().forEach(member => member.fight(foe, now, false));
        }
    }

    /**
     * A foe it sees that is clearly closer than `current` (null when there is none).
     * An animal goes for the closest one: it does not know who shot it.
     */
    closerFoe(current) {
        const limit = current ? this.gapTo(current) - SWITCH_FOE_MARGIN : Infinity;
        return this.animalFoes()
            .filter(other => other !== current && (other === game.user || isOnScreen(other)))
            .map(other => ({other, gap: this.gapTo(other)}))
            .filter(({gap}) => gap < limit)
            .sort((a, b) => a.gap - b.gap)
            .find(({other}) => isLineClear(this.x, this.y, other.x, other.y, 1, BLOCKS.VIEW))?.other || null;
    }

    /** Hurt by someone (a bullet, a blast, a bite): fight - the closest foe it sees, not always the attacker. */
    onAttacked(attacker) {
        if (this.isDead() || !attacker || attacker === this) return;
        this.wakeUp(performance.now());
        if (performance.now() < this.fleeUntil) return;   // running away: no fighting back
        this.territorial = false;
        this.fight(this.closerFoe(attacker) || attacker);
    }

    updateAnimal(dt, now) {
        // asleep: lies still until its time is up, a hit, a loud noise or someone right next to it
        if (this.sleeping) {
            if (now < this.sleepUntil && !this.isDisturbed(now)) {
                this.state = ENEMY_STATE.CALM;
                return;
            }
            this.wakeUp(now);
        }

        // running away from a lost fight
        if (now < this.fleeUntil && this.fleeFrom) {
            const from = this.fleeFrom;
            const away = Math.atan2(this.y - from.y, this.x - from.x);
            const cell = Math.max(game.grid.stepX, game.grid.stepY);
            const heading = this.goTo(this.x + Math.cos(away) * cell * 3, this.y + Math.sin(away) * cell * 3,
                this.config.chaseSpeed, now);
            this.turnTo(heading ?? away, dt);
            return;
        }

        const foe = this.foe;
        if (foe && (!isAliveFoe(foe) || now > this.giveUpAt
            || Math.hypot(foe.x - this.x, foe.y - this.y) > FIGHT_GIVE_UP_DISTANCE)) {
            this.foe = null;
        }
        // a territory fight ends once the intruder is out of the land
        if (this.foe && this.territorial) {
            const center = this.territoryCenter();
            if (Math.hypot(this.foe.x - center.x, this.foe.y - center.y) > this.territoryRadius() * 1.6) {
                this.foe = null;
            }
        }
        // someone clearly closer came into sight: go for it instead
        if (this.foe) {
            const closer = this.closerFoe(this.foe);
            if (closer) {
                this.territorial = false;
                this.fight(closer, now, false);
            }
        }
        // badly hurt in a fight with another animal: run
        if (this.foe?.isAnimal && this.health < this.config.health * FLEE_HEALTH) {
            this.fleeFrom = this.foe;
            this.fleeUntil = now + FLEE_TIME;
            this.foe = null;
            this.voice('flee', 2000);
            return;
        }
        // Anyone within the aggression radius is attacked - a fight starts only in the player's view.
        if (!this.foe && this.config.aggroRadius && isWatched(this)) {
            const near = this.animalFoes()
                .filter(other => other === game.user || isOnScreen(other))
                .filter(other => isLineClear(this.x, this.y, other.x, other.y, 1, BLOCKS.VIEW))   // not through walls
                .map(other => ({other, gap: this.gapTo(other)}))
                .filter(({gap}) => gap <= this.config.aggroRadius)
                .sort((a, b) => a.gap - b.gap)[0];
            if (near) {
                this.territorial = false;
                this.fight(near.other, now);
            }
        }
        // Another big animal in its land: drive it out (only in the player's view: fights are to be watched).
        if (!this.foe && isWatched(this)) {
            const intruder = this.findIntruder();
            if (intruder && isOnScreen(intruder)) {
                this.territorial = true;
                this.fight(intruder, now);
                this.giveUpAt = now + TERRITORY_GIVE_UP_TIME;
            }
        }

        let targetAngle = this.angle;
        let heading = null;
        if (this.foe) {
            this.state = ENEMY_STATE.ALERT;
            this.roamTarget = null;
            const target = this.foe;
            const toFoe = Math.atan2(target.y - this.y, target.x - this.x);
            const gap = this.gapTo(target);
            targetAngle = toFoe;
            if (gap > this.biteGap() * 0.6) {
                heading = this.goTo(target.x, target.y, this.config.chaseSpeed, now);
            }
            this.tryBite(now, target, gap, toFoe);
            if (heading !== null && gap > this.biteGap()) targetAngle = heading;
        } else {
            this.state = ENEMY_STATE.CALM;
            this.territorial = false;
            const leader = this.herdLeader();
            if (!leader) this.thinkOfLeaving(now);
            if (this.leaveExit !== null) {
                const exit = this.leaveExit;   // a point at the far edge of the land around the map
                if (Math.hypot(exit.x - this.x, exit.y - this.y) < 8) {
                    this.hasLeft = true;   // off the map: the game removes it
                    return;
                }
                heading = this.goTo(exit.x, exit.y, this.config.patrolSpeed, now);
            } else if (leader && Math.hypot(leader.x - this.x, leader.y - this.y) > HERD_KEEP_UP) {
                heading = this.goTo(leader.x, leader.y, this.config.patrolSpeed * 1.15, now);   // keep up with the herd
            } else if (leader && leader.sleeping) {
                this.fallAsleep(now, leader.sleepUntil);   // the herd sleeps together
                return;
            } else if (!leader && !game.range) {
                heading = this.roam(now);
                if (heading === null) {
                    this.lookAround(now);
                    targetAngle = this.baseFacing + Math.sin(now / 900 + this.scanPhase) * 0.4;
                }
            } else {
                this.lookAround(now);
                targetAngle = leader ? leader.angle : this.baseFacing;
            }
            if (heading !== null) targetAngle = heading;
        }
        this.turnTo(targetAngle, dt);
        if (this.attackFlash > 0) this.attackFlash -= 1;
    }

    /**
     * Walk across the map: to a cell ROAM_STEPS away (mostly another room), rest there (its land now),
     * sometimes fall asleep, then go on. Returns the heading, or null while resting.
     */
    roam(now) {
        const grid = game.grid;
        if (this.roamTarget === null) {
            if (now < this.nextRoamAt) return null;
            const options = grid.cellsWithin(grid.cellOf(this.x, this.y), ROAM_STEPS[0], ROAM_STEPS[1]);
            if (!options.length) {
                this.nextRoamAt = now + ROAM_REST[1];
                return null;
            }
            this.roamTarget = options[Math.floor(Math.random() * options.length)];
        }
        const {x, y} = grid.center(this.roamTarget);
        if (Math.hypot(x - this.x, y - this.y) < 8) {
            // arrived: this is its land now
            this.home = this.roamTarget;
            this.roamTarget = null;
            this.baseFacing = this.angle;
            this.nextRoamAt = now + rand(ROAM_REST[0], ROAM_REST[1]);
            if (Math.random() < SLEEP_AFTER_WALK_CHANCE) this.fallAsleep(now);
            return null;
        }
        const heading = this.goTo(x, y, this.config.patrolSpeed, now);
        if (heading === null && !this.path.length && !this.directMove) {
            this.roamTarget = null;   // no way there (a wall was built?): pick another place later
            this.nextRoamAt = now + ROAM_REST[0];
        }
        return heading;
    }

    /** A calm animal (or a herd leader) sometimes decides to go away: to the nearest free edge cell. */
    thinkOfLeaving(now) {
        if (game.range || this.leaveExit !== null || now < this.nextLeaveCheckAt) return;
        this.nextLeaveCheckAt = now + LEAVE_CHECK_TIME[0] + Math.random() * (LEAVE_CHECK_TIME[1] - LEAVE_CHECK_TIME[0]);
        if (Math.random() >= LEAVE_CHANCE) return;
        const cell = nearestEdgeCell(this.x, this.y);
        if (cell === null) return;
        const exit = worldEdgePoint(cell);
        this.leaveExit = exit;
        if (this.config.herd) this.herdMembers().forEach(member => member.leaveExit = exit);   // the herd goes too
    }

    /** Bite / claws / trunk: the player, another animal or a raccoon, wolf or rat. */
    tryBite(now, foe, gap, toFoe) {
        if (now < this.nextAttackAt || gap > this.biteGap()) return;
        if (Math.abs(angleDiff(this.angle, toFoe)) > 0.9) return;
        this.voice('attack', 2500);
        this.attackFlash = 10;
        this.nextAttackAt = now + this.config.attackRate;
        const damage = this.config.damage;
        if (foe === game.user) {
            game.hurtUser(damage, {x: this.x, y: this.y});
        } else if (foe.isCritter) {
            foe.health -= damage;
            foe.onHurt(this, this);
        } else {
            foe.health -= damage;
            if (foe.isDead()) foe.killedByCritter = true;   // killed by an animal: not the player's kill
            foe.onAttacked?.(this);
        }
    }

    /** Calm enemies (standing ones too) turn LOOK_AROUND_ANGLE to a random side every LOOK_AROUND_TIME. */
    lookAround(now) {
        if (now < this.nextLookAt) {
            return;
        }
        this.nextLookAt = now + LOOK_AROUND_TIME;
        this.baseFacing += (Math.random() < 0.5 ? -1 : 1) * deg(LOOK_AROUND_ANGLE);
    }

    turnTo(targetAngle, dt) {
        const maxTurn = Math.PI / this.config.turnTime * dt / 1000;
        const diff = angleDiff(this.angle, targetAngle);
        this.angle += Math.max(-maxTurn, Math.min(maxTurn, diff));
    }

    /**
     * Walk to a point: straight when nothing is in the way, otherwise along a grid path.
     * reckless: attacking the player - too aggressive to watch its step, so the way may go through hazards.
     * Returns the heading of the move (or null when it stays).
     */
    goTo(tx, ty, speed, now, reckless = false) {
        const grid = game.grid;
        const myCell = grid.cellOf(this.x, this.y);
        const targetCell = grid.cellOf(tx, ty);

        if (now - this.pathAt > PATH_REFRESH || this.pathTarget !== targetCell || this.pathReckless !== reckless) {
            this.pathAt = now;
            this.pathTarget = targetCell;
            this.pathReckless = reckless;
            // planned: around hazards, unless reckless (then only walls and trees are in the way)
            this.directMove = isLineClear(this.x, this.y, tx, ty, BODY_RADIUS, reckless ? BLOCKS.WALK : BLOCKS.SAFE);
            this.path = this.directMove ? [] : grid.path(myCell, targetCell, reckless);
        }

        let wx = tx, wy = ty;
        if (!this.directMove && !game.isOnMap(this.x, this.y)) {
            ({x: wx, y: wy} = grid.center(myCell));   // on the land around the map: first to the nearest map cell
        } else if (!this.directMove) {
            if (this.path[0] === myCell) {
                const c = grid.center(myCell);
                if (Math.hypot(c.x - this.x, c.y - this.y) < 6) this.path.shift();
            }
            if (!this.path.length) {
                // in the target's cell already (or the target is on the land around it): straight there
                if (myCell === targetCell) return this.step(tx, ty, speed);
                return null;
            }
            ({x: wx, y: wy} = grid.center(this.path[0]));
        }
        return this.step(wx, wy, speed);
    }

    /** Random walk around the home cell with short pauses. */
    patrol(now) {
        if (now < this.pauseUntil) {
            return null;
        }
        const grid = game.grid;
        if (this.patrolTarget === null) {
            const myCell = grid.cellOf(this.x, this.y);
            const cols = grid.cols;
            const homeCol = this.home % cols, homeRow = Math.floor(this.home / cols);
            const options = grid.neighbors(myCell).filter(cell =>
                Math.abs(cell % cols - homeCol) + Math.abs(Math.floor(cell / cols) - homeRow) <= 3);
            const fresh = options.filter(cell => cell !== this.prevCell);
            const pick = (fresh.length ? fresh : options);
            if (!pick.length) {
                return null;
            }
            this.prevCell = myCell;
            this.patrolTarget = pick[Math.floor(Math.random() * pick.length)];
        }
        const {x, y} = grid.center(this.patrolTarget);
        if (Math.hypot(x - this.x, y - this.y) < 3) {
            this.patrolTarget = null;
            this.baseFacing = this.angle;
            if (Math.random() < 0.35) {
                this.pauseUntil = now + 700 + Math.random() * 1500;
            }
            return null;
        }
        return this.step(x, y, this.config.patrolSpeed);
    }

    /**
     * Move towards a point, sliding along walls. Moves only when roughly facing that way.
     */
    step(tx, ty, speed) {
        const dx = tx - this.x;
        const dy = ty - this.y;
        const distance = Math.hypot(dx, dy);
        if (distance < 0.5) {
            return null;
        }
        const heading = Math.atan2(dy, dx);
        if (Math.abs(angleDiff(this.angle, heading)) > RUN_TOLERANCE) {
            return heading; // turn first
        }
        const length = Math.min(speed * game.gameSpeed, distance);
        const nx = this.x + dx / distance * length;
        const ny = this.y + dy / distance * length;
        const oldX = this.x, oldY = this.y;

        if (isFreeSpot(nx, ny, this.isAnimal)) {
            this.x = nx;
            this.y = ny;
        } else if (isFreeSpot(nx, this.y, this.isAnimal)) {
            this.x = nx;
        } else if (isFreeSpot(this.x, ny, this.isAnimal)) {
            this.y = ny;
        }
        this.walkPhase += Math.hypot(this.x - oldX, this.y - oldY) * 0.25;
        return heading;
    }

    /**
     * The animal a gangster fights now: the one that attacked it (this.foe, set by onAttacked), one that goes
     * for it, or an awake dangerous one (with an aggression radius) close by in its sight.
     * A new fight starts only in the player's view (this gangster watched, the animal on the screen);
     * one that has started goes on.
     */
    findAnimalTarget(now) {
        if (this.isUnarmed) return null;
        if (this.foe && (!this.foe.isAnimal || this.foe.isDead() || now > this.giveUpAt
            || Math.hypot(this.foe.x - this.x, this.foe.y - this.y) > FIGHT_GIVE_UP_DISTANCE)) {
            this.foe = null;
        }
        if (this.foe) return this.foe;
        if (!isWatched(this)) return null;
        const animal = game.enemies
            .filter(other => other.isAnimal && !other.isDead() && !other.sleeping && isOnScreen(other))
            .filter(other => other.foe === this || (other.config.aggroRadius
                && Math.hypot(other.x - this.x, other.y - this.y) <= ANIMAL_DANGER_DISTANCE))
            .filter(other => isLineClear(this.x, this.y, other.x, other.y, 1, BLOCKS.VIEW))
            .sort((a, b) => Math.hypot(a.x - this.x, a.y - this.y) - Math.hypot(b.x - this.x, b.y - this.y))[0];
        if (animal) {
            this.foe = animal;
            this.giveUpAt = now + FIGHT_GIVE_UP_TIME;
        }
        return animal || null;
    }

    /** Turn to the animal and shoot; a 'chase' gangster closes in when it is out of range. */
    fightAnimal(animal, distance, dt, now) {
        this.weaponLowered = false;
        const angle = Math.atan2(animal.y - this.y, animal.x - this.x);
        let heading = null;
        const inSight = isLineClear(this.x, this.y, animal.x, animal.y, 1, BLOCKS.VIEW);
        if (!inSight || (this.config.onSpot === 'chase' && distance > this.config.range)) {
            heading = this.goTo(animal.x, animal.y, this.config.chaseSpeed, now);
        }
        if (inSight) this.tryShoot(now, distance, angle);
        this.turnTo(inSight || heading === null ? angle : heading, dt);
        if (this.attackFlash > 0) this.attackFlash -= 1;
    }

    /** Walking (and not seeing the player): now and then leave its mine on the way, more likely when alarmed. */
    tryPlaceMine(now) {
        if (this.enemyMines <= 0 || now < this.nextMineAt) return;
        this.nextMineAt = now + MINE_THINK_TIME;
        const chance = this.state === ENEMY_STATE.CALM ? MINE_CHANCE_CALM : MINE_CHANCE_ALARMED;
        if (Math.random() >= chance || !game.canPlaceEnemyMine(this.x, this.y)) return;
        game.placeEnemyMine(this, this.shockMine);
        this.enemyMines -= 1;
    }

    /**
     * In a gunfight with the player (seen, within its gun's range, and shot at or close): set the shield
     * facing the player and hide behind it. Once per level.
     */
    tryPlaceShield(now, distance) {
        if (this.shieldCount <= 0 || distance > (this.config.range || 500)) return;
        const underFire = now - (this.lastHurtAt || 0) < 3000;
        if (!underFire && distance > 260) return;
        game.placeEnemyShield(this);
        this.shieldCount -= 1;
    }

    /** Sometimes throw a grenade at the player it sees (not too close, within throwing range). */
    tryThrowGrenade(now, distance) {
        if (this.grenadeCount <= 0 || now < this.nextGrenadeAt) return false;
        if (distance < GRENADE_MIN_DISTANCE || distance > GRENADE.range) return false;
        this.nextGrenadeAt = now + GRENADE_THINK_TIME;
        if (Math.random() >= GRENADE_CHANCE) return false;
        const miss = Math.random() * GRENADE_MISS, missAngle = Math.random() * Math.PI * 2;
        game.throwEnemyGrenade(this, game.user.x + Math.cos(missAngle) * miss, game.user.y + Math.sin(missAngle) * miss);
        this.grenadeCount -= 1;
        this.nextGrenadeAt = now + GRENADE_COOLDOWN;
        this.nextShotAt = Math.max(this.nextShotAt, now + 700);   // the throw takes a moment
        return true;
    }

    tryShoot(now, distance, angleToUser) {
        if (this.isUnarmed) return;
        if (now < this.nextShotAt || distance > this.weapon.maxDistance * 0.95) {
            return;
        }
        if (Math.abs(angleDiff(this.angle, angleToUser)) > AIM_TOLERANCE) {
            return;
        }
        if (this.bulletAmount <= 0) {
            this.reloadGun();
            this.burstLeft = this.config.burst;
            this.nextShotAt = now + 1200;
            return;
        }
        // Aim where the gun points (it may still be turning), with a small spread.
        const spread = (Math.random() - 0.5) * 0.12;
        this.aimX = this.x + Math.cos(this.angle + spread) * distance;
        this.aimY = this.y + Math.sin(this.angle + spread) * distance;
        this.shootSingle();

        this.burstLeft -= 1;
        if (this.burstLeft > 0) {
            this.nextShotAt = now + this.config.burstGap;
        } else {
            this.burstLeft = this.config.burst;
            this.nextShotAt = now + this.config.fireInterval;
        }
    }

    tryAttack(now, distance, angleToUser) {
        if (now < this.nextAttackAt || distance > this.config.reach) {
            return;
        }
        if (Math.abs(angleDiff(this.angle, angleToUser)) > 0.9) {
            return;
        }
        this.voice('attack', 2500);
        game.hurtUser(this.config.damage, {x: this.x, y: this.y});
        this.attackFlash = 10;
        this.nextAttackAt = now + this.config.attackRate;
    }

    render(_directionX, _directionY, ctx) {
        if (this.isDead()) {
            this.isAnimal ? drawDeadAnimal(ctx, this) : drawDeadUnit(ctx, this);
            return;
        }
        if (this.isAnimal) {
            drawAnimal(ctx, this);
            if (this.sleeping) drawSleepMarks(ctx, this.x, this.y - (this.config.hitRadius || 24) - 8);
            return;
        }
        drawShadow(ctx, this.x, this.y);
        drawUnit(ctx, this);
        if (this.showFireFromGunImage > 0) {
            this.showFireFromGunImage -= 1;
        }
    }

    /** Animals with an aggression radius: the area they attack anyone in. */
    renderProtectedRadius(ctx) {
        if (this.isDead() || !this.isAnimal || !this.config.aggroRadius || this.sleeping) return;   // a sleeper attacks nobody
        drawProtectedRadius(ctx, this.x, this.y, this.config.hitRadius + this.config.aggroRadius, !!this.foe);
    }

    renderCone(ctx) {
        if (this.isDead() || !this.provoked || this.isAnimal) {   // animals go by their aggression radius
            return;
        }
        drawVisionCone(ctx, this.x, this.y, this.angle, this.config.fov, this.sightDistance(),
            this.state === ENEMY_STATE.ALERT);
        drawHearingArea(ctx, this.x, this.y, this.angle, this.config.fov, HEAR_STEPS_DISTANCE);
    }

    renderBars(ctx) {
        if (this.isDead()) {
            return;
        }
        const offsetY = this.sprite === ENEMY_KIND.ELEPHANT ? 14 : 0;
        drawUnitBars(ctx, this, {showAmmoText: false, showAmmoBar: !this.isAnimal && !this.isUnarmed, offsetY});
        const mark = {[ENEMY_STATE.ALERT]: '!', [ENEMY_STATE.SUSPICIOUS]: '?'}[this.state];
        if (mark) {
            drawAlertMarker(ctx, this.x, this.y - 64 - offsetY - (this.isAnimal ? 3 : 14), mark);
        }
    }
}

/** Gun types the enemies of a level carry: the only guns the player can get there. */
export function getEnemyGunTypes(levelEnemies) {
    const types = new Set();
    levelEnemies.forEach(({kind}) => {
        const config = ENEMY_KINDS[kind];
        if (!config.isAnimal) types.add(config.weapon.type);
    });
    return types;
}

/**
 * Create mission enemies from parsed level data ({kind, index, facing, ...}).
 */
export function createMissionEnemies(levelEnemies) {
    const enemies = levelEnemies.map(({index, offset, ...options}) => {
        const {x, y} = offset ? spotNear(index, offset) : game.grid.center(index);
        return new Enemy(x, y, options);
    });
    makeHerds(enemies);
    return enemies;
}

/**
 * A free spot `offset.distance` px from the middle of the cell, at `offset.angle`; when that one is in a wall,
 * a tree or a hazard, other angles and shorter distances (down to the cell middle itself).
 */
function spotNear(index, {distance, angle}) {
    const grid = game.grid;
    const center = grid.center(index);
    for (const share of [1, 0.66, 0.33]) {
        for (let turn = 0; turn < 8; turn++) {
            const a = angle + turn * Math.PI / 4;
            const x = center.x + Math.cos(a) * distance * share;
            const y = center.y + Math.sin(a) * distance * share;
            if (!isOnBlock(x, y, BODY_RADIUS) && grid.isFree(grid.cellOf(x, y))) return {x, y};
        }
    }
    return center;
}

/** The point at the outer edge of the land around the map, straight out from a map edge cell. */
export function worldEdgePoint(index) {
    const grid = game.grid;
    const col = index % grid.cols, row = Math.floor(index / grid.cols);
    const {x, y} = grid.center(index);
    const pad = BODY_RADIUS + 6;
    if (col === 0) return {x: pad, y};
    if (col === grid.cols - 1) return {x: game.worldWidth - pad, y};
    if (row === 0) return {x, y: pad};
    return {x, y: game.worldHeight - pad};
}

/** Free cells on the edge of the map. */
function edgeCells() {
    const grid = game.grid;
    const cells = [];
    for (let row = 0; row < grid.rows; row++) {
        for (let col = 0; col < grid.cols; col++) {
            if (row !== 0 && row !== grid.rows - 1 && col !== 0 && col !== grid.cols - 1) continue;
            const index = row * grid.cols + col;
            if (grid.isFree(index)) cells.push(index);
        }
    }
    return cells;
}

/**
 * A big animal of `kind` comes from outside: it appears at the outer edge of the land around the map,
 * out of the player's sight, awake, and walks into the map. null when there is no such place now.
 */
export function createArrivingAnimal(kind) {
    const options = edgeCells()
        .map(cell => ({cell, spot: worldEdgePoint(cell)}))
        .filter(({spot}) => !game.isOnScreen(spot.x, spot.y, 60));
    if (!options.length) return null;
    const {cell, spot} = options[Math.floor(Math.random() * options.length)];
    const {x: cx, y: cy} = game.grid.center(cell);
    const animal = new Enemy(spot.x, spot.y, {kind, move: 'patrol', facing: Math.atan2(cy - spot.y, cx - spot.x)});
    animal.sleeping = false;
    const inside = game.grid.cellsWithin(cell, ROAM_STEPS[0] / 2, ROAM_STEPS[1] / 2);
    animal.roamTarget = inside.length ? inside[Math.floor(Math.random() * inside.length)] : cell;
    return animal;
}

/** The free cell on the map border closest to (x, y), or null. */
function nearestEdgeCell(x, y) {
    const grid = game.grid;
    let best = null, bestDistance = Infinity;
    for (let row = 0; row < grid.rows; row++) {
        for (let col = 0; col < grid.cols; col++) {
            if (row !== 0 && row !== grid.rows - 1 && col !== 0 && col !== grid.cols - 1) continue;
            const index = row * grid.cols + col;
            if (!grid.isFree(index)) continue;
            const c = grid.center(index);
            const distance = Math.hypot(c.x - x, c.y - y);
            if (distance < bestDistance) {
                best = index;
                bestDistance = distance;
            }
        }
    }
    return best;
}

/** Herd animals of one kind standing close together at the start become one herd (one group). */
function makeHerds(enemies) {
    addHerdCompanions(enemies);
    const near = HERD_DISTANCE * Math.max(game.grid.stepX, game.grid.stepY);
    const herdAnimals = enemies.filter(enemy => enemy.config.herd);
    herdAnimals.forEach(enemy => {
        // join the herd of a close animal of the same kind that already has one
        const mate = herdAnimals.find(other => other !== enemy && other.kind === enemy.kind
            && other.group.startsWith('herd_') && Math.hypot(other.x - enemy.x, other.y - enemy.y) <= near);
        enemy.group = mate ? mate.group : `herd_${++soloCounter}`;
    });
}

/** A herd animal placed alone may bring 1-2 companions of its kind into free cells next to it. */
function addHerdCompanions(enemies) {
    if (game.range) return;
    const grid = game.grid;
    const taken = new Set(enemies.map(enemy => grid.cellOf(enemy.x, enemy.y)));
    const near = HERD_DISTANCE * Math.max(grid.stepX, grid.stepY);
    enemies
        .filter(enemy => enemy.config.herd)
        .filter(enemy => !enemies.some(other => other !== enemy && other.kind === enemy.kind
            && Math.hypot(other.x - enemy.x, other.y - enemy.y) <= near))
        .filter(() => Math.random() < HERD_COMPANION_CHANCE)
        .forEach(enemy => {
            const count = 1 + Math.floor(Math.random() * 2);
            grid.neighbors(grid.cellOf(enemy.x, enemy.y))
                .filter(cell => !taken.has(cell))
                .slice(0, count)
                .forEach(cell => {
                    taken.add(cell);
                    const {x, y} = grid.center(cell);
                    enemies.push(new Enemy(x, y, {kind: enemy.kind, move: enemy.calmMove, facing: enemy.angle}));
                });
        });
}
