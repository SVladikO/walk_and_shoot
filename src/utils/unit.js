import {UNIT_TYPE} from "./types";
import {weapon_gun3} from "./gun";
import Bullet from './bullet';
import {style} from './settings';
import {game} from './game';
import {getRadianAngle, getRandom, isInCanvas, isInRange, isOnBlock, playSound,} from './utils'
import {
    drawDeadUnit,
    drawSelectionRing,
    drawShadow,
    drawUnit,
    drawUnitBars,
    getMuzzleLocal,
} from './sprites';

export class Unit {
    constructor(
        x = 10,
        y = 10,
        health = 100,
        unitType,
        weapon = weapon_gun3,
        skin,
        isRandomMoveEnable,
        step = 1,
        dorRadius = 15,
        visibilityRadius = 200,
        radius = 300
    ) {
        this.x = x;
        this.y = y;
        this.unitType = unitType;

        this.isRandomMoveEnable = isRandomMoveEnable;
        this.isShootEnabled = false; // trigger held (auto mode)
        this.lastShotAt = 0;
        this.showFireFromGunImage = 0;
        this.weapon = weapon;
        this.bulletAmount = weapon.bulletAmount;
        this.skin = skin;
        this.aimX = x + 1;
        this.aimY = y;
        this.randomMoveDedline = 10;
        this.maxHealth = health;
        this.health = health;
        this.radius = radius;
        this.visibilityRadius = 300;
        this.angle = 0;

        this.moveDirection = {
            'w': false, //up
            's': false, //down
            'a': false, //left
            'd': false, //right
        }

        this.moveDirectionOpposite = {
            'w': 's', //up
            's': 'w', //down
            'a': 'd', //left
            'd': 'a', //right
        }
    }

    disableOppositeMove(key) {
        this.moveDirection[key] = false;
    }

    /**
     * Let unit(gangster) move randomly.
     */
    unitRandomDirection() {
        if (!this.isRandomMoveEnable) {
            return
        }

        if (!this.randomMoveDedline) {
            const randomIndex = getRandom(0, 4);
            const buttons = Object.keys(this.moveDirection)
            buttons.forEach(key => this.moveDirection[key] = false)

            this.moveDirection[buttons[randomIndex]] = true;
            this.randomMoveDedline = getRandom(3, 30);
        }

        this.randomMoveDedline--;
    }

    move() {
        if (this.isDead()) {
            return;
        }

        const minY = game.boardHeightFrom;
        const maxY = game.boardHeightTo;

        const minX = game.boardWidthFrom;
        const maxX = game.boardWidthTo;

        if (this.moveDirection.w) {
            const modifiedY = this.y - game.gameSpeed;
            this.disableOppositeMove(this.moveDirectionOpposite['w'])

            // console.log('w', {modifiedY, minY, maxY});

            if (isInCanvas(modifiedY, minY, maxY) && !isOnBlock(this.x, modifiedY, style.user.dorRadius)) {
                this.y = modifiedY;
            }
        }

        if (this.moveDirection.s) {
            const modifiedY = this.y + game.gameSpeed;
            this.disableOppositeMove(this.moveDirectionOpposite['s'])

            // console.log('s', {modifiedY, minY, maxY});
            if (isInCanvas(modifiedY, minY, maxY) && !isOnBlock(this.x, modifiedY, style.user.dorRadius)) {
                this.y = modifiedY;
            }
        }

        if (this.moveDirection.a) {
            const modifiedX = this.x - game.gameSpeed;
            this.disableOppositeMove(this.moveDirectionOpposite['a'])
            // console.log('a', {modifiedX, minX, maxX});
            if (isInCanvas(modifiedX, minX, maxX) && !isOnBlock(modifiedX, this.y, style.user.dorRadius)) {
                this.x = modifiedX;
            }
        }
        if (this.moveDirection.d) {
            const modifiedX = this.x + game.gameSpeed;
            this.disableOppositeMove(this.moveDirectionOpposite['d'])
            // console.log('d', {modifiedX, minX, maxX}, game.boardWidthTo, game.boardWidth);
            if (isInCanvas(modifiedX, minX, maxX) && !isOnBlock(modifiedX, this.y, style.user.dorRadius)) {
                this.x = modifiedX;
            }
        }
    }

    /**
     * Unit will check is user in visible distance. Is it possible to shoot ?
     *
     * @returns {*}
     */
    isVisibleForMe(userX, userY) {
        const radius = this.visibilityRadius;

        const isInRangeX = isInRange(userX, this.x - radius, this.x + radius)
        const isInRangeY = isInRange(userY, this.y - radius, this.y + radius)

        return isInRangeX && isInRangeY;
    }

    reloadGun() {
        this.bulletAmount = this.weapon.reloadBulletAmount;
        game.isUserSoundEnabled && this.unitType === UNIT_TYPE.USER && playSound(this.weapon.sound.reload, 0.4);
        game.isEnemySoundEnabled && this.unitType === UNIT_TYPE.UNIT && playSound(this.weapon.sound.reload, 0.4);
    }

    /**
     * Auto mode: keep shooting while the trigger is held, limited by the gun fire rate.
     */
    shootAuto(now) {
        if (!this.isShootEnabled || this.isDead() || now - this.lastShotAt < this.weapon.fireRate) {
            return;
        }
        if (this.bulletAmount <= 0) {
            this.shootSingle();             // plays the empty-gun click once
            this.isShootEnabled = false;    // release the trigger, wait for reload
            return;
        }
        this.shootSingle();
    }

    /**
     * One click one shoot.
     */
    shootSingle() {
        if (this.isDead()) {
            return;
        }

        if (this.bulletAmount <= 0 && this.unitType === UNIT_TYPE.UNIT) {
            this.reloadGun()
            return;
        }

        //Empty gun sound for no bullets.
        if (this.bulletAmount <= 0 && this.unitType === UNIT_TYPE.USER) {
            game.isUserSoundEnabled && this.unitType === UNIT_TYPE.USER && playSound('./sound/gun-empty.mp3', 0.4)
            game.isEnemySoundEnabled && this.unitType === UNIT_TYPE.UNIT && playSound('./sound/gun-empty.mp3', 0.4)
            return;
        }

        this.bulletAmount -= 1;
        this.lastShotAt = performance.now();
        game.isUserSoundEnabled && this.unitType === UNIT_TYPE.USER && playSound(this.weapon.sound.shoot, .1);
        game.isEnemySoundEnabled && this.unitType === UNIT_TYPE.UNIT && playSound(this.weapon.sound.shoot, .1);
        const bullets = this.getBullets()
        this.showFireFromGunImage = 4;
        game.flyBullets = [...game.flyBullets, ...bullets];

        if (this.unitType === UNIT_TYPE.USER) {
            game.stats.shots += bullets.length;
            game.makeNoise(this.x, this.y);   // enemies nearby hear the shot
        }
    }

    /**
     * Enable user move.
     *
     * @param key - Pressed keyboard key.
     */
    enableMove(key) {
        this.moveDirection[key.toLowerCase()] = true;
        //disable opposite move
        this.moveDirection[key.toLowerCase()] = true;

    }

    /**
     * Disable user move.
     *
     * @param key - Pressed keyboard key.
     */
    disableMove(key) {
        this.moveDirection[key.toLowerCase()] = false;
    }

    /**
     * Switch weapon. Any unit can hold any gun.
     */
    setWeapon(weapon) {
        if (this.weapon === weapon) {
            return;
        }
        this.weapon = weapon;
        this.bulletAmount = weapon.bulletAmount;
        this.showFireFromGunImage = 0;
    }

    /**
     * World coordinates of the gun muzzle (end of the barrel).
     */
    getMuzzlePoint() {
        const {x: lx, y: ly} = getMuzzleLocal(this.weapon);
        const cos = Math.cos(this.angle);
        const sin = Math.sin(this.angle);
        return {
            x: this.x + lx * cos - ly * sin,
            y: this.y + lx * sin + ly * cos,
        };
    }

    getBullets() {
        const muzzle = this.getMuzzlePoint();
        // Aim from the muzzle to the target so the bullet goes where the unit looks,
        // unless the target is closer than the barrel itself.
        const muzzleDistance = Math.hypot(muzzle.x - this.x, muzzle.y - this.y);
        const targetDistance = Math.hypot(this.aimX - this.x, this.aimY - this.y);
        const angle = targetDistance > muzzleDistance * 1.5
            ? getRadianAngle(muzzle.x, this.aimX, muzzle.y, this.aimY)
            : this.angle;

        return this.weapon.shoot(angle, a => new Bullet(muzzle.x, muzzle.y, a, this.weapon, this.unitType));
    }

    renderBars(ctx) {
        if (this.isDead()) {
            return;
        }
        drawUnitBars(ctx, this, {showAmmoText: this.unitType === UNIT_TYPE.USER});
    }

    render(directionX, directionY, ctx) {
        if (this.isDead()) {
            drawDeadUnit(ctx, this);
            return;
        }

        this.updateAngle(directionX, directionY);

        drawShadow(ctx, this.x, this.y);
        if (this.unitType === UNIT_TYPE.USER) {
            drawSelectionRing(ctx, this.x, this.y);
        }
        drawUnit(ctx, this);

        if (this.showFireFromGunImage > 0) {
            this.showFireFromGunImage -= 1;
        }
    }

    updateAngle(toX, toY) {
        this.aimX = toX;
        this.aimY = toY;
        this.angle = getRadianAngle(this.x, toX, this.y, toY)
    }

    renderDirection(ctx) {
        const step = 1;

        const circlX = this.x + Math.cos(this.angle) * this.visibilityRadius;
        const circlY = this.y + Math.sin(this.angle) * this.visibilityRadius;

        ctx.moveTo(circlX, circlY);
        ctx.arc(this.x, this.y, this.visibilityRadius, this.angle - step, this.angle + step, false);
        ctx.lineTo(circlX, circlY);
        ctx.strokeStyle = 'black';
        ctx.lineWidth = 1;

        ctx.stroke();
    }

    isDead() {
        return this.health < 0;
    }

    /**
     * Check is bullet on unit to minus unit health.
     *
     * @param x - bullet x.
     * @param y - bullet y.
     */
    isBulletOn(x, y) {
        const radius = style.user.dorRadius;
        const isInRangeX = isInRange(x, this.x - radius, this.x + radius)
        const isInRangeY = isInRange(y, this.y - radius, this.y + radius)

        return isInRangeX && isInRangeY;
    }
}
