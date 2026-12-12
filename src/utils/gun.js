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

//sniper rifle: one heavy, fast, long range bullet
export const weapon_sniper = {
    name: 'Sniper rifle',
    type: GUN_TYPE.SNIPER,
    fireRate: 1100,
    bulletAmount: 5,
    reloadBulletAmount: 5,
    maxDistance: 1600,
    damage: 14,
    bulletSpeed: 2,
    sound: {
        reload: './sound/gun3_recharge.mp3',
        shoot: './sound/gun3_shoot.mp3',
    },
    bulletDeadRadius: 15,
    distanceStep: 2,
    rechargeTime: 2,
    shoot: (angle, getBullet) => ([getBullet(angle)]),
}

//machine gun: big belt, fast fire, a little spread
export const weapon_machine_gun = {
    name: 'Machine gun',
    type: GUN_TYPE.MACHINE_GUN,
    fireRate: 85,
    bulletAmount: 60,
    reloadBulletAmount: 60,
    maxDistance: 800,
    damage: 5,
    sound: {
        reload: './sound/gun1_recharge.mp3',
        shoot: './sound/gun2_shoot.mp3',
    },
    bulletDeadRadius: 15,
    distanceStep: 2,
    rechargeTime: 2,
    shoot: (angle, getBullet) => ([getBullet(angle + (Math.random() - 0.5) * 0.08)]),
}

//rocket launcher: slow rocket, explodes and hurts everything around
export const weapon_rocket = {
    name: 'Rocket launcher',
    type: GUN_TYPE.ROCKET,
    fireRate: 1300,
    bulletAmount: 1,
    reloadBulletAmount: 1,
    maxDistance: 750,
    damage: 30,
    bulletSpeed: 0.6,
    splash: {radius: 85, damage: 18},  // explosion: full damage in the middle, half at the edge
    sound: {
        reload: './sound/gun3_recharge.mp3',
        shoot: './sound/gun3_shoot.mp3',
    },
    bulletDeadRadius: 15,
    distanceStep: 2,
    rechargeTime: 2,
    shoot: (angle, getBullet) => ([getBullet(angle)]),
}

export const WEAPONS = [
    weapon_gun1, weapon_gun2, weapon_gun3, weapon_gun4,
    weapon_sniper, weapon_machine_gun, weapon_rocket,
];
