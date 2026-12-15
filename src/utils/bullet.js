import {getDistance, isOnBlock, isOutOfRange} from './utils'
import {BLOCKS} from './grid';
import {UNIT_TYPE} from "./types";
import {game} from './game';
import {style} from './settings';
import {drawTracer} from './sprites';

const HIT_STEP = 4;   // px between hit checks along a bullet's way

export default class Bullet {
    constructor(fromX, fromY, angle, weapon, ownerType) {
        this.startX = fromX; // we need to calculate max distance
        this.startY = fromY; // we need to calculate max distance
        this.lastX = fromX;
        this.lastY = fromY;
        this.angle = angle;
        this.weapon = weapon; //
        // Player bullets get stronger while the damage bottle works.
        this.damage = weapon.damage * (ownerType === UNIT_TYPE.USER ? game.getDamageMultiplier() : 1);
        this.radius = 5; //
        this.flyStep = (8 + game.gameSpeed) * (weapon.bulletSpeed || 1);
        this.currentDistance = 0; //
        this.isDead = false;
        this.isKickedBox = false;
        this.ownerType = ownerType
    }

    isMaxDistance() {
        const distance = getDistance(this.startX, this.lastX, this.startY, this.lastY)
        return distance > this.weapon.maxDistance;
    }

    move() {
        this.fly();
        // Rockets explode wherever they stop.
        if (this.isDead && this.weapon.splash) {
            game.explode(this.lastX, this.lastY, this.weapon.splash, this.damage / this.weapon.damage, this.ownerType);
        }
    }

    /**
     * One frame of flight. Hits are checked every HIT_STEP px along the way, not only where the bullet lands,
     * so a fast bullet never jumps over a small animal. On the first frame the way starts at the shooter's body,
     * not at the muzzle: an animal biting the shooter (closer than the barrel) is hit too, by any gun.
     */
    fly() {
        const angle = game.isUserControlBulletDirection && this.ownerType === UNIT_TYPE.USER ? game.user.angle : this.angle;
        const muzzleX = this.lastX, muzzleY = this.lastY;
        const toX = this.lastX + Math.cos(angle) * this.flyStep;
        const toY = this.lastY + Math.sin(angle) * this.flyStep;
        const first = !this.hasFlown;
        this.hasFlown = true;
        const fromX = first && this.shooter ? this.shooter.x : muzzleX;
        const fromY = first && this.shooter ? this.shooter.y : muzzleY;
        const barrel = Math.hypot(muzzleX - fromX, muzzleY - fromY);   // the part inside the gun: no wall checks
        const length = Math.hypot(toX - fromX, toY - fromY);
        const steps = Math.max(1, Math.ceil(length / HIT_STEP));
        for (let i = 1; i <= steps && !this.isDead; i++) {
            const t = i / steps;
            this.lastX = fromX + (toX - fromX) * t;
            this.lastY = fromY + (toY - fromY) * t;
            this.checkHits(length * t <= barrel);
        }
        if (!this.isDead && this.isMaxDistance() && game.isBulletFlyLimited) {
            this.isDead = true;
        }
    }

    /** Whatever the bullet hits at its current point. inBarrel: still inside the gun - walls do not count yet. */
    checkHits(inBarrel) {
        if (!inBarrel) {
            // only walls stop bullets: they fly between the branches of trees and through fog
            const _isOnBlock = isOnBlock(this.lastX, this.lastY, style.bullet.radius, BLOCKS.WALL);
            const _isOutOfX = isOutOfRange(this.lastX, 0, game.worldWidth)
            const _isOutY = isOutOfRange(this.lastY, 0, game.worldHeight)

            this.isKickedBox = _isOnBlock;
            if (_isOnBlock) {
                game.hitBlock(this.lastX, this.lastY, style.bullet.radius, this.damage);
            }
            this.isDead = _isOnBlock || _isOutOfX || _isOutY;

            // a shield stops any shot from outside it and loses the shot's damage (a rocket blows up on it)
            const shield = !this.isDead && game.shieldAt(this.lastX, this.lastY, this.startX, this.startY);
            if (shield) {
                game.hitShield(shield, this.damage);
                this.isDead = true;
                return;
            }
        }

        //For UNIT bullet check does it kick USER
        if (this.ownerType === UNIT_TYPE.UNIT && game.user.isBulletOn(this.lastX, this.lastY)) {
            game.hurtUser(this.damage, {x: this.startX, y: this.startY});
            this.isDead = true;
            //changeUserHealth();
        }

        // Gangsters' bullets hit animals too (never other gangsters): the animal turns on the shooter.
        if (this.ownerType === UNIT_TYPE.UNIT && !this.isDead) {
            const animal = game.enemies.find(unit => unit.isAnimal && !unit.isDead()
                && unit.isBulletOn(this.lastX, this.lastY));
            if (animal) {
                animal.health -= this.damage;
                const now = performance.now();
                if (this.weapon.burnTime) animal.burnUntil = now + this.weapon.burnTime;
                if (this.weapon.freezeTime) animal.frozenUntil = now + this.weapon.freezeTime;
                if (animal.isDead()) animal.killedByCritter = true;   // shot by a gangster: not the player's kill
                animal.onAttacked?.(this.getShooter());
                this.isDead = true;
            }
        }

        //For unit bullet check does it kick UNIT
        if (this.ownerType === UNIT_TYPE.USER) {
            game.enemies.forEach(unit => {
                if (unit.isDead()) {
                    return;
                }
                if (unit.isBulletOn(this.lastX, this.lastY)) {
                    unit.health -= this.damage;
                    game.onEnemyDamaged(unit, this.damage, this.weapon.name);
                    const now = performance.now();
                    if (this.weapon.burnTime) {
                        unit.burnUntil = now + this.weapon.burnTime;
                    }
                    if (this.weapon.freezeTime) {
                        unit.frozenUntil = now + this.weapon.freezeTime;
                    }
                    unit.onHit?.();
                    if (!this.hasHit) {
                        this.hasHit = true;      // a bullet counts once for accuracy
                        game.stats.hits += 1;
                    }
                    this.isDead = true;
                }
            })
        }

        // Raccoons, wolves and rats are hit by anybody's bullets.
        const critter = !this.isDead && game.critters
            && game.critters.hitByBullet(this.lastX, this.lastY, this.damage, this.getShooter(),
                {x: this.startX, y: this.startY});
        if (critter) {
            this.isDead = true;
            if (this.ownerType === UNIT_TYPE.USER) {
                game.onEnemyDamaged(critter, this.damage, this.weapon.name);
                if (!this.hasHit) {
                    this.hasHit = true;
                    game.stats.hits += 1;
                }
            }
        }
    }

    /** Who fired: the player, or the enemy closest to where the bullet started. */
    getShooter() {
        if (this.ownerType === UNIT_TYPE.USER) return game.user;
        if (this.shooter && !this.shooter.isDead()) return this.shooter;
        let shooter = null;
        let best = Infinity;
        game.enemies.forEach(enemy => {
            const distance = Math.hypot(enemy.x - this.startX, enemy.y - this.startY);
            if (!enemy.isDead() && distance < best) {
                best = distance;
                shooter = enemy;
            }
        });
        return shooter;
    }

    render() {
        const angle = game.isUserControlBulletDirection && this.ownerType === UNIT_TYPE.USER ? game.user.angle : this.angle;
        drawTracer(game.ctx, this.lastX, this.lastY, angle, this.weapon, game.isBigBulletsImageEnabled ? 2 : 1);
    }
}
