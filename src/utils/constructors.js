import {enemy_ak47, enemy_pistol, enemy_plasma, enemy_shotgun, weapon_gun1} from "./gun";
import {UNIT_TYPE} from "./types";
import {Unit} from "./unit";
import {ENEMY_SKINS} from "./sprites";

let enemyCounter = 0;
// Skin is independent from the weapon: any look can carry any gun.
const nextEnemySkin = () => ENEMY_SKINS[enemyCounter++ % ENEMY_SKINS.length];

export const getUser = (startX, startY, weapon = weapon_gun1, health = 80) =>
    new Unit(startX, startY, health, UNIT_TYPE.USER, weapon, 'nomad')

export const getUnit = (startX, startY, health, weapon, skin, isRandomWalkEnable) =>
    new Unit(startX, startY, health, UNIT_TYPE.UNIT, weapon, skin, isRandomWalkEnable);

export const getPistolUnit = (startX, startY, isRandomWalkEnable, health = 20) =>
    getUnit(startX, startY, health, enemy_pistol, nextEnemySkin(), isRandomWalkEnable);

export const getAkUnit = (startX, startY, isRandomWalkEnable, health = 20) =>
    getUnit(startX, startY, health, enemy_ak47, nextEnemySkin(), isRandomWalkEnable);

export const getGunUnit = (startX, startY, isRandomWalkEnable, health = 20) =>
    getUnit(startX, startY, health, enemy_shotgun, nextEnemySkin(), isRandomWalkEnable);

export const getPlasmaUnit = (startX, startY, isRandomWalkEnable, health = 20) =>
    getUnit(startX, startY, health, enemy_plasma, nextEnemySkin(), isRandomWalkEnable);
