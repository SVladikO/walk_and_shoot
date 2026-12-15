import {isBlockSeen, isUnutVisiable, showGameOver,} from "./utils";
import {style} from './settings';
import {createShield, doesLineCrossShield, drainShield, drawShield, isInsideShield, isOnShield, pushOutOfShield,
    START_SHIELDS} from './shield';
import {getUser} from "./constructors";
import {getScreen} from './screen';
import {themedSkin} from "./sprites";
import {drawFog, drawHazardDeath, drawSinking, SINK_TIME} from "./terrain-sprites";
import {loadStepSounds, playStepSound} from "./step-sounds";
import {HAZARD} from "./types";

import {BLAST_TIME, createBlast, drawBlast, drawArena, drawBlockDamage, drawLayerInSight, drawHitMarks, drawBurning, drawDroppedGun, drawFrozen, drawHearingArea, drawHiddenArea, drawScorch, drawSoundWave, drawWeaponRange} from "./sprites";
import {getWeaponByType, weapon_gun4, WEAPONS} from "./gun";
import {UNIT_TYPE} from "./types";
import {createGrid} from "./grid";
import {createArrivingAnimal, createMissionEnemies, Enemy, HEAR_STEPS_DISTANCE, isStepping, VIEW_ANGLE} from "./enemy";
import {
    getBiteText,
    getRangeMineSpots,
    getRangeTargetSpots,
    RANGE_MINE_RESPAWN_TIME,
    rangeRowOf,
    rangeUserCell,
} from "./range.data";
import {drawPrint, FOOTPRINT, Footprints, STRIDE} from "./footprints";
import {playExplosionSound} from "./explosion-sound";
import {createLightning, drawLightning, drawLightningScorch, LIGHTNING_DAMAGE_SHARE, LIGHTNING_SECOND_DELAY, LIGHTNING_TIME, playThunderSound,
    ARC_TIME, createArc, drawArc, createShockBlast, drawShockBlast, SHOCK_BLAST_TIME, drawShocked, playZapSound} from "./lightning";
import {Critter, CRITTER_KINDS, Critters, drawCritter, drawCritterBar, drawDeadCritter} from "./critters";
import {ChunkedLayer} from "./map-chunks";
import {DamageNumbers} from "./damage-numbers";
import {createPickupEffect, drawPickupEffect, PICKUP_EFFECT_TIME} from "./pickup-effects";
import {createGifts, drawGift, GIFT, GIFT_HEAL_SHARE, isInGiftZone, rollGift} from "./mystery-gift";
import {DOOR_APPEAR_TIME, drawExitDoor, drawExitLabel, drawExitPointer, drawTeleport, isInExitDoor, TELEPORT_TIME} from "./exit-door";
import {playAnimalSound} from "./animal-sounds";
import {
    BOTTLE,
    createBottles,
    DAMAGE_BOOST,
    DAMAGE_BOOST_TIME,
    drawBottles,
    drawDamageBoost,
    drawHealing,
    drawPickupText,
    dropLoot,
    getBottleAt,
    getBottlesToAutoTake,
    AUTO_PICKUP_REACH,
    HEAL_SPEED,
    isInReach,
} from "./pickups";
import {
    createGrenade,
    createMine,
    grenadeConfig,
    drawGrenade,
    drawMine,
    isMineTriggered,
    MINE,
    SHOCK_MINE,
    START_GRENADES,
    START_MINES,
    START_SHOCK_GRENADES,
    START_SHOCK_MINES,
    updateGrenade,
} from "./explosives";

const OWN_FOG_ALPHA = 0.7;   // fog over the patch the player hides in: he still makes himself out under it
const ANIMAL_ARRIVE_TIME = [30000, 60000];   // ms of play between two big animals coming from outside the map
const rand = (min, max) => min + Math.random() * (max - min);
const MINE_CHAIN_DELAY = 150;  // ms - a mine caught in a blast goes off this much later (mines in a row: one by one)
const STARTLE_GAP = 60;      // px past the edge of a blast: animals and critters there wake up, then attack or run

/** What the GAME OVER popup says after a hazard. */
const HAZARD_DEATH_TEXT = {
    [HAZARD.QUICKSAND]: 'Swallowed by quicksand',
    [HAZARD.THIN_ICE]: 'The ice broke under you',
    [HAZARD.SWAMP]: 'Sucked into the swamp',
};

const SCREEN_MARGIN = 70;              // px left around the map when the screen is cut into cells
const distanceFromBorder = SCREEN_MARGIN * 3;   // px of empty land around the map: animals walk there, come from there
const PLASMA_FREEZE_TIME = weapon_gun4.freezeTime;
const HIT_MARK_TIME = 1500;  // ms a hit direction mark stays around the player
const ENEMY_STEP_HEAR_DISTANCE = 50;   // px - the player hears an enemy soldier's steps only this close
/**
 * Distance from a blast to the nearest edge of a body (0 when the blast is on it).
 * Blast damage rings count from there: a ring that touches the body deals its damage.
 */
const blastGap = (unit, x, y, bodyRadius) => Math.max(0, Math.hypot(unit.x - x, unit.y - y) - bodyRadius);
const userBody = () => style.user.dorRadius;
const enemyBody = enemy => enemy.config?.hitRadius ?? enemy.radius ?? 0;

const BLOCK_HEALTH = 120;  // wall health: every bullet takes its damage, at 0 the wall falls apart

/** Camera zoom: < 1 shows more of the map. Kept between visits. */
export const ZOOM = {min: 0.5, max: 1.5, step: 0.1, default: 0.8};
// v3: the default went back from 90% to 80%; the new key drops zoom saved under the old default once
const ZOOM_STORAGE_KEY = 'walk_and_shoot.zoom.v3';

const HUD_TOP = 60;   // px of the screen covered by the top HUD bar

function loadZoom() {
    const saved = Number(window.localStorage?.getItem(ZOOM_STORAGE_KEY));
    return saved >= ZOOM.min && saved <= ZOOM.max ? saved : ZOOM.default;
}

/** World rectangle {x0, y0, x1, y1} around a point. */
const around = (x, y, radius) => ({x0: x - radius, y0: y - radius, x1: x + radius, y1: y + radius});

function getUserCoordinatesFromPosition({colIndex, rowIndex}, {screenStepX, screenStepY}) {
    // the middle of that cell; the map starts after the land around it
    return {
        x: distanceFromBorder + colIndex * screenStepX + screenStepX / 2,
        y: distanceFromBorder + rowIndex * screenStepY + screenStepY / 2,
    }
}

/**
 * Two wall blocks for cover right next to the player's start (missions, not the range):
 * one cell toward the nearest enemy plus a side cell. Never on anything else, never cutting a way.
 */
function coverBlocks(level) {
    const start = level.userStartIndex;
    if (!level.isMission || level.isRange || start === undefined || !level.enemies?.length) return [];
    const cols = level.cols || 16, rows = level.rows || 8, total = cols * rows;
    const col = i => i % cols, row = i => Math.floor(i / cols);
    const taken = new Set([start, level.exitIndex, ...(level.blockIds || []), ...(level.treeIds || []),
        ...(level.healthIds || []), ...(level.damageIds || []), ...(level.hazards || []).map(h => h.index),
        ...level.enemies.map(e => e.index)]);
    const nearest = level.enemies.reduce((a, b) =>
        Math.hypot(col(a.index) - col(start), row(a.index) - row(start))
        <= Math.hypot(col(b.index) - col(start), row(b.index) - row(start)) ? a : b);
    const dx = Math.sign(col(nearest.index) - col(start)), dy = Math.sign(row(nearest.index) - row(start));
    const at = (c, r) => (c >= 0 && c < cols && r >= 0 && r < rows ? r * cols + c : -1);
    const c0 = col(start), r0 = row(start);
    // front cell first, then its sides, then the other neighbours
    const order = [[dx, dy], [dx || 1, dy ? dy : 1], [dx || -1, dy ? dy : -1], [dx, 0], [0, dy],
        [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]
        .filter(([x, y]) => x || y).map(([x, y]) => at(c0 + x, r0 + y));
    const wall = new Set([...(level.blockIds || []), ...(level.treeIds || [])]);
    const reachesAll = extra => {
        const seen = new Set([start]);
        const queue = [start];
        while (queue.length) {
            const i = queue.pop();
            [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([x, y]) => {
                const n = at(col(i) + x, row(i) + y);
                if (n < 0 || seen.has(n) || wall.has(n) || extra.has(n)) return;
                seen.add(n);
                queue.push(n);
            });
        }
        return level.enemies.every(e => seen.has(e.index)) && (level.exitIndex < 0 || level.exitIndex === undefined
            || seen.has(level.exitIndex));
    };
    const picked = new Set();
    for (const i of order) {
        if (picked.size === 2) break;
        if (i < 0 || i >= total || taken.has(i) || picked.has(i)) continue;
        if (reachesAll(new Set([...picked, i]))) picked.add(i);
    }
    return [...picked];
}

class Game {
    // The saved zoom is known before the first level starts: the header zoom label reads it on its first render.
    zoom = loadZoom();

    init({
             onSetIsUserDead,
             onLevelComplete = () => {},
             onUserDied = () => {},
             gameSpeed,
             shootVolume,
             soundVolumes,
             isBulletFlyLimited,
             isUserControlBulletDirection,
             isBigBulletsImageEnabled,
             isVisibleAllEnemy,
             isStepsOnlyInSight = true,
             isAutoShoot,
         }) {
        this.onSetIsUserDead = onSetIsUserDead;
        this.onLevelComplete = onLevelComplete;
        this.onUserDied = onUserDied;
        this.footprints = new Footprints();
        this.critters = new Critters();   // raccoons, wolves and rats living on the map
        this.damageNumbers = new DamageNumbers();   // "-12" floating over whoever got hurt
        this.isUserControlBulletDirection = isUserControlBulletDirection;
        this.isBigBulletsImageEnabled = isBigBulletsImageEnabled;
        this.isVisibleAllEnemy = isVisibleAllEnemy;
        this.isStepsOnlyInSight = isStepsOnlyInSight;
        this.isAutoShoot = !!isAutoShoot;

        ////// BORD RELATED \\\\\\\

        // As units may move out of board or be partially hidden
        // I made design to move from border on the same distance.
        this.boardWidthFrom = distanceFromBorder;
        this.boardWidthTo = window.innerWidth - distanceFromBorder;
        this.boardHeightFrom = distanceFromBorder;
        this.boardHeightTo = window.innerHeight - distanceFromBorder;

        this.boardWidth = window.innerWidth;
        this.boardHeigh = window.innerHeight;

        this.static_canvas_board = document.getElementById('static_canvas_game_board');
        this.static_ctx = this.static_canvas_board.getContext("2d");
        this.static_ctx.canvas.width = this.boardWidth;
        this.static_ctx.canvas.height = this.boardHeigh;

        this.canvas_board = document.getElementById('canvas_game_board');
        this.ctx = this.canvas_board.getContext("2d");
        this.ctx.canvas.width = this.boardWidth;
        this.ctx.canvas.height = this.boardHeigh;

        this.mousePositionX = 0;   // world coordinates
        this.mousePositionY = 0;
        this.screenMouseX = 0;     // screen coordinates
        this.screenMouseY = 0;
        this.camX = 0;
        this.camY = 0;
        this.zoom = loadZoom();
        this.static_canvas_board.style.transformOrigin = '0 0';

        this.gameSpeed = gameSpeed;
        this.shootVolume = shootVolume;
        this.soundVolumes = {...soundVolumes};   // loudness of each group of sounds (sound-volume.js)
        game.isBulletFlyLimited = isBulletFlyLimited;
        this.inPlay = false;
        this.levelId = 0;
        this.flyBullets = [];
        this.user = null;
        this.enemies = null;
        this.rectangles = null;
        this.finishCoordinates = null;
        this.myReqId = 0;
    }

    stopAnimation() {
        window.cancelAnimationFrame(this.myReqId)
    }

    /** waiting: draw the level but keep it still until go() (the gun choice before a level). */
    start(level, {waiting = false} = {}) {
        this.waiting = waiting;
        /**
         * We need this one to build block per level.
         * We cut bord on 16 horizontally, 8 vertically.
         * Our goal is make the same map on different screens.
         * That's why we need this function.
         * @type {{screenStepY: number, screenStepX: number, getHorizontalSide(), getVerticalSide()}}
         */
        // Cell size comes from the screen (one screen = 16 x 8 cells), the map may be bigger.
        this.screenMainCanvas = getScreen(
            window.innerWidth - SCREEN_MARGIN * 2,
            window.innerHeight - SCREEN_MARGIN * 2,
        );
        this.inPlay = true;
        this.isFinished = false;
        this.level = level;
        this.grid = createGrid({
            blockIds: [...(level.blockIds || []), ...coverBlocks(level)],
            treeIds: level.treeIds,
            fogIds: level.fogIds,
            grassIds: level.grassIds,
            hazards: level.hazards,
            cols: level.cols,
            rows: level.rows,
            stepX: this.screenMainCanvas.screenStepX,
            stepY: this.screenMainCanvas.screenStepY,
            fromX: this.boardWidthFrom,
            fromY: this.boardHeightFrom,
        });

        // World = map + border band. Bigger than the screen for big maps: the camera follows the player.
        this.worldWidth = this.grid.width + distanceFromBorder * 2;
        this.worldHeight = this.grid.height + distanceFromBorder * 2;
        this.boardWidthTo = this.boardWidthFrom + this.grid.width;
        this.boardHeightTo = this.boardHeightFrom + this.grid.height;
        // Both canvases are screen size (the window may have changed since the last level):
        // the map is drawn on the static one from chunks (see ChunkedLayer).
        this.boardWidth = window.innerWidth;
        this.boardHeigh = window.innerHeight;
        this.static_ctx.canvas.width = this.boardWidth;
        this.static_ctx.canvas.height = this.boardHeigh;
        this.ctx.canvas.width = this.boardWidth;
        this.ctx.canvas.height = this.boardHeigh;
        this.static_canvas_board.style.transform = '';
        this.camX = 0;
        this.camY = 0;
        this.footprints.clear();
        this.theme = level.theme || 'desert';
        loadStepSounds(this.theme);     // footsteps of the mission's land: snow or earth
        this.footprints.color = {snow: '#3f5a78', jungle: '#2b3a16'}[this.theme] || '#5a2e12';
        this.bodies = [];               // dead units other enemies can find
        this.stats = {shots: 0, hits: 0, kills: 0, animals: 0, bottles: 0};
        this.elapsed = 0;               // ms of real play, pauses excluded
        this.lastFrameAt = performance.now();

        const userStartCoordinates = level.userStartIndex !== undefined
            ? this.grid.center(level.userStartIndex)
            : getUserCoordinatesFromPosition(level.userStartPosition, this.screenMainCanvas);
        this.user = getUser(userStartCoordinates.x, userStartCoordinates.y, undefined, level.userHealth);
        this.user.reloadGun();
        this.flyBullets = [];
        this.rectangles = this.grid.getBlockRects();
        this.rectanglesForActiveBoard = this.rectangles;
        this.treeRects = this.grid.getTreeRects();     // block walking, not sight (drawn on the map)
        this.grassRects = this.grid.getGrassRects();   // block nothing (drawn on the map)
        this.fogRects = this.grid.getFogRects();   // block sight, not walking (drawn over the units)
        this.hazards = this.grid.getHazards();         // [{rect, type}]: deadly ground (drawn on the map)
        this.deathCause = null;                        // {type, text} when a hazard killed the player
        this.sinkings = [];                            // units swallowed by a hazard: {x, y, type, at} ripples
        this.blockHits = new Map();     // wall cell index -> damage taken
        // Footprints stay forever. The player's are painted on the map;
        // enemy ones go to their own layer, shown only where the player has a clear line of sight.
        this.enemyPrints = this.createChunkedLayer();
        this.footprints.onPrint = (print, unit) => {
            const color = this.footprints.color;
            const bounds = around(print.x, print.y, 30);
            if (unit === this.user) {
                this.mapLayer.addDecal(bounds, ctx => drawPrint(ctx, print, color));
                playStepSound(unit.x, unit.y, 0.25);   // the player hears own steps, 4 times quieter
            } else {
                this.enemyPrints.addDecal(bounds, ctx => drawPrint(ctx, print, color));
                // an enemy soldier's steps: the same sound, heard only within ENEMY_STEP_HEAR_DISTANCE
                if (!unit.isAnimal && !unit.isCritter) playStepSound(unit.x, unit.y, 0.25, ENEMY_STEP_HEAR_DISTANCE);
            }
        };

        this.bottles = createBottles(level, this.grid);
        // Mission exit: reach this door (open once all gangsters are down) to go to the next level.
        this.exitDoor = level.isMission && level.exitIndex >= 0
            ? {...this.grid.center(level.exitIndex), width: this.grid.stepX, height: this.grid.stepY}
            : null;
        this.teleport = null;           // {at, x, y} while the player is teleporting out
        this.lastTargetDeath = null;    // {x, y} where the last gangster fell: the exit door rises there
        // Mystery gifts in blue zones: health, grenades, a mine or a lightning curse.
        this.gifts = level.isRange ? [] : createGifts(this.grid, this.grid.cellOf(this.user.x, this.user.y),
            [level.exitIndex, ...(level.healthIds || []), ...(level.damageIds || [])]);
        this.damageBoostUntil = 0;      // in play time (this.elapsed)
        this.carriedHealthBottles = level.isRange ? 0 : 1;  // health bottles in the bag (HUD): every level starts with one
        // Mission: only the start guns, more are taken from killed gangsters. Classic: every gun.
        this.ownedWeapons = new Set(level.isMission ? level.startGuns : WEAPONS.map(weapon => weapon.type));
        this.droppedGuns = [];
        this.gunPickup = null;
        this.isHealing = false;
        this.explosions = [];
        this.lightnings = [];           // strikes of the cursed mystery gift
        this.damageNumbers.reset();
        this.pickupEffects = [];        // items flying into the player as he takes them
        this.pendingStrikes = [];       // second lightning strikes still to come: {at (play time), damage}
        this.notice = null;             // short HUD message {id, text}, e.g. after a lightning strike
        this.hitMarks = [];             // directions the player was hit from: {angle, at}
        this.soundWaves = [];
        // Explosives: level may set its own supply.
        this.grenadeCount = level.startGrenades ?? START_GRENADES;
        this.mineCount = level.startMines ?? START_MINES;
        this.shockGrenadeCount = level.startShockGrenades ?? START_SHOCK_GRENADES;
        this.shockMineCount = level.startShockMines ?? START_SHOCK_MINES;
        this.grenades = [];
        this.mines = [];
        this.shields = [];              // half-circle shields on the ground, see shield.js
        this.shieldCount = level.startShields ?? START_SHIELDS;
        this.arcs = [];                 // lightning arcs of shock grenades / mines
        this.shockBursts = [];          // electric explosions, see createShockBlast()
        // Raccoons, wolves and rats: more of them on harder levels.
        this.critters.reset(level.isMission ? level.levelIndex : 1);
        // Shooting range: a row of targets per enemy kind, no animals walking around.
        this.range = level.isRange ? {
            passive: true,          // targets stand still and do not shoot
            god: true,              // the player takes no damage
            infiniteAmmo: true,     // magazine, grenades and mines never run out
            autoRespawn: true,      // a killed target comes back on its spot
            respawns: [],           // {spot, at}
            records: [],            // one per kill, newest first
        } : null;
        if (this.range) {
            this.critters.maxCount = 0;
            this.critters.list = [];
        }
        this.enemies = level.isMission || level.isRange
            ? createMissionEnemies(level.enemies)
            : this.screenMainCanvas.getEnemies(level.enemies);
        // everyone dressed for the mission's land (parkas in the snow, camo in the jungle)
        this.user.skin = themedSkin(this.user.skin, this.theme);
        this.enemies.forEach(enemy => {
            if (!enemy.isAnimal) enemy.skin = themedSkin(enemy.skin, this.theme);
        });
        this.arenaSeed = level.blockIds.reduce((sum, id) => sum + id, 1);
        // Missions: now and then a big animal comes from outside, while there are fewer than at the start.
        const animalsAtStart = this.enemies.filter(enemy => enemy.isAnimal).length;
        this.animalArrivals = level.isMission && !this.range && level.animalKinds?.length ? {
            kinds: level.animalKinds,
            max: Math.max(2, animalsAtStart),
            nextAt: rand(ANIMAL_ARRIVE_TIME[0], ANIMAL_ARRIVE_TIME[1]),   // play time (this.elapsed)
        } : null;

        this.prepareStaticBoard()
        if (this.range) {
            this.respawnRangeTargets();
        }
        this.updateCamera();
        this._addListeners();

        const self = this;
        loop();

        function loop() {
            if (self.inPlay && self?.user?.isDead()) {
                self.renderFinalFrame();
                self.onUserDied();
                self.stop();
                return;
            }

            if (self.inPlay) {
                self.drawAll();
            }

            if (self.isFinished) {
                return;
            }
            self.myReqId = window.requestAnimationFrame(loop);
        }

        this.onSetIsUserDead(false)
    }

    /** A bullet hit a wall at (x, y) and takes `damage` of its health. At BLOCK_HEALTH damage the wall is gone. */
    hitBlock(x, y, radius, damage) {
        if (!this.grid || !this.blockHits) return;
        const index = this.grid.blockAt(x, y, radius);
        if (index < 0) return;
        this.damageBlock(index, damage);
    }

    /** A blast hurts every wall cell within blockRadius: full damage in the middle, half at the edge. */
    blastBlocks(x, y, blockRadius, blockDamage) {
        if (!this.grid || !blockRadius) return;
        const {stepX, stepY} = this.grid;
        const c0 = this.grid.cellOf(x - blockRadius, y - blockRadius);
        const c1 = this.grid.cellOf(x + blockRadius, y + blockRadius);
        const cols = this.grid.cols;
        for (let row = Math.floor(c0 / cols); row <= Math.floor(c1 / cols); row++) {
            for (let col = c0 % cols; col <= c1 % cols; col++) {
                const index = row * cols + col;
                if (!this.grid.isWall(index) || index < 0 || index >= cols * this.grid.rows) continue;
                const [bx, by] = this.grid.rectOf(index);
                // distance from the blast to the nearest point of the cell
                const dx = Math.max(bx - x, 0, x - (bx + stepX));
                const dy = Math.max(by - y, 0, y - (by + stepY));
                const distance = Math.hypot(dx, dy);
                if (distance > blockRadius) continue;
                this.damageBlock(index, blockDamage * (1 - 0.5 * distance / blockRadius));
            }
        }
    }

    /** A wall cell takes damage; at BLOCK_HEALTH it falls apart. */
    damageBlock(index, damage) {
        const hits = (this.blockHits.get(index) || 0) + damage;
        if (hits < BLOCK_HEALTH) {
            this.blockHits.set(index, hits);
            return;
        }
        this.blockHits.delete(index);
        this.grid.removeBlock(index);
        this.rectangles = this.grid.getBlockRects();
        this.rectanglesForActiveBoard = this.rectangles;
        // Redraw only the chunks around the fallen wall: the side face of the wall above and the shadow change too.
        const [cellX, cellY, w, h] = this.grid.rectOf(index);
        this.mapLayer.invalidate(cellX - w, cellY - h, cellX + w * 2, cellY + h * 2);
    }

    /** A big animal comes onto the map from outside now and then (missions), up to as many as at the start. */
    updateAnimalArrivals() {
        const arrivals = this.animalArrivals;
        if (!arrivals || this.elapsed < arrivals.nextAt) return;
        arrivals.nextAt = this.elapsed + rand(ANIMAL_ARRIVE_TIME[0], ANIMAL_ARRIVE_TIME[1]);
        if (this.enemies.filter(enemy => enemy.isAnimal).length >= arrivals.max) return;
        const kind = arrivals.kinds[Math.floor(Math.random() * arrivals.kinds.length)];
        const animal = createArrivingAnimal(kind);
        if (animal) this.enemies.push(animal);
    }

    /** A world-size layer cut into chunks of 1/4 of the screen (half width x half height). */
    createChunkedLayer(drawBackground = null) {
        return new ChunkedLayer({
            worldWidth: this.worldWidth,
            worldHeight: this.worldHeight,
            chunkWidth: this.boardWidth / 2,
            chunkHeight: this.boardHeigh / 2,
            drawBackground,
        });
    }

    /** The map: ground, decorations and walls, drawn chunk by chunk when the camera gets there. */
    prepareStaticBoard() {
        this.mapLayer = this.createChunkedLayer((ctx, {x, y, width, height}) => {
            // Walls of this chunk and a cell around it: their shadows and side faces reach in.
            const margin = Math.max(this.grid.stepX, this.grid.stepY) * 1.5;
            const near = rects => rects.filter(([bx, by, bw, bh]) =>
                bx + bw > x - margin && bx < x + width + margin && by + bh > y - margin && by < y + height + margin);
            drawArena(ctx, {
                hazards: this.hazards.filter(({rect}) => near([rect]).length),
                trees: near(this.treeRects),
                grass: near(this.grassRects),
                width: this.worldWidth,
                height: this.worldHeight,
                border: distanceFromBorder,
                blocks: near(this.rectanglesForActiveBoard),
                seed: this.arenaSeed,
                theme: this.theme,
            });
        });
    }

    /** Something stays on the map for good (body, scorch mark). bounds: {x0, y0, x1, y1} it covers. */
    addMapDecal(bounds, draw) {
        this.mapLayer.addDecal(bounds, draw);
    }

    /**
     * Keep the player in the middle of the screen, without showing past the map edges.
     * The static layer (world size) moves with CSS, the live layer draws with an offset.
     */
    updateCamera() {
        const zoom = this.zoom;
        this.viewWidth = this.boardWidth / zoom;     // world size seen on the screen
        this.viewHeight = this.boardHeigh / zoom;
        // Follow the player inside the map; a map smaller than the view stays centered.
        const follow = (center, view, world) => view >= world
            ? (world - view) / 2
            : Math.max(0, Math.min(world - view, center - view / 2));
        // Whole screen pixels, so the static and live layers never drift apart.
        // explosion shake: a small random offset that fades out
        let shakeX = 0, shakeY = 0;
        const now = performance.now();
        if (this.shake && now < this.shake.until) {
            const left = 1 - (now - this.shake.startedAt) / (this.shake.until - this.shake.startedAt);
            shakeX = (Math.random() * 2 - 1) * this.shake.strength * left;
            shakeY = (Math.random() * 2 - 1) * this.shake.strength * left;
        }
        this.camX = Math.round((follow(this.user.x, this.viewWidth, this.worldWidth) + shakeX) * zoom) / zoom;
        this.camY = Math.round((follow(this.user.y, this.viewHeight, this.worldHeight) + shakeY) * zoom) / zoom;
        const shiftX = -this.camX * zoom, shiftY = -this.camY * zoom;
        this.mapLayer.drawView(this.static_ctx, this.camX, this.camY, zoom, this.viewWidth, this.viewHeight);
        this.ctx.setTransform(zoom, 0, 0, zoom, shiftX, shiftY);
        // The mouse stays on the screen while the world moves under it.
        this.mousePositionX = this.toWorldX(this.screenMouseX);
        this.mousePositionY = this.toWorldY(this.screenMouseY);
    }

    /**
     * The window changed size: both canvases take the new size, the camera shows more or less of the world.
     * The map keeps its cell size until the next level. While paused (no frames drawn) the old picture is kept.
     */
    resizeBoard() {
        const width = window.innerWidth, height = window.innerHeight;
        if (width === this.boardWidth && height === this.boardHeigh) return;
        this.boardWidth = width;
        this.boardHeigh = height;
        [this.static_ctx, this.ctx].forEach(ctx => {
            const canvas = ctx.canvas;
            const copy = document.createElement('canvas');
            copy.width = canvas.width;
            copy.height = canvas.height;
            if (copy.width && copy.height) copy.getContext('2d').drawImage(canvas, 0, 0);
            const transform = ctx.getTransform();
            canvas.width = width;    // clears the canvas and resets its state
            canvas.height = height;
            if (copy.width && copy.height) ctx.drawImage(copy, 0, 0);
            ctx.setTransform(transform);
        });
        if (this.user && this.mapLayer) this.updateCamera();
    }

    toWorldX(screenX) {
        return screenX / this.zoom + this.camX;
    }

    toWorldY(screenY) {
        return screenY / this.zoom + this.camY;
    }

    /** Change the camera zoom by `steps` (+ closer, - farther). */
    changeZoom(steps) {
        const zoom = Math.round((this.zoom + steps * ZOOM.step) * 100) / 100;
        this.zoom = Math.max(ZOOM.min, Math.min(ZOOM.max, zoom));
        window.localStorage?.setItem(ZOOM_STORAGE_KEY, String(this.zoom));
        if (this.user) {
            this.updateCamera();
        }
        return this.zoom;
    }

    /** Is a world point on the screen (with a margin)? */
    /**
     * The player sees an enemy inside the view cone, or hears its steps close behind the back.
     * Never through walls.
     */
    isInUserView(enemy, now) {
        const user = this.user;
        const dx = enemy.x - user.x;
        const dy = enemy.y - user.y;
        let diff = Math.atan2(dy, dx) - user.angle;
        diff = Math.atan2(Math.sin(diff), Math.cos(diff));
        const inCone = Math.abs(diff) <= VIEW_ANGLE / 2;
        const hearsSteps = Math.hypot(dx, dy) <= HEAR_STEPS_DISTANCE && isStepping(enemy, now);
        if (!inCone && !hearsSteps) return false;
        return isUnutVisiable(enemy, this);
    }

    /**
     * What blocks the player's sight on the screen or close to it: walls and fog (trees do not).
     * The fog patch the player stands in does not: from inside he sees out.
     */
    blocksNearScreen(margin = 120) {
        const ownFog = this.grid.fogPatchAt(this.user.x, this.user.y);
        const fog = ownFog
            ? this.fogRects.filter(([x, y, w, h]) => !ownFog.has(this.grid.cellOf(x + w / 2, y + h / 2)))
            : this.fogRects;
        return [...this.rectanglesForActiveBoard, ...fog].filter(([x, y, w, h]) =>
            x + w > this.camX - margin && x < this.camX + this.viewWidth + margin
            && y + h > this.camY - margin && y < this.camY + this.viewHeight + margin);
    }

    /**
     * Shade all the player can not see with one color: outside the view cone and behind walls and fog.
     * A wall seen even in part is shown whole.
     */
    renderHiddenArea(visibleEnemies) {
        const user = this.user;
        const far = Math.hypot(this.worldWidth || this.boardWidth, this.worldHeight || this.boardHeigh);
        // walls (and fog) always hide what is behind them
        const shadowBlocks = this.blocksNearScreen();
        const isPointInView = (px, py) => {
            let diff = Math.atan2(py - user.y, px - user.x) - user.angle;
            diff = Math.atan2(Math.sin(diff), Math.cos(diff));
            return Math.abs(diff) <= VIEW_ANGLE / 2;
        };
        const seenBlocks = shadowBlocks.filter(block => isBlockSeen(user.x, user.y, block, shadowBlocks, isPointInView));
        drawHiddenArea(this.ctx, {
            x: user.x,
            y: user.y,
            angle: user.angle,
            fov: VIEW_ANGLE,
            far,
            shadowBlocks,
            seenBlocks,
            holes: [
                {x: user.x, y: user.y, radius: 34},
                ...visibleEnemies.map(unit => ({
                    x: unit.x,
                    y: unit.y,
                    radius: unit.isCritter ? unit.radius + 12 : (unit.config?.hitRadius || 20) + 14,
                })),
            ],
        });
    }

    /** Remember when a unit last moved: walking units make step sounds. */
    trackSteps(unit, now) {
        if (unit.stepX !== undefined && (unit.x !== unit.stepX || unit.y !== unit.stepY)) {
            unit.lastStepAt = now;
        }
        unit.stepX = unit.x;
        unit.stepY = unit.y;
    }

    /**
     * Is the map cell under (x, y) fully on the screen? The screen is cut into the map's grid cells:
     * only a cell the player sees whole counts (the strip under the top HUD does not).
     * The screen is wider than tall, so this keeps enemies above and below the screen from seeing the player.
     */
    isCellOnScreen(x, y) {
        if (!this.grid || !this.isOnMap(x, y)) return this.isOnScreen(x, y, 0);   // on the border land: no cells
        const [cellX, cellY, w, h] = this.grid.rectOf(this.grid.cellOf(x, y));
        const top = this.camY + HUD_TOP / this.zoom;
        return cellX >= this.camX && cellX + w <= this.camX + this.viewWidth
            && cellY >= top && cellY + h <= this.camY + this.viewHeight;
    }

    /** Is (x, y) on the map (not on the empty land around it)? */
    isOnMap(x, y) {
        return x >= this.boardWidthFrom && x < this.boardWidthTo && y >= this.boardHeightFrom && y < this.boardHeightTo;
    }

    /** Is a body of radius r at (x, y) inside the world (map + the land around it)? Animals walk there. */
    isInWorld(x, y, r = 0) {
        return x > r && x < this.worldWidth - r && y > r && y < this.worldHeight - r;
    }

    isOnScreen(x, y, margin = 120) {
        return x > this.camX - margin && x < this.camX + this.viewWidth + margin
            && y > this.camY - margin && y < this.camY + this.viewHeight + margin;
    }

    /**
     * Give the player another gun (header slots or keys 1-3).
     */
    setUserWeapon(weapon) {
        if (!this.user || this.user.isDead() || !this.ownedWeapons.has(weapon.type)) {
            return;
        }
        this.user.setWeapon(weapon);
    }

    /**
     * Last frame after the player died: show the player's body among the enemies.
     */
    renderFinalFrame() {
        this.clearCanvas(this.ctx);
        const visibleEnemies = this.enemies.filter(enemy => isUnutVisiable(enemy, this) || this.isVisibleAllEnemy);
        visibleEnemies.forEach(enemy => enemy.render(this.user.x, this.user.y, this.ctx));
        if (this.deathCause) {
            // swallowed by the ground: the player sinks, falls or goes under the ice
            drawHazardDeath(this.ctx, this.user, this.deathCause.type,
                () => this.user.render(this.mousePositionX, this.mousePositionY, this.ctx));
        } else {
            this.user.render(this.mousePositionX, this.mousePositionY, this.ctx);
        }
        visibleEnemies.forEach(enemy => enemy.renderBars(this.ctx));
    }

    stop() {
        this.halt();
        this.onSetIsUserDead(true)
    }

    /** Gun chosen: the level runs. */
    go() {
        this.waiting = false;
        this.lastFrameAt = performance.now();
    }

    /** Stop the loop and input without reporting anything. */
    halt() {
        this.inPlay = false;
        this.isFinished = true;
        this.enemies = [];
        this.rectangles = [];
        this.stopAnimation();
        this.removeListeners?.();
    }

    /** All gangsters are down: report the result of the level. */
    completeLevel() {
        const result = {
            time: Math.round(this.elapsed / 100) / 10,
            kills: this.stats.kills,
            animals: this.stats.animals,
            shots: this.stats.shots,
            hits: this.stats.hits,
            accuracy: this.stats.shots ? this.stats.hits / this.stats.shots : 0,
            healthLeft: Math.max(0, this.user.health) / this.user.maxHealth,
        };
        this.halt();
        this.onLevelComplete(result);
    }

    /**
     * Drink a bottle under the mouse if the player stands close to it.
     * Returns true when a bottle was taken (then the click does not shoot).
     */
    tryTakeBottle(x, y) {
        const bottle = getBottleAt(this.bottles, x, y);
        if (!bottle || !isInReach(bottle, this.user) || this.user.isDead()) {
            return false;
        }
        this.takeBottle(bottle);
        return true;
    }

    /** Health bottles, grenades, mines and dropped guns are taken just by walking up to them. */
    autoTakeBottles() {
        if (!this.user || this.user.isDead() || this.teleport) return;
        getBottlesToAutoTake(this.bottles, this.user).forEach(bottle => this.takeBottle(bottle));
        // a dropped gun by a body too
        this.droppedGuns
            .filter(gun => Math.hypot(gun.x - this.user.x, gun.y - this.user.y) <= AUTO_PICKUP_REACH)
            .forEach(gun => this.takeGun(gun));
    }

    takeBottle(bottle) {
        this.pickupEffects.push(createPickupEffect(bottle, performance.now()));
        bottle.taken = true;
        bottle.takenAt = performance.now();
        if (bottle.type === BOTTLE.DAMAGE) {
            this.damageBoostUntil = this.elapsed + DAMAGE_BOOST_TIME;
        } else if (bottle.type === BOTTLE.GRENADE) {
            this.grenadeCount += bottle.count;
        } else if (bottle.type === BOTTLE.MINE) {
            this.mineCount += bottle.count;
        } else if (bottle.type === BOTTLE.SHIELD) {
            this.shieldCount += bottle.count;
        } else {
            this.carriedHealthBottles += bottle.count || 1;
        }
        if (bottle.type === BOTTLE.HEALTH || bottle.type === BOTTLE.DAMAGE) this.stats.bottles += 1;
    }

    /**
     * A killed gangster drops his gun if the player does not have that gun yet.
     */
    dropGun(enemy) {
        const type = enemy.weapon?.type;
        if (enemy.isAnimal || !type || this.ownedWeapons.has(type)
            || this.droppedGuns.some(gun => gun.weapon.type === type)) {
            return;
        }
        this.droppedGuns.push({
            weapon: getWeaponByType(type),
            x: enemy.x + 18,
            y: enemy.y + 10,
            angle: enemy.angle + 0.6,
        });
    }

    getDroppedGunAt(x, y) {
        return this.droppedGuns.find(gun => Math.hypot(gun.x - x, gun.y - y) <= 34);
    }

    /** Take a dropped gun under the mouse if the player stands close to it. */
    tryTakeGun(x, y) {
        const gun = this.getDroppedGunAt(x, y);
        if (!gun || !isInReach(gun, this.user) || this.user.isDead()) {
            return false;
        }
        this.takeGun(gun);
        return true;
    }

    /** Take a dropped gun: it is yours and in your hands, with the fly-in animation and sound. */
    takeGun(gun) {
        this.droppedGuns = this.droppedGuns.filter(item => item !== gun);
        this.ownedWeapons.add(gun.weapon.type);
        this.user.setWeapon(gun.weapon);
        this.gunPickup = {name: gun.weapon.name, at: performance.now()};
        this.pickupEffects.push(createPickupEffect(gun, performance.now()));
    }

    /**
     * Drink a carried health bottle (HUD button): health refills over time.
     */
    drinkHealthBottle() {
        const user = this.user;
        if (!this.inPlay || !user || user.isDead() || this.isHealing
            || this.carriedHealthBottles <= 0 || user.health >= user.maxHealth) {
            return;
        }
        this.carriedHealthBottles -= 1;
        this.isHealing = true;
    }

    /** Throw a grenade to the mouse (key E). */
    throwGrenade() {
        const user = this.user;
        if (!this.inPlay || !user || user.isDead() || (this.grenadeCount <= 0 && !this.range)) {
            return;
        }
        if (!this.range) this.grenadeCount -= 1;   // endless on the shooting range
        this.grenades.push(createGrenade(user.x, user.y, this.mousePositionX, this.mousePositionY, performance.now(), UNIT_TYPE.USER));
    }

    /** Set a shield in front of the player, facing the mouse (key F). */
    placeShield() {
        const user = this.user;
        if (!this.inPlay || !user || user.isDead() || this.shieldCount <= 0) return;
        this.shieldCount -= 1;
        const angle = Math.atan2(this.mousePositionY - user.y, this.mousePositionX - user.x);
        this.shields.push(createShield(user.x, user.y, angle, UNIT_TYPE.USER, performance.now()));
    }

    /** A gangster sets his shield facing the player. */
    placeEnemyShield(enemy) {
        if (!this.inPlay) return;
        const angle = Math.atan2(this.user.y - enemy.y, this.user.x - enemy.x);
        this.shields.push(createShield(enemy.x, enemy.y, angle, UNIT_TYPE.UNIT, performance.now()));
    }

    /** A hit on a shield: it loses that much health. */
    hitShield(shield, damage, now = performance.now()) {
        shield.health -= damage;
        shield.hitAt = now;
    }

    /**
     * The shield a shot at (x, y) runs into, if any. A shot fired from inside a shield's circle passes it:
     * the one hiding behind it can shoot out.
     */
    shieldAt(x, y, fromX, fromY) {
        return this.shields.find(shield => shield.health > 0
            && !isInsideShield(shield, fromX, fromY) && isOnShield(shield, x, y)) || null;
    }

    /** The shield between a blast at (x, y) and a unit at (tx, ty), if any: it takes the blast for the unit. */
    shieldBetween(x, y, tx, ty) {
        return this.shields.find(shield => shield.health > 0 && !isInsideShield(shield, x, y)
            && doesLineCrossShield(shield, x, y, tx, ty)) || null;
    }

    /** Shields drain, break, and keep animals out. */
    updateShields(dt) {
        this.shields.forEach(shield => drainShield(shield, dt));
        this.shields = this.shields.filter(shield => shield.health > 0);
        if (!this.shields.length) return;
        this.enemies.forEach(enemy => {
            if (!enemy.isAnimal || enemy.isDead()) return;
            this.shields.forEach(shield => pushOutOfShield(shield, enemy, enemyBody(enemy)));
        });
    }

    /** Put a mine under the player (key X). */
    placeMine() {
        const user = this.user;
        if (!this.inPlay || !user || user.isDead() || this.mineCount <= 0) {
            return;
        }
        this.mineCount -= 1;
        this.mines.push(createMine(user.x, user.y, performance.now(), UNIT_TYPE.USER));
    }

    /** Right mouse button: a simple grenade while there are any, then electric ones. */
    throwAnyGrenade() {
        if (this.grenadeCount > 0 || this.range) this.throwGrenade();
        else this.throwShockGrenade();
    }

    /** Throw a shock grenade to the mouse (key R). */
    throwShockGrenade() {
        const user = this.user;
        if (!this.inPlay || !user || user.isDead() || (this.shockGrenadeCount <= 0 && !this.range)) return;
        if (!this.range) this.shockGrenadeCount -= 1;   // endless on the shooting range
        this.grenades.push(createGrenade(user.x, user.y, this.mousePositionX, this.mousePositionY, performance.now(),
            UNIT_TYPE.USER, true));
    }

    /** Put a shock mine under the player (key C). */
    placeShockMine() {
        const user = this.user;
        if (!this.inPlay || !user || user.isDead() || this.shockMineCount <= 0) return;
        this.shockMineCount -= 1;
        this.mines.push(createMine(user.x, user.y, performance.now(), UNIT_TYPE.USER, true));
    }

    /** Can an enemy put a mine at (x, y)? Not on top of another mine, not right in front of the player. */
    canPlaceEnemyMine(x, y) {
        return this.inPlay && !this.mines.some(mine => Math.hypot(mine.x - x, mine.y - y) < 90)
            && Math.hypot(this.user.x - x, this.user.y - y) > 140;
    }

    /** An enemy puts a mine at its feet: the player or an animal sets it off. */
    placeEnemyMine(enemy, shock = false) {
        this.mines.push(createMine(enemy.x, enemy.y, performance.now(), UNIT_TYPE.UNIT, shock));
    }

    /** Grenades fly and blow up, mines wait for an enemy. */
    /** An enemy throws a grenade at (toX, toY): it hurts everyone near the blast, the thrower too. */
    throwEnemyGrenade(enemy, toX, toY) {
        if (!this.inPlay) return;
        this.grenades.push(createGrenade(enemy.x, enemy.y, toX, toY, performance.now(), UNIT_TYPE.UNIT));
    }

    updateExplosives(now) {
        this.grenades = this.grenades.filter(grenade => {
            if (!updateGrenade(grenade, now)) return true;
            // a powerful one (5%) has wider rings and a louder bang; 5% sound annoying
            const config = grenadeConfig(grenade);
            if (grenade.shock) {
                this.shock(grenade.x, grenade.y, config, grenade.owner, now);
            } else {
                this.explode(grenade.x, grenade.y, config, 1, grenade.owner, {hurtsAll: true});
            }
            return false;
        });
        this.mines = this.mines.filter(mine => {
            // the player's mines wait for enemies and animals; an enemy's for the player and animals.
            // Raccoons, wolves and rats set off any mine. A blast close by sets off any mine too (setOffMinesNear).
            const walkers = mine.owner === UNIT_TYPE.UNIT || mine.demo
                ? [this.user, ...this.enemies.filter(enemy => enemy.isAnimal || mine.demo), ...this.critters.list]
                : [...this.enemies, ...this.critters.list];
            const isBlown = mine.blowAt !== undefined && now >= mine.blowAt;
            if (!isBlown && !isMineTriggered(mine, walkers, now)) return true;
            this.detonateMine(mine, now);
            return false;
        });
    }

    /** A mine goes off: its blast (or lightning), as its owner's - an enemy's mine hurts everyone. */
    detonateMine(mine, now) {
        // range: a demo mine comes back on its spot
        if (mine.demo) this.range?.mineRespawns.push({spot: mine.demo, at: now + RANGE_MINE_RESPAWN_TIME});
        if (mine.shock) {
            this.shock(mine.x, mine.y, SHOCK_MINE, mine.owner, now);
        } else if (mine.owner === UNIT_TYPE.UNIT) {
            this.explode(mine.x, mine.y, MINE, 1, UNIT_TYPE.UNIT, {hurtsAll: true});
        } else {
            this.explode(mine.x, mine.y, MINE, 1, UNIT_TYPE.USER);
        }
    }

    /**
     * A blast at (x, y) sets off every mine in its radius - anybody's, armed or not - MINE_CHAIN_DELAY ms later,
     * so mines next to each other go off one after another, each with its own damage.
     */
    setOffMinesNear(x, y, radius, now = performance.now()) {
        this.mines.forEach(mine => {
            if (mine.blowAt !== undefined || Math.hypot(mine.x - x, mine.y - y) > radius) return;
            mine.blowAt = now + MINE_CHAIN_DELAY;
        });
    }

    /** Every hit the player deals to an enemy (bullet or blast). The shooting range counts it. */
    onEnemyDamaged(enemy, damage, source) {
        const stats = enemy.rangeStats;
        if (!this.range || !stats) return;
        const now = performance.now();
        stats.firstHitAt ??= now;
        stats.hits += 1;
        stats.damage += damage;
        stats.sources.add(source);
    }

    /** Shooting range: a target of the spot's kind on its cell, facing the player's lane. */
    spawnRangeTarget(spot) {
        const {x, y} = this.grid.center(spot.index);
        const stats = {spot, firstHitAt: null, hits: 0, damage: 0, sources: new Set()};
        if (spot.isCritter) {
            // a group of its own, so wolves of a row do not join each other's fights
            const {colors} = CRITTER_KINDS[spot.kind];
            const critter = new Critter(spot.kind, x, y, {group: `range_${spot.index}`, brave: true, sleeping: false,
                color: colors[Math.floor(Math.random() * colors.length)]});
            critter.angle = Math.PI;   // facing the player's lane
            critter.heading = Math.PI;
            critter.rangeStats = stats;
            this.critters.list.push(critter);
            return;
        }
        const enemy = new Enemy(x, y, {
            kind: spot.kind,
            facing: Math.PI,
            label: spot.label,
            ...(spot.skin && {skin: spot.skin}),
            ...(spot.unarmed && {unarmed: true}),
        });
        enemy.rangeStats = stats;
        this.enemies.push(enemy);
    }

    /** Shooting range: every spot gets a fresh target (wounded ones are healed). */
    respawnRangeTargets() {
        if (!this.range) return;
        this.range.respawns = [];
        this.enemies = [];
        this.critters.list = [];
        getRangeTargetSpots().forEach(spot => this.spawnRangeTarget(spot));
        this.range.mineRespawns = [];
        this.mines = this.mines.filter(mine => !mine.demo);
        getRangeMineSpots().forEach(spot => this.spawnRangeMine(spot));
    }

    /** Shooting range: a demo mine, armed at once. Anybody sets it off, the player too. */
    spawnRangeMine(spot) {
        const {x, y} = this.grid.center(spot.index);
        const config = spot.shock ? SHOCK_MINE : MINE;
        const mine = createMine(x, y, performance.now() - config.armTime, spot.enemy ? UNIT_TYPE.UNIT : UNIT_TYPE.USER,
            spot.shock);
        mine.demo = spot;
        this.mines.push(mine);
    }

    /** Shooting range: put the player in the lane in front of a row (index in RANGE_TARGETS). */
    moveUserToRangeRow(targetIndex) {
        if (!this.range || !this.user || this.user.isDead()) return;
        const {x, y} = this.grid.center(rangeUserCell(rangeRowOf(targetIndex)));
        this.user.x = x;
        this.user.y = y;
        this.user.angle = 0;   // facing the row
    }

    /** Shooting range: the row names, right before the first target of each row. Drawn every frame, on top. */
    drawRangeLabels(ctx) {
        if (!this.range.labels) {
            const seen = new Set();
            this.range.labels = getRangeTargetSpots()
                .filter(({row}) => !seen.has(row) && seen.add(row))   // the first spot of a row is its first target
                .map(spot => {
                    const {x, y} = this.grid.center(spot.index);
                    return {
                        x: x - 70,   // clear of the biggest animal
                        y,
                        text: `${spot.label.toUpperCase()} · ${spot.health} HP`,
                        bite: getBiteText(spot),   // animals: how hard and how often they bite
                        behavior: spot.behavior,   // and when they fight
                        footprint: spot.footprint,
                    };
                });
        }
        ctx.save();
        ctx.font = "bold 18px 'Bebas Neue', 'Oswald', Impact, sans-serif";
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.lineJoin = 'round';
        ctx.lineWidth = 4;
        this.range.labels
            .filter(({x, y}) => this.isOnScreen(x, y, 300))
            .forEach(({x, y, text, bite, behavior, footprint}) => {
                const textY = bite ? y - 14 : y;
                ctx.font = "bold 18px 'Bebas Neue', 'Oswald', Impact, sans-serif";
                ctx.strokeStyle = 'rgba(246, 233, 207, 0.9)';
                ctx.strokeText(text, x, textY);
                ctx.fillStyle = '#5a2e12';
                ctx.fillText(text, x, textY);
                if (bite) {
                    ctx.font = "bold 13px 'Bebas Neue', 'Oswald', Impact, sans-serif";
                    ctx.strokeText(bite.toUpperCase(), x, y + 3);
                    ctx.fillStyle = '#b3261e';
                    ctx.fillText(bite.toUpperCase(), x, y + 3);
                }
                if (behavior) {
                    ctx.font = "bold 13px 'Bebas Neue', 'Oswald', Impact, sans-serif";
                    ctx.strokeText(behavior.toUpperCase(), x, y + 17);
                    ctx.fillStyle = '#3d5a2a';
                    ctx.fillText(behavior.toUpperCase(), x, y + 17);
                }
                this.drawSampleTrail(ctx, footprint, x, y + (bite ? 40 : 26));
            });
        this.drawRangeMineLabels(ctx);
        ctx.restore();
    }

    /** Shooting range: the mine row's title, and each demo mine's name above it. */
    drawRangeMineLabels(ctx) {
        const spots = getRangeMineSpots();
        const first = this.grid.center(spots[0].index);
        if (!this.isOnScreen(first.x, first.y, 600)) return;
        ctx.textAlign = 'right';
        ctx.font = "bold 18px 'Bebas Neue', 'Oswald', Impact, sans-serif";
        ctx.strokeStyle = 'rgba(246, 233, 207, 0.9)';
        ctx.strokeText('MINES', first.x - 50, first.y - 8);
        ctx.fillStyle = '#5a2e12';
        ctx.fillText('MINES', first.x - 50, first.y - 8);
        ctx.font = "bold 13px 'Bebas Neue', 'Oswald', Impact, sans-serif";
        ctx.strokeText('STEP ON ONE', first.x - 50, first.y + 9);
        ctx.fillStyle = '#3d5a2a';
        ctx.fillText('STEP ON ONE', first.x - 50, first.y + 9);
        ctx.textAlign = 'center';
        spots.forEach(spot => {
            const {x, y} = this.grid.center(spot.index);
            const text = spot.label.toUpperCase();
            ctx.font = "bold 15px 'Bebas Neue', 'Oswald', Impact, sans-serif";
            ctx.strokeText(text, x, y - 30);
            ctx.fillStyle = spot.enemy ? '#b3261e' : spot.shock ? '#2f5fae' : '#5a2e12';
            ctx.fillText(text, x, y - 30);
        });
    }

    /** Shooting range: a short trail of the row's footprints under its label, walking right. */
    drawSampleTrail(ctx, type = FOOTPRINT.BOOT, right, y) {
        const stride = STRIDE[type] || STRIDE[FOOTPRINT.BOOT];
        const step = Math.max(stride.length, 16);
        const count = Math.max(3, Math.min(6, Math.floor(150 / step)));
        for (let i = 0; i < count; i++) {
            const side = i % 2 ? 1 : -1;
            drawPrint(ctx, {
                x: right - (count - 1 - i) * step - 8,
                y: y + side * stride.side * 0.7,
                angle: 0,
                type,
                side,
            }, this.footprints.color, 1.8);
        }
    }

    recordRangeKill(enemy, now) {
        const stats = enemy.rangeStats;
        if (!stats) return;
        const config = enemy.config;
        this.range.records.unshift({
            id: `${now}_${this.range.records.length}`,
            target: config.label,
            health: config.health,
            weapon: [...stats.sources].join(' + ') || '—',
            hits: stats.hits,
            damage: Math.round(stats.damage * 10) / 10,
            // from the first hit to death; one-hit kills take 0 s
            time: stats.firstHitAt === null ? 0 : Math.round((now - stats.firstHitAt) / 100) / 10,
        });
        this.range.records.length = Math.min(this.range.records.length, 50);
        this.range.respawns.push({spot: stats.spot, at: now + 1500});   // back on its spot after a moment
    }

    /** Shooting range, every frame: endless ammo and killed targets coming back. */
    updateRange(now) {
        const range = this.range;
        if (range.infiniteAmmo && !this.user.isDead()) {
            if (this.user.bulletAmount <= 0) this.user.bulletAmount = this.user.weapon.reloadBulletAmount;
            this.mineCount = Math.max(this.mineCount, 99);
            this.shockMineCount = Math.max(this.shockMineCount, 99);
        }
        range.mineRespawns = range.mineRespawns.filter(({spot, at}) => {
            if (now < at) return true;
            this.spawnRangeMine(spot);
            return false;
        });
        if (!range.autoRespawn) return;
        range.respawns = range.respawns.filter(({spot, at}) => {
            if (now < at) return true;
            this.spawnRangeTarget(spot);
            return false;
        });
    }

    /** A blast close to the player shakes the screen a little (stronger closer). */
    shakeCamera(x, y) {
        const strength = 9 * Math.max(0, 1 - Math.hypot(x - this.user.x, y - this.user.y) / 700);
        if (strength < 1) return;
        const now = performance.now();
        if (this.shake && now < this.shake.until && this.shake.strength > strength) return;
        this.shake = {strength, startedAt: now, until: now + 350};
    }

    /**
     * Lightning on the player: takes half of the current health in two strikes,
     * the first now and the second LIGHTNING_SECOND_DELAY ms later.
     */
    strikeLightning() {
        const user = this.user;
        if (!user || user.isDead()) return;
        const half = Math.max(1, user.health * LIGHTNING_DAMAGE_SHARE / 2);
        this.lightningHit(half, 'CURSED GIFT · 1/2');
        this.pendingStrikes.push({at: this.elapsed + LIGHTNING_SECOND_DELAY, damage: half});
    }

    /** One lightning strike on the player: damage, bolt, scorch, shake and thunder. */
    lightningHit(damage, label) {
        const user = this.user;
        if (!user || user.isDead()) return;
        this.hurtUser(damage);
        const strike = createLightning(user.x, user.y, damage);
        strike.label = label;
        this.lightnings.push(strike);
        this.addMapDecal(around(user.x, user.y, 50), ctx => drawLightningScorch(ctx, user.x, user.y));
        this.shake = {strength: 12, startedAt: performance.now(), until: performance.now() + 450};
        playThunderSound();
    }

    /** Pop a damage number over everyone who lost health since the last look. */
    scanDamage(now) {
        this.damageNumbers.scan([this.user, ...this.enemies, ...this.critters.list], now);
    }

    /** The player stepped into a blue zone: open the mystery gift. */
    updateGifts(now) {
        const user = this.user;
        if (!user || user.isDead() || this.teleport) return;
        this.gifts.forEach(gift => {
            if (isInGiftZone(gift, user.x, user.y)) this.openGift(gift, now);
        });
    }

    openGift(gift, now) {
        const user = this.user;
        gift.takenAt = now;
        gift.type = rollGift();
        if (gift.type === GIFT.HEALTH) {
            const heal = Math.min(user.maxHealth - user.health, user.maxHealth * GIFT_HEAL_SHARE);
            user.health += heal;
            gift.text = `+${Math.round(heal)} HP`;
        } else if (gift.type === GIFT.GRENADES) {
            const count = 1 + Math.floor(Math.random() * 2);
            this.grenadeCount += count;
            gift.text = `+${count} GRENADE${count > 1 ? 'S' : ''}`;
        } else if (gift.type === GIFT.MINE) {
            this.mineCount += 1;
            gift.text = '+1 MINE';
        } else {
            gift.text = '⚡ CURSED!';
            this.strikeLightning();
        }
        // what was inside flies out of the box into the player
        const item = {[GIFT.HEALTH]: {type: BOTTLE.HEALTH}, [GIFT.GRENADES]: {type: BOTTLE.GRENADE},
            [GIFT.MINE]: {type: BOTTLE.MINE}}[gift.type];
        if (item) this.pickupEffects.push(createPickupEffect({...item, count: 1, x: gift.x, y: gift.y}, now));
    }

    /** Second strikes whose time has come (play time: a pause holds them). */
    updatePendingStrikes() {
        this.pendingStrikes = this.pendingStrikes.filter(strike => {
            if (this.elapsed < strike.at) return true;
            this.lightningHit(strike.damage, 'CURSED GIFT · 2/2');
            return false;
        });
    }

    /** The player stepped into quicksand, a swamp or thin ice: death right away. */
    checkHazard() {
        if (this.teleport || this.range || this.user.isDead()) return;
        const type = this.grid.hazardAt(this.user.x, this.user.y);
        if (!type) return;
        this.deathCause = {type, text: HAZARD_DEATH_TEXT[type] || 'You died'};
        this.isHealing = false;
        this.user.health = -1;
    }

    /**
     * An enemy, animal or critter stepped into a hazard: the same as for the player - death right away.
     * They plan their way around hazards, but not while attacking the player (too aggressive to watch their step),
     * and a charge, a flight or a wander can take them in too.
     */
    checkUnitHazard(unit, now) {
        if (this.range || unit.isDead()) return;
        const type = this.grid.hazardAt(unit.x, unit.y);
        if (!type) return;
        unit.sunkIn = type;
        unit.health = -1;
        this.sinkings.push({x: unit.x, y: unit.y, type, at: now});
    }

    /** All damage to the player goes here: it also breaks a running health bottle. */
    /** The player takes damage. from: {x, y} of the attacker, to mark the direction of the hit. */
    hurtUser(amount, from = null) {
        if (this.teleport) return;   // already leaving through the exit door
        if (!this.range?.god) this.user.health -= amount;
        this.isHealing = false;
        if (!from) return;
        const dx = from.x - this.user.x;
        const dy = from.y - this.user.y;
        if (Math.hypot(dx, dy) < 5) return;   // hit right on the player: no direction
        const angle = Math.atan2(dy, dx);
        const now = performance.now();
        // a new hit from about the same direction refreshes that mark
        const same = this.hitMarks.find(mark =>
            Math.abs(Math.atan2(Math.sin(mark.angle - angle), Math.cos(mark.angle - angle))) < 0.3);
        if (same) {
            same.angle = angle;
            same.at = now;
        } else {
            this.hitMarks.push({angle, at: now});
        }
    }

    /** ms left of the damage boost (0 when off). */
    getDamageBoostLeft() {
        return Math.max(0, (this.damageBoostUntil || 0) - (this.elapsed || 0));
    }

    getDamageMultiplier() {
        return this.elapsed < this.damageBoostUntil ? DAMAGE_BOOST : 1;
    }

    /**
     * Rocket explosion: hurts every enemy in the radius (half damage at the edge),
     * leaves a scorch mark and is heard by enemies around.
     */
    explode(x, y, {radius, damage, damageSteps = null, soundDistance = 800, selfDamage = 0, label = null,
                blockRadius = 0, blockDamage = 0, loud = 1, oddSound = false, soundVariant = null}, multiplier = 1, ownerType = UNIT_TYPE.USER, {hurtsAll = false} = {}) {
        // Damage at a distance: fixed steps when given, else full in the middle and half at the edge.
        const damageAt = distance => {
            if (damageSteps) {
                const step = damageSteps.find(([stepRadius]) => distance <= stepRadius);
                return step ? step[1] : 0;
            }
            return damage * (1 - 0.5 * distance / radius);
        };
        this.explosions.push(createBlast(x, y, radius));
        // a shield between the blast and a unit takes the damage for it (the biggest blocked hit)
        const blocked = new Map();
        const shielded = (unit, damage) => {
            const shield = this.shieldBetween(x, y, unit.x, unit.y);
            if (!shield) return false;
            blocked.set(shield, Math.max(blocked.get(shield) || 0, damage));
            return true;
        };
        const hitShields = () => blocked.forEach((damage, shield) => this.hitShield(shield, damage));
        this.setOffMinesNear(x, y, radius);
        playExplosionSound(x, y, Math.max(radius, 45), {loud, oddSound, soundVariant});
        this.shakeCamera(x, y);
        this.blastBlocks(x, y, blockRadius, blockDamage);
        this.addMapDecal(around(x, y, radius * 1.5), ctx => drawScorch(ctx, x, y, radius));
        // Own grenades and mines hurt the player too (selfDamage share).
        if (ownerType === UNIT_TYPE.USER && selfDamage > 0 && !this.user.isDead()) {
            const distance = blastGap(this.user, x, y, userBody());
            if (distance <= radius && !shielded(this.user, damageAt(distance) * selfDamage)) {
                this.hurtUser(damageAt(distance) * selfDamage);
            }
        }
        this.critters.explode(x, y, radius, distance => damageAt(distance) * multiplier,
            ownerType === UNIT_TYPE.USER ? this.user : null,
            ownerType === UNIT_TYPE.USER ? (critter, hit) => this.onEnemyDamaged(critter, hit, label || 'Explosion') : null);
        // Enemy rockets hurt the player, player rockets hurt enemies; grenades (hurtsAll) hurt both.
        if (ownerType === UNIT_TYPE.UNIT) {
            this.critters.onNoise(x, y, soundDistance);
            const distance = blastGap(this.user, x, y, userBody());
            if (distance <= radius && !this.user.isDead() && !shielded(this.user, damageAt(distance))) {
                this.hurtUser(damageAt(distance), {x, y});
            }
            this.enemies.forEach(enemy => {
                const distance = blastGap(enemy, x, y, enemyBody(enemy));
                // an enemy's rocket hurts animals too; a grenade (hurtsAll) everyone
                if (enemy.isDead() || distance > radius || (!hurtsAll && !enemy.isAnimal)) return;
                if (shielded(enemy, damageAt(distance))) return;
                enemy.health -= damageAt(distance);
                // an animal wakes up (it does not blame the player); a gangster gets alert
                if (enemy.isAnimal) enemy.wakeUp?.(performance.now());
                else enemy.onHit?.();
                if (enemy.isDead()) enemy.killedByCritter = true;   // blown up by an enemy: not the player's kill
            });
            hitShields();
            this.startleAnimals(x, y, radius);
            return;
        }
        this.enemies.forEach(enemy => {
            const distance = blastGap(enemy, x, y, enemyBody(enemy));
            if (enemy.isDead() || distance > radius) return;
            const damage = damageAt(distance) * multiplier;
            if (shielded(enemy, damage)) return;
            enemy.health -= damage;
            this.onEnemyDamaged(enemy, damage, label || 'Explosion');
            enemy.onHit?.();
        });
        hitShields();
        this.startleAnimals(x, y, radius);
        this.makeNoise(x, y, soundDistance);
    }

    /**
     * A blast at (x, y): animals and critters within STARTLE_GAP px of its edge wake up and stay awake,
     * then attack or run, each by its kind (see onBlastNear). Hurt ones already fight back.
     */
    startleAnimals(x, y, radius, now = performance.now()) {
        const reach = radius + STARTLE_GAP;
        const near = unit => !unit.isDead() && Math.hypot(unit.x - x, unit.y - y) <= reach;
        this.enemies.forEach(enemy => enemy.isAnimal && near(enemy) && enemy.onBlastNear(x, y, now));
        this.critters.list.forEach(critter => near(critter) && critter.onBlastNear(x, y, now));
    }

    /**
     * A shock grenade or shock mine goes off at (x, y): lightning arcs from it into everyone in the radius -
     * the player, gangsters, animals, critters - hurting them by distance, and enemies stand stunned for a moment.
     * Walls are not damaged. The player takes `selfDamage` of it from his own shock explosives.
     */
    shock(x, y, {radius, damageSteps, stunTime, soundDistance, selfDamage = 1, label, loud = 1, oddSound = false,
              soundVariant = null}, ownerType, now) {
        const damageAt = distance => (damageSteps.find(([r]) => distance <= r) || [0, 0])[1];
        const byUser = ownerType === UNIT_TYPE.USER;
        this.shockBursts.push(createShockBlast(x, y, radius));
        this.setOffMinesNear(x, y, radius, now);
        playZapSound(x, y, {loud, oddSound, soundVariant});
        this.shakeCamera(x, y);
        this.addMapDecal(around(x, y, 50), ctx => drawLightningScorch(ctx, x, y));
        const arcTo = (tx, ty) => this.arcs.push(createArc(x, y, tx, ty));

        const user = this.user;
        if (!user.isDead()) {
            const distance = blastGap(user, x, y, userBody());
            const shield = distance <= radius && this.shieldBetween(x, y, user.x, user.y);
            if (shield) {
                this.hitShield(shield, damageAt(distance));
            } else if (distance <= radius) {
                arcTo(user.x, user.y);
                this.hurtUser(damageAt(distance) * (byUser ? selfDamage : 1), byUser ? null : {x, y});
            }
        }
        this.enemies.forEach(enemy => {
            const distance = blastGap(enemy, x, y, enemyBody(enemy));
            if (enemy.isDead() || distance > radius) return;
            const shield = this.shieldBetween(x, y, enemy.x, enemy.y);
            if (shield) {
                this.hitShield(shield, damageAt(distance));
                return;
            }
            arcTo(enemy.x, enemy.y);
            const damage = damageAt(distance) * (byUser ? this.getDamageMultiplier() : 1);
            enemy.health -= damage;
            enemy.shockedUntil = now + stunTime;
            if (byUser) {
                this.onEnemyDamaged(enemy, damage, label);
                enemy.onHit?.();
            } else if (enemy.isDead()) {
                enemy.killedByCritter = true;   // an enemy's shock: not the player's kill
            }
        });
        this.critters.list.forEach(critter => {
            if (critter.isDead() || blastGap(critter, x, y, critter.radius || 0) > radius) return;
            arcTo(critter.x, critter.y);
            critter.shockedUntil = now + stunTime;   // raccoons, wolves and rats are stunned too
        });
        this.critters.explode(x, y, radius, damageAt, byUser ? user : null,
            byUser ? (critter, hit) => this.onEnemyDamaged(critter, hit, label) : null);
        this.startleAnimals(x, y, radius, now);
        if (byUser) this.makeNoise(x, y, soundDistance);
        else this.critters.onNoise(x, y, soundDistance);
    }

    /** The player fired (or exploded something): enemies within the sound distance turn to the sound. */
    makeNoise(x, y, soundDistance, shooter = null) {
        const now = performance.now();
        this.soundWaves.push({x, y, radius: soundDistance, startedAt: now});
        this.enemies.forEach(enemy => enemy.ai && enemy.onNoise(x, y, soundDistance, now));
        this.critters.onNoise(x, y, soundDistance, shooter);
    }

    drawAll() {
        if (!this.inPlay) {
            return
        }
        this.updateCamera();
        this.clearCanvas(this.ctx);

        const now = performance.now();
        const dt = Math.min(50, now - this.lastFrameAt);   // pauses do not count
        this.lastFrameAt = now;
        // Waiting for the gun choice: the level is drawn, nothing moves, only the player turns to the mouse.
        const waiting = this.waiting;
        if (!waiting) this.elapsed += dt;

        if (!waiting) {
        if (this.isHealing) {
            const user = this.user;
            user.health = Math.min(user.maxHealth, user.health + user.maxHealth * HEAL_SPEED * dt / 1000);
            if (user.health >= user.maxHealth) {
                this.isHealing = false;
            }
        }

        this.flyBullets.forEach(bullet => bullet.move());
        this.flyBullets = this.flyBullets.filter(bullet => !bullet.isDead);
        this.updateExplosives(now);
        this.updateShields(dt);
        this.updatePendingStrikes();
        this.updateGifts(now);
        this.autoTakeBottles();

        this.enemies.forEach(enemy => {
            if (enemy.frozenUntil > now) return;   // frozen by plasma: no moving, turning or shooting
            if (enemy.shockedUntil > now) return;  // stunned by a shock grenade / mine
            if (this.range?.passive) return;        // shooting range dummies
            if (enemy.ai) {
                enemy.update(dt, now);
            } else {
                enemy.unitRandomDirection();
                enemy.move();
            }
        });
        this.enemies.forEach(enemy => this.checkUnitHazard(enemy, now));
        this.scanDamage(now);   // before the dead are taken away
        // Render dead enemies to static board
        this.enemies.forEach(enemy => {
            if (!enemy.isDead()) return;
            if (enemy.isAnimal) playAnimalSound('die', enemy.sprite, enemy.x, enemy.y);
            if (enemy.sunkIn) {
                // gone in a hazard: no body, no gun, no loot - and the exit door does not rise in there
                if (enemy.isTarget) this.lastTargetDeath = null;
            } else {
                const {x: userX, y: userY} = this.user;
                this.addMapDecal(around(enemy.x, enemy.y, 160), ctx => enemy.render(userX, userY, ctx));
                this.bodies.push({x: enemy.x, y: enemy.y});
                if (enemy.isTarget) this.lastTargetDeath = {x: enemy.x, y: enemy.y};
                if (this.level.isMission) this.dropGun(enemy);
                if (!enemy.isAnimal && !this.range) this.bottles.push(...dropLoot(enemy));   // bottle, grenades, mine
            }
            if (this.range) this.recordRangeKill(enemy, now);
            if (enemy.killedByCritter) return;   // bitten to death: not the player's kill
            this.stats.kills += 1;
            if (enemy.isAnimal) this.stats.animals += 1;
        });
        // Delete dead enemies from array
        this.enemies = this.enemies.filter(enemy => !enemy.isDead() && !enemy.hasLeft);   // dead or walked off the map

        this.updateAnimalArrivals();

        // Raccoons, wolves, rats
        this.critters.update(now);
        this.critters.list.forEach(critter => this.checkUnitHazard(critter, now));
        this.scanDamage(now);   // bites of this frame, before dead critters are taken away
        this.critters.takeDead().forEach(critter => {
            if (!critter.sunkIn) {   // gone in a hazard: no body
                this.addMapDecal(around(critter.x, critter.y, critter.radius * 3 + 20), ctx => drawDeadCritter(ctx, critter));
            }
            playAnimalSound('die', critter.kind, critter.x, critter.y);
            if (this.range) this.recordRangeKill(critter, now);
            if (critter.killer === this.user) {
                this.stats.kills += 1;
                this.stats.animals += 1;
            }
        });
        }
        this.critters.list.forEach(critter => this.trackSteps(critter, now));

        this.enemies.forEach(enemy => this.trackSteps(enemy, now));
        this.trackSteps(this.user, now);
        this.enemies.forEach(enemy => this.footprints.track(enemy, now));
        this.critters.list.forEach(critter => this.footprints.track(critter, now));
        this.footprints.track(this.user, now);
        drawLayerInSight(this.ctx, ctx => this.enemyPrints.drawTo(ctx, this.camX, this.camY,
            this.camX + this.viewWidth, this.camY + this.viewHeight), {
            x: this.user.x,
            y: this.user.y,
            far: Math.hypot(this.worldWidth, this.worldHeight),
            shadowBlocks: this.isStepsOnlyInSight && !this.user.isDead() ? this.blocksNearScreen() : null,
        });
        this.blockHits.forEach((hits, index) => {
            const rect = this.grid.rectOf(index);
            if (this.isOnScreen(rect[0] + rect[2] / 2, rect[1] + rect[3] / 2)) {
                drawBlockDamage(this.ctx, rect, Math.min(1, hits / BLOCK_HEALTH), index);
            }
        });
        if (!waiting) this.updateExitDoor(now);
        if (this.exitDoor?.appearedAt) drawExitDoor(this.ctx, this.exitDoor, now, this.getDoorAppear(now));
        drawBottles(this.ctx, this.bottles, this.user, now);
        this.gifts.forEach(gift => drawGift(this.ctx, gift, now));
        this.mines.forEach(mine => drawMine(this.ctx, mine, now));
        this.shields.forEach(shield => drawShield(this.ctx, shield, now));
        this.droppedGuns.forEach(gun =>
            drawDroppedGun(this.ctx, gun.weapon, gun.x, gun.y, gun.angle, isInReach(gun, this.user), now));

        const visibleEnemies = this.enemies
            .filter(enemy => this.isOnScreen(enemy.x, enemy.y))
            .filter(enemy => this.isVisibleAllEnemy || this.range || this.user.isDead() || this.isInUserView(enemy, now));

        const visibleCritters = this.critters.list
            .filter(critter => this.isOnScreen(critter.x, critter.y))
            .filter(critter => this.isVisibleAllEnemy || this.range || this.user.isDead() || this.isInUserView(critter, now));

        // An animal starts fights only once the player has seen it: the fights are a show for the player.
        if (!this.user.isDead()) {
            visibleEnemies.forEach(enemy => {
                enemy.seenByUser = true;
                enemy.visibleAt = now;   // the player sees it this frame: it may start a fight
            });
        }
        visibleEnemies.forEach(enemy => enemy.renderCone?.(this.ctx));
        visibleEnemies.forEach(enemy => enemy.renderProtectedRadius?.(this.ctx));   // under the animals
        visibleCritters.forEach(critter => drawCritter(this.ctx, critter, now));
        visibleCritters
            .filter(critter => critter.shockedUntil > now)
            .forEach(critter => drawShocked(this.ctx, critter.x, critter.y, critter.radius + 8, now));
        visibleEnemies.forEach(enemy => enemy.render(this.user.x, this.user.y, this.ctx));
        visibleEnemies.forEach(enemy => {
            const size = enemy.config?.hitRadius || 20;
            if (enemy.frozenUntil > now) {
                drawFrozen(this.ctx, enemy.x, enemy.y, size + 4, (enemy.frozenUntil - now) / PLASMA_FREEZE_TIME,
                    enemy.frozenUntil - now);
            }
            if (enemy.burnUntil > now) {
                drawBurning(this.ctx, enemy.x, enemy.y, size * 1.6, enemy.burnUntil - now, now);
            }
            if (enemy.shockedUntil > now) {
                drawShocked(this.ctx, enemy.x, enemy.y, size + 6, now);
            }
        });
        if (!this.user.isDead()) {
            drawWeaponRange(this.ctx, this.user.x, this.user.y, this.user.angle, this.user.weapon);
            drawDamageBoost(this.ctx, this.user, this.damageBoostUntil - this.elapsed, now);
            if (this.isHealing) {
                drawHealing(this.ctx, this.user, now);
            }
            if (this.gunPickup && now - this.gunPickup.at < 1200) {
                drawPickupText(this.ctx, this.user.x, this.user.y - 70, (now - this.gunPickup.at) / 1200,
                    {text: `+${this.gunPickup.name.toUpperCase()}`, textColor: '#f6e9cf'});
            }
        }
        this.flyBullets.forEach(bullet => bullet.render());
        this.grenades.forEach(grenade => drawGrenade(this.ctx, grenade, now));
        this.shockBursts = this.shockBursts.filter(blast => now - blast.startedAt < SHOCK_BLAST_TIME);
        this.shockBursts.forEach(blast => drawShockBlast(this.ctx, blast, now));
        this.arcs = this.arcs.filter(arc => now - arc.startedAt < ARC_TIME);
        this.arcs.forEach(arc => drawArc(this.ctx, arc, now));
        this.pickupEffects = this.pickupEffects.filter(effect => now - effect.at < PICKUP_EFFECT_TIME);
        this.pickupEffects.forEach(effect => drawPickupEffect(this.ctx, effect, this.user, now));
        this.sinkings = this.sinkings.filter(sinking => now - sinking.at < SINK_TIME);
        this.sinkings.forEach(sinking => drawSinking(this.ctx, sinking, (now - sinking.at) / SINK_TIME));
        // The player under the fog: drawn first, so fog and smoke cover him too. Everything in the fog is hidden;
        // over the player's own patch it is a bit thinner, so he still makes out where he is.
        const isUserUnder = !this.user.isDead() && !!this.grid.fogPatchAt(this.user.x, this.user.y);
        if (isUserUnder) this.user.render(game.mousePositionX, game.mousePositionY, this.ctx);
        const ownFog = this.grid.fogPatchAt(this.user.x, this.user.y);
        this.fogRects
            .filter(([x, y, w, h]) => this.isOnScreen(x + w / 2, y + h / 2, Math.max(w, h)))
            .forEach(rect => {
                const [x, y, w, h] = rect;
                const own = ownFog?.has(this.grid.cellOf(x + w / 2, y + h / 2));
                drawFog(this.ctx, rect, now, this.theme, own ? OWN_FOG_ALPHA : 1);
            });

        if (!this.user.isDead()) {
            if (!this.range) {   // the shooting range shows everything: no view cone, no shadows
                this.renderHiddenArea([...visibleEnemies, ...visibleCritters]);
                drawHearingArea(this.ctx, this.user.x, this.user.y, this.user.angle, VIEW_ANGLE, HEAR_STEPS_DISTANCE);
            }
            if (this.exitDoor?.appearedAt) {
                const door = this.exitDoor;
                drawExitLabel(this.ctx, door, this.level.levelIndex + 1 >= this.level.levelCount, now,
                    this.getDoorAppear(now));
                if (!this.isOnScreen(door.x, door.y) && !this.teleport) {
                    drawExitPointer(this.ctx, this.user.x, this.user.y, door, now);
                }
            }
            this.hitMarks = this.hitMarks.filter(mark => now - mark.at < HIT_MARK_TIME);
            drawHitMarks(this.ctx, this.user.x, this.user.y, this.user.angle, VIEW_ANGLE, this.hitMarks,
                HIT_MARK_TIME, now);
        }
        if (!isUserUnder) this.user.render(game.mousePositionX, game.mousePositionY, this.ctx);

        this.soundWaves = this.soundWaves.filter(wave => now - wave.startedAt < 700);
        this.soundWaves.forEach(wave => drawSoundWave(this.ctx, wave.x, wave.y, wave.radius, (now - wave.startedAt) / 700));

        this.explosions = this.explosions.filter(boom => now - boom.startedAt < BLAST_TIME);
        this.explosions.forEach(boom => drawBlast(this.ctx, boom, now));
        this.lightnings = this.lightnings.filter(strike => now - strike.startedAt < LIGHTNING_TIME);
        const view = {x: this.camX, y: this.camY, width: this.viewWidth, height: this.viewHeight};
        this.lightnings.forEach(strike => drawLightning(this.ctx, strike, now, view, this.user));

        if (this.range) this.drawRangeLabels(this.ctx);

        // Bars on top of everything so they are never covered.
        visibleEnemies.forEach(enemy => enemy.renderBars(this.ctx));
        // Raccoons, wolves, rats: always on the shooting range, in levels only once shot.
        visibleCritters
            .filter(critter => this.range || critter.isShot)
            .forEach(critter => drawCritterBar(this.ctx, critter));
        this.user.renderBars(this.ctx);
        const shownUnits = new Set([this.user, ...visibleEnemies, ...visibleCritters]);
        // the dead are gone from the lists: their numbers show where the body lies
        this.damageNumbers.draw(this.ctx, now, unit => shownUnits.has(unit)
            || (unit.isDead() && this.isOnScreen(unit.x, unit.y)));

        showGameOver(this);

        if (waiting) return;
        if (this.isAutoShoot) {
            this.user.shootAuto(performance.now());
        }

        if (this.teleport) {
            // standing still in the door while the flash grows
            this.user.x = this.teleport.x;
            this.user.y = this.teleport.y;
            const t = (now - this.teleport.at) / TELEPORT_TIME;
            drawTeleport(this.ctx, this.user.x, this.user.y, Math.min(1, t));
            if (t >= 1) this.completeLevel();
            return;
        }
        this.user.move();
        this.checkHazard();
        if (this.range) this.updateRange(now);

        if (this.level.isMission && !this.user.isDead() && this.isExitOpen()) {
            if (!this.exitDoor) {
                this.completeLevel();
            } else if (this.exitDoor.appearedAt && this.getDoorAppear(now) >= 1) {
                const door = this.exitDoor;
                const inside = isInExitDoor(door, this.user.x, this.user.y);
                // standing on the spot when the door rose: step out and back in to leave
                if (door.waitForLeave) {
                    if (!inside) door.waitForLeave = false;
                } else if (inside) {
                    this.teleport = {at: now, x: door.x, y: door.y};
                }
            }
        }
    }

    getTargetsLeft() {
        return this.enemies.filter(enemy => enemy.isTarget).length;
    }

    /** The exit door shows up when the last gangster is killed. */
    updateExitDoor(now) {
        const door = this.exitDoor;
        if (!door || door.appearedAt || !this.isExitOpen()) return;
        // on the body of the last gangster (the far spot of the map if none fell, e.g. one walked off)
        if (this.lastTargetDeath) {
            door.x = this.lastTargetDeath.x;
            door.y = this.lastTargetDeath.y;
        }
        door.appearedAt = now;
        door.waitForLeave = isInExitDoor(door, this.user.x, this.user.y);
        const isLast = this.level.levelIndex + 1 >= this.level.levelCount;
        this.notice = {id: now, icon: '🚪', text: `All gangsters down: the ${isLast ? 'MISSION EXIT' : 'NEXT LEVEL'} door is open!`};
    }

    /** 0..1 while the exit door is showing up, then 1. */
    getDoorAppear(now) {
        return Math.min(1, (now - this.exitDoor.appearedAt) / DOOR_APPEAR_TIME);
    }

    /** The mission exit opens when every gangster is down. */
    isExitOpen() {
        return this.getTargetsLeft() === 0;
    }

    clearCanvas(ctx) {
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
        ctx.restore();
    }

    _addListeners() {
        const self = this;

        const onMouseOver = e => {
            this.screenMouseX = e.clientX;
            this.screenMouseY = e.clientY;
            this.mousePositionX = this.toWorldX(e.clientX);
            this.mousePositionY = this.toWorldY(e.clientY);
            // Hand cursor over a bottle the player can take.
            const item = this.bottles && (getBottleAt(this.bottles, this.mousePositionX, this.mousePositionY)
                || this.getDroppedGunAt(this.mousePositionX, this.mousePositionY));
            this.canvas_board.style.cursor = item && isInReach(item, this.user) ? 'pointer' : '';
        }

        // Movement goes by the physical key (e.code), so W/A/S/D work on any keyboard layout.
        const MOVE_KEYS = {KeyW: 'w', KeyA: 'a', KeyS: 's', KeyD: 'd'};

        const onKeyDown = e => {
            if (self.waiting) return;   // the gun is being chosen
            const direction = MOVE_KEYS[e.code];
            if (direction && self.inPlay) {
                self.user.enableMove(direction);   // user movement
            }
        };

        const onKeyPressed = e => {
            if (self.waiting) return;
            if (e.key === ' ') {
                self.user.reloadGun();        // reload weapon
            }
            // Physical keys (e.code): the same on any keyboard layout.
            const action = {
                KeyE: () => self.throwGrenade(),
                KeyR: () => self.throwShockGrenade(),
                KeyX: () => self.placeMine(),
                KeyC: () => self.placeShockMine(),
                KeyF: () => self.placeShield(),
                KeyQ: () => self.drinkHealthBottle(),   // same as the bottle button in the HUD
            }[e.code];
            action?.();
            const weapon = e.key === '0' ? WEAPONS[9] : WEAPONS[Number(e.key) - 1];
            if (weapon) {
                self.setUserWeapon(weapon);   // switch gun with 1-3
            }

            self.drawAll();
        }

        // Shoot only when clicking the board, not the HUD.
        const onMouseDown = e => {
            if (e.target.tagName !== 'CANVAS' || !self.inPlay || self.waiting) {
                return;
            }
            // Right button: throw a grenade at the mouse - a simple one first, electric ones when those are gone.
            if (e.button === 2) {
                self.throwAnyGrenade();
                return;
            }
            if (e.button !== 0) return;
            const x = self.toWorldX(e.clientX), y = self.toWorldY(e.clientY);
            if (self.tryTakeBottle(x, y) || self.tryTakeGun(x, y)) {
                return;
            }
            if (self.isAutoShoot) {
                self.user.isShootEnabled = true;    // the loop keeps firing while held
                self.user.shootAuto(performance.now());
            } else {
                self.user.shootSingle();
            }
        };

        const onMouseUp = () => self.user.isShootEnabled = false;

        // Zoom only with the buttons in the bottom right corner: the mouse wheel does nothing,
        // and ctrl + wheel / trackpad pinch must not zoom the whole browser window.
        const onWheel = e => {
            if (e.ctrlKey || e.target.tagName === 'CANVAS') {
                e.preventDefault();
            }
        };
        // Always release, even while paused: a key let go during a pause must not stay held.
        const disableOppositeMove = e => {
            const direction = MOVE_KEYS[e.code];
            if (direction) self.user?.disableMove(direction);
        };
        // Window lost focus: keyup will not come, stop walking.
        const stopMoving = () => self.user && Object.keys(self.user.moveDirection)
            .forEach(direction => self.user.disableMove(direction));

        window.addEventListener("keydown", onKeyDown);
        window.addEventListener("blur", stopMoving);

        window.addEventListener("keypress", onKeyPressed);
        window.addEventListener('keyup', disableOppositeMove);
        window.addEventListener("mousemove", onMouseOver);
        window.addEventListener("mousedown", onMouseDown);
        window.addEventListener("mouseup", onMouseUp);
        window.addEventListener("wheel", onWheel, {passive: false});
        // no browser menu on the board: the right button throws grenades
        const onContextMenu = e => e.target.tagName === 'CANVAS' && e.preventDefault();
        window.addEventListener("contextmenu", onContextMenu);
        const onResize = () => self.resizeBoard();
        window.addEventListener("resize", onResize);

        const intervalId = setInterval(() => {
            this.enemies
                .filter(enemy => !enemy.ai)   // mission enemies shoot on their own
                .filter(enemy => !(enemy.frozenUntil > performance.now()))
                .filter(enemy => isUnutVisiable(enemy, this, false))   // sees the player: no wall, no fog
                .forEach(enemy => game.inPlay && enemy.shootSingle())
        }, 1000)

        this.removeListeners = () => {
            console.log('removeListeners')
            window.removeEventListener("keydown", onKeyDown);
            window.removeEventListener("blur", stopMoving);
            window.removeEventListener("keypress", onKeyPressed);
            window.removeEventListener('keyup', disableOppositeMove);
            window.removeEventListener("mousemove", onMouseOver);
            window.removeEventListener("mousedown", onMouseDown);
            window.removeEventListener("mouseup", onMouseUp);
            window.removeEventListener("wheel", onWheel);
            window.removeEventListener("contextmenu", onContextMenu);
            window.removeEventListener("resize", onResize);
            clearInterval(intervalId)
        }
    }
}

export const game = new Game();


