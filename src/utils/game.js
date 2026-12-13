import {isBlockSeen, isUnutVisiable, showGameOver,} from "./utils";
import {getUser} from "./constructors";
import {getScreen} from './screen';
import {drawArena, drawBlockDamage, drawLayerInSight, drawHitMarks, drawBurning, drawDroppedGun, drawFrozen, drawExplosion, drawHearingArea, drawHiddenArea, drawScorch, drawSoundWave, drawWeaponRange} from "./sprites";
import {getWeaponByType, weapon_gun4, WEAPONS} from "./gun";
import {UNIT_TYPE} from "./types";
import {createGrid} from "./grid";
import {createMissionEnemies, HEAR_STEPS_DISTANCE, isStepping, VIEW_ANGLE} from "./enemy";
import {drawPrint, Footprints} from "./footprints";
import {Critters, drawCritter, drawDeadCritter} from "./critters";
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
    getBottleAt,
    HEAL_SPEED,
    isInReach,
} from "./pickups";
import {
    createGrenade,
    createMine,
    drawGrenade,
    drawMine,
    GRENADE,
    isMineTriggered,
    MINE,
    START_GRENADES,
    START_MINES,
    updateGrenade,
} from "./explosives";

const distanceFromBorder = 70;
const PLASMA_FREEZE_TIME = weapon_gun4.freezeTime;
const HIT_MARK_TIME = 1500;  // ms a hit direction mark stays around the player
const BLOCK_HEALTH = 120;  // wall health: every bullet takes its damage, at 0 the wall falls apart

/** Camera zoom: < 1 shows more of the map. Kept between visits. */
export const ZOOM = {min: 0.5, max: 1.5, step: 0.1, default: 0.8};
const ZOOM_STORAGE_KEY = 'walk_and_shoot.zoom';

function loadZoom() {
    const saved = Number(window.localStorage?.getItem(ZOOM_STORAGE_KEY));
    return saved >= ZOOM.min && saved <= ZOOM.max ? saved : ZOOM.default;
}

function getUserCoordinatesFromPosition({colIndex, rowIndex}, {screenStepX, screenStepY}) {
    // +1 because 0 is the first index in array
    return {
        x: (colIndex + 1) * screenStepX + screenStepX / 2,
        y: (rowIndex + 1) * screenStepY + screenStepY / 2,
    }
}

class Game {
    init({
             onSetIsUserDead,
             onLevelComplete = () => {},
             onUserDied = () => {},
             gameSpeed,
             shootVolume,
             isBulletFlyLimited,
             isUserControlBulletDirection,
             isBigBulletsImageEnabled,
             isVisibleAllEnemy,
             isSeeBehindBlocks = true,
             isStepsOnlyInSight = true,
             isAutoShoot,
         }) {
        this.onSetIsUserDead = onSetIsUserDead;
        this.onLevelComplete = onLevelComplete;
        this.onUserDied = onUserDied;
        this.footprints = new Footprints();
        this.critters = new Critters();   // cats, dogs and rats living on the map
        this.isUserControlBulletDirection = isUserControlBulletDirection;
        this.isBigBulletsImageEnabled = isBigBulletsImageEnabled;
        this.isVisibleAllEnemy = isVisibleAllEnemy;
        this.isSeeBehindBlocks = isSeeBehindBlocks;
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

    start(level) {
        /**
         * We need this one to build block per level.
         * We cut bord on 16 horizontally, 8 vertically.
         * Our goal is make the same map on different screens.
         * That's why we need this function.
         * @type {{screenStepY: number, screenStepX: number, getHorizontalSide(), getVerticalSide()}}
         */
        // Cell size comes from the screen (one screen = 16 x 8 cells), the map may be bigger.
        this.screenMainCanvas = getScreen(
            window.innerWidth - distanceFromBorder * 2,
            window.innerHeight - distanceFromBorder * 2,
        );
        this.inPlay = true;
        this.isFinished = false;
        this.level = level;
        this.grid = createGrid({
            blockIds: level.blockIds,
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
        this.static_ctx.canvas.width = this.worldWidth;
        this.static_ctx.canvas.height = this.worldHeight;
        this.camX = 0;
        this.camY = 0;
        this.footprints.clear();
        this.theme = level.theme || 'desert';
        this.footprints.color = this.theme === 'snow' ? '#3f5a78' : '#5a2e12';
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
        this.blockHits = new Map();     // wall cell index -> damage taken
        this.staticDecals = [];         // bodies, scorch marks and footprints, drawn again when the map is redrawn
        // Footprints stay forever. The player's are painted on the map layer once;
        // enemy ones go to their own layer, shown only where the player has a clear line of sight.
        this.enemyPrints = document.createElement('canvas');
        this.enemyPrints.width = this.worldWidth;
        this.enemyPrints.height = this.worldHeight;
        this.footprints.onPrint = (print, unit) => {
            const color = this.footprints.color;
            if (unit === this.user) {
                drawPrint(this.static_ctx, print, color);
                this.staticDecals.push(ctx => drawPrint(ctx, print, color));
            } else {
                drawPrint(this.enemyPrints.getContext('2d'), print, color);
            }
        };

        this.bottles = createBottles(level, this.grid);
        this.damageBoostUntil = 0;      // in play time (this.elapsed)
        this.carriedHealthBottles = 0;  // health bottles in the bag (HUD)
        // Mission: only the start guns, more are taken from killed gangsters. Classic: every gun.
        this.ownedWeapons = new Set(level.isMission ? level.startGuns : WEAPONS.map(weapon => weapon.type));
        this.droppedGuns = [];
        this.gunPickup = null;
        this.isHealing = false;
        this.explosions = [];
        this.hitMarks = [];             // directions the player was hit from: {angle, at}
        this.soundWaves = [];
        // Explosives: level may set its own supply.
        this.grenadeCount = level.startGrenades ?? START_GRENADES;
        this.mineCount = level.startMines ?? START_MINES;
        this.grenades = [];
        this.mines = [];
        // Cats, dogs and rats: more of them on harder levels.
        this.critters.reset(level.isMission ? level.levelIndex : 1);
        this.enemies = level.isMission
            ? createMissionEnemies(level.enemies)
            : this.screenMainCanvas.getEnemies(level.enemies);
        this.arenaSeed = level.blockIds.reduce((sum, id) => sum + id, 1);

        this.prepareStaticBoard()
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
        const hits = (this.blockHits.get(index) || 0) + damage;
        if (hits < BLOCK_HEALTH) {
            this.blockHits.set(index, hits);
            return;
        }
        this.blockHits.delete(index);
        this.grid.removeBlock(index);
        this.rectangles = this.grid.getBlockRects();
        this.rectanglesForActiveBoard = this.rectangles;
        this.prepareStaticBoard();
        this.staticDecals.forEach(draw => draw(this.static_ctx));
    }

    prepareStaticBoard() {
        this.clearCanvas(this.static_ctx);
        drawArena(this.static_ctx, {
            width: this.worldWidth,
            height: this.worldHeight,
            border: distanceFromBorder,
            blocks: this.rectanglesForActiveBoard,
            seed: this.arenaSeed,
            theme: this.theme,
        });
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
        this.camX = Math.round(follow(this.user.x, this.viewWidth, this.worldWidth) * zoom) / zoom;
        this.camY = Math.round(follow(this.user.y, this.viewHeight, this.worldHeight) * zoom) / zoom;
        const shiftX = -this.camX * zoom, shiftY = -this.camY * zoom;
        this.static_canvas_board.style.transform = `translate(${shiftX}px, ${shiftY}px) scale(${zoom})`;
        this.ctx.setTransform(zoom, 0, 0, zoom, shiftX, shiftY);
        // The mouse stays on the screen while the world moves under it.
        this.mousePositionX = this.toWorldX(this.screenMouseX);
        this.mousePositionY = this.toWorldY(this.screenMouseY);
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
     * Shade all the player can not see with one color: outside the view cone and,
     * when "See behind blocks" is off, behind walls. A wall seen even in part is shown whole.
     */
    /** Walls on the screen or close to it. */
    blocksNearScreen(margin = 120) {
        return this.rectanglesForActiveBoard.filter(([x, y, w, h]) =>
            x + w > this.camX - margin && x < this.camX + this.viewWidth + margin
            && y + h > this.camY - margin && y < this.camY + this.viewHeight + margin);
    }

    renderHiddenArea(visibleEnemies) {
        const user = this.user;
        const far = Math.hypot(this.worldWidth || this.boardWidth, this.worldHeight || this.boardHeigh);
        let shadowBlocks = null;
        let seenBlocks = [];
        if (!this.isSeeBehindBlocks) {
            shadowBlocks = this.blocksNearScreen();
            const isPointInView = (px, py) => {
                let diff = Math.atan2(py - user.y, px - user.x) - user.angle;
                diff = Math.atan2(Math.sin(diff), Math.cos(diff));
                return Math.abs(diff) <= VIEW_ANGLE / 2;
            };
            seenBlocks = shadowBlocks.filter(block => isBlockSeen(user.x, user.y, block, shadowBlocks, isPointInView));
        }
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
        this.user.render(this.mousePositionX, this.mousePositionY, this.ctx);
        visibleEnemies.forEach(enemy => enemy.renderBars(this.ctx));
    }

    stop() {
        this.halt();
        this.onSetIsUserDead(true)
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
        bottle.taken = true;
        bottle.takenAt = performance.now();
        if (bottle.type === BOTTLE.DAMAGE) {
            this.damageBoostUntil = this.elapsed + DAMAGE_BOOST_TIME;
        } else {
            this.carriedHealthBottles += 1;
        }
        this.stats.bottles += 1;
        return true;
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
        this.droppedGuns = this.droppedGuns.filter(item => item !== gun);
        this.ownedWeapons.add(gun.weapon.type);
        this.user.setWeapon(gun.weapon);
        this.gunPickup = {name: gun.weapon.name, at: performance.now()};
        return true;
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

    /** Throw a grenade to the mouse (key G). */
    throwGrenade() {
        const user = this.user;
        if (!this.inPlay || !user || user.isDead() || this.grenadeCount <= 0) {
            return;
        }
        this.grenadeCount -= 1;
        this.grenades.push(createGrenade(user.x, user.y, this.mousePositionX, this.mousePositionY, performance.now()));
    }

    /** Put a mine under the player (key F). */
    placeMine() {
        const user = this.user;
        if (!this.inPlay || !user || user.isDead() || this.mineCount <= 0) {
            return;
        }
        this.mineCount -= 1;
        this.mines.push(createMine(user.x, user.y, performance.now()));
    }

    /** Grenades fly and blow up, mines wait for an enemy. */
    updateExplosives(now) {
        this.grenades = this.grenades.filter(grenade => {
            if (!updateGrenade(grenade, now)) return true;
            this.explode(grenade.x, grenade.y, GRENADE, 1, UNIT_TYPE.USER);
            return false;
        });
        this.mines = this.mines.filter(mine => {
            if (!isMineTriggered(mine, this.enemies, now)) return true;
            this.explode(mine.x, mine.y, MINE, 1, UNIT_TYPE.USER);
            return false;
        });
    }

    /** All damage to the player goes here: it also breaks a running health bottle. */
    /** The player takes damage. from: {x, y} of the attacker, to mark the direction of the hit. */
    hurtUser(amount, from = null) {
        this.user.health -= amount;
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
    explode(x, y, {radius, damage, damageSteps = null, soundDistance = 800, selfDamage = 0}, multiplier = 1,
            ownerType = UNIT_TYPE.USER) {
        // Damage at a distance: fixed steps when given, else full in the middle and half at the edge.
        const damageAt = distance => {
            if (damageSteps) {
                const step = damageSteps.find(([stepRadius]) => distance <= stepRadius);
                return step ? step[1] : 0;
            }
            return damage * (1 - 0.5 * distance / radius);
        };
        this.explosions.push({x, y, radius, startedAt: performance.now()});
        drawScorch(this.static_ctx, x, y, radius);
        this.staticDecals.push(ctx => drawScorch(ctx, x, y, radius));
        // Own grenades and mines hurt the player too (selfDamage share).
        if (ownerType === UNIT_TYPE.USER && selfDamage > 0 && !this.user.isDead()) {
            const distance = Math.hypot(this.user.x - x, this.user.y - y);
            if (distance <= radius) {
                this.hurtUser(damageAt(distance) * selfDamage);
            }
        }
        this.critters.explode(x, y, radius, distance => damageAt(distance) * multiplier,
            ownerType === UNIT_TYPE.USER ? this.user : null);
        // Enemy rockets hurt the player, player rockets hurt enemies.
        if (ownerType === UNIT_TYPE.UNIT) {
            this.critters.onNoise(x, y, soundDistance);
            const distance = Math.hypot(this.user.x - x, this.user.y - y);
            if (distance <= radius) {
                this.hurtUser(damageAt(distance), {x, y});
            }
            return;
        }
        this.enemies.forEach(enemy => {
            const distance = Math.hypot(enemy.x - x, enemy.y - y);
            if (enemy.isDead() || distance > radius) return;
            enemy.health -= damageAt(distance) * multiplier;
            enemy.onHit?.();
        });
        this.makeNoise(x, y, soundDistance);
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
        this.elapsed += dt;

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

        this.enemies.forEach(enemy => {
            if (enemy.frozenUntil > now) return;   // frozen by plasma: no moving, turning or shooting
            if (enemy.ai) {
                enemy.update(dt, now);
            } else {
                enemy.unitRandomDirection();
                enemy.move();
            }
        });
        // Render dead enemies to static board
        this.enemies.forEach(enemy => {
            if (!enemy.isDead()) return;
            enemy.render(this.user.x, this.user.y, this.static_ctx);
            this.staticDecals.push(ctx => enemy.render(this.user.x, this.user.y, ctx));
            this.bodies.push({x: enemy.x, y: enemy.y});
            if (enemy.isAnimal) playAnimalSound('die', enemy.sprite, enemy.x, enemy.y);
            if (this.level.isMission) this.dropGun(enemy);
            if (enemy.killedByCritter) return;   // bitten to death: not the player's kill
            this.stats.kills += 1;
            if (enemy.isAnimal) this.stats.animals += 1;
        });
        // Delete dead enemies from array
        this.enemies = this.enemies.filter(enemy => !enemy.isDead());

        // Cats, dogs, rats
        this.critters.update(now);
        this.critters.takeDead().forEach(critter => {
            drawDeadCritter(this.static_ctx, critter);
            this.staticDecals.push(ctx => drawDeadCritter(ctx, critter));
            playAnimalSound('die', critter.kind, critter.x, critter.y);
            if (critter.killer === this.user) {
                this.stats.kills += 1;
                this.stats.animals += 1;
            }
        });
        this.critters.list.forEach(critter => this.trackSteps(critter, now));

        this.enemies.forEach(enemy => this.trackSteps(enemy, now));
        this.trackSteps(this.user, now);
        this.enemies.forEach(enemy => this.footprints.track(enemy, now));
        this.footprints.track(this.user, now);
        drawLayerInSight(this.ctx, this.enemyPrints, {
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
        drawBottles(this.ctx, this.bottles, this.user, now);
        this.mines.forEach(mine => drawMine(this.ctx, mine, now));
        this.droppedGuns.forEach(gun =>
            drawDroppedGun(this.ctx, gun.weapon, gun.x, gun.y, gun.angle, isInReach(gun, this.user), now));

        const visibleEnemies = this.enemies
            .filter(enemy => this.isOnScreen(enemy.x, enemy.y))
            .filter(enemy => this.isVisibleAllEnemy || this.user.isDead() || this.isInUserView(enemy, now));

        const visibleCritters = this.critters.list
            .filter(critter => this.isOnScreen(critter.x, critter.y))
            .filter(critter => this.isVisibleAllEnemy || this.user.isDead() || this.isInUserView(critter, now));

        visibleEnemies.forEach(enemy => enemy.renderCone?.(this.ctx));
        visibleCritters.forEach(critter => drawCritter(this.ctx, critter, now));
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

        if (!this.user.isDead()) {
            this.renderHiddenArea([...visibleEnemies, ...visibleCritters]);
            drawHearingArea(this.ctx, this.user.x, this.user.y, this.user.angle, VIEW_ANGLE, HEAR_STEPS_DISTANCE);
            this.hitMarks = this.hitMarks.filter(mark => now - mark.at < HIT_MARK_TIME);
            drawHitMarks(this.ctx, this.user.x, this.user.y, this.user.angle, VIEW_ANGLE, this.hitMarks,
                HIT_MARK_TIME, now);
        }
        this.user.render(game.mousePositionX, game.mousePositionY, this.ctx);

        this.soundWaves = this.soundWaves.filter(wave => now - wave.startedAt < 700);
        this.soundWaves.forEach(wave => drawSoundWave(this.ctx, wave.x, wave.y, wave.radius, (now - wave.startedAt) / 700));

        this.explosions = this.explosions.filter(boom => now - boom.startedAt < 450);
        this.explosions.forEach(boom => drawExplosion(this.ctx, boom.x, boom.y, boom.radius, (now - boom.startedAt) / 450));

        // Bars on top of everything so they are never covered.
        visibleEnemies.forEach(enemy => enemy.renderBars(this.ctx));
        this.user.renderBars(this.ctx);

        showGameOver(this);

        if (this.isAutoShoot) {
            this.user.shootAuto(performance.now());
        }

        this.user.move();

        if (this.level.isMission && !this.user.isDead() && !this.enemies.some(enemy => enemy.isTarget)) {
            this.completeLevel();
        }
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
            const direction = MOVE_KEYS[e.code];
            if (direction && self.inPlay) {
                self.user.enableMove(direction);   // user movement
            }
        };

        const onKeyPressed = e => {
            if (e.key === ' ') {
                self.user.reloadGun();        // reload weapon
            }
            if (e.code === 'KeyG') {
                self.throwGrenade();
            } else if (e.code === 'KeyF') {
                self.placeMine();
            }
            const weapon = e.key === '0' ? WEAPONS[9] : WEAPONS[Number(e.key) - 1];
            if (weapon) {
                self.setUserWeapon(weapon);   // switch gun with 1-3
            }

            self.drawAll();
        }

        // Shoot only when clicking the board, not the HUD.
        const onMouseDown = e => {
            if (e.target.tagName !== 'CANVAS' || !self.inPlay) {
                return;
            }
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

        const intervalId = setInterval(() => {
            this.enemies
                .filter(enemy => !enemy.ai)   // mission enemies shoot on their own
                .filter(enemy => !(enemy.frozenUntil > performance.now()))
                .filter(enemy => isUnutVisiable(enemy, this))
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
            clearInterval(intervalId)
        }
    }
}

export const game = new Game();


