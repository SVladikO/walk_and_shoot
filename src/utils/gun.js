import {GUN_TYPE} from './types';

//pistol
export const weapon_gun1 = {
    name: 'Pistol',
    type: GUN_TYPE.PISTOL,
    fireRate: 220, // ms between shots in auto mode
    bulletAmount: 8,
    reloadBulletAmount: 8,
    maxDistance: 1000,
    damage: 2,
    sound: {
        reload: './sound/gun1_recharge.mp3',
        shoot: './sound/gun1_shoot.mp3',
    },
    bulletDeadRadius: 15,
    distanceStep: 2,
    rechargeTime: 2,
    shoot: (angle, getBullet) => ([getBullet(angle)]),
}

//ak
export const weapon_gun2 = {
    name: 'AK-47',
    type: GUN_TYPE.AK47,
    fireRate: 100, // ms between shots in auto mode
    bulletAmount: 30,
    reloadBulletAmount: 30,
    maxDistance: 1000,
    damage: 3,
    sound: {
        reload: './sound/gun1_recharge.mp3',
        shoot: './sound/gun2_shoot.mp3',
    },
    bulletDeadRadius: 15,
    distanceStep: 2,
    rechargeTime: 2,
    shoot: (angle, getBullet) => ([getBullet(angle)]),
    // shoot: (angle, getBullet) => {
    //     let bullets = [];
    //
    //     const isBulletRebound = getRandom(1, 5) % 2 > 0;
    //     const isBulletFlyUp = getRandom(1, 5) % 2 > 0;
    //
    //     if (isBulletRebound) {
    //         isBulletFlyUp
    //             ? bullets.push(getBullet(angle + getRandom(1, 5) / 10))
    //             : bullets.push(getBullet(angle - getRandom(1, 5) / 10))
    //     } else {
    //         bullets.push(getBullet(angle));
    //     }
    //
    //     return bullets;
    // },
}
//gun
export const weapon_gun3 = {
    name: 'Shotgun',
    type: GUN_TYPE.GUN,
    fireRate: 650, // ms between shots in auto mode
    bulletAmount: 2,
    reloadBulletAmount: 2,
    maxDistance: 450,
    damage: 2.5,
    sound: {
        reload: './sound/gun3_recharge.mp3',
        shoot: './sound/gun3_shoot.mp3',
    },
    bulletDeadRadius: 15,
    distanceStep: 2,
    rechargeTime: 2,
    shoot: (angle, getBullet) => ([
        getBullet(angle - 0.2),
        getBullet(angle - 0.1),
        getBullet(angle),
        getBullet(angle + 0.1),
        getBullet(angle + 0.2),
    ]),
}

//plasma
export const weapon_gun4 = {
    name: 'Plasma gun',
    type: GUN_TYPE.PLASMA,
    fireRate: 300, // ms between shots in auto mode
    bulletAmount: 12,
    reloadBulletAmount: 12,
    maxDistance: 900,
    damage: 4,
    bulletSpeed: 0.75, // plasma orbs fly a bit slower, so they are easy to see
    sound: {
        // no dedicated plasma sounds yet
        reload: './sound/gun1_recharge.mp3',
        shoot: './sound/gun2_shoot.mp3',
    },
    bulletDeadRadius: 15,
    distanceStep: 2,
    rechargeTime: 2,
    shoot: (angle, getBullet) => ([getBullet(angle)]),
}

export const WEAPONS = [weapon_gun1, weapon_gun2, weapon_gun3, weapon_gun4];
