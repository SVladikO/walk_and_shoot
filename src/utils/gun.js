import {GUN_TYPE} from './types';

//pistol
export const weapon_gun1 = {
    name: 'Pistol',
    type: GUN_TYPE.PISTOL,
    fireRate: 220, // ms between shots in auto mode
    bulletAmount: 8,
    reloadBulletAmount: 8,
    maxDistance: 1000,
    soundDistance: 350, // enemies hear the shot this far (a wall between: 3 times less)
    damage: 5,
    sound: {
        reload: `${process.env.PUBLIC_URL}/sound/gun1_recharge.mp3`,
        shoot: `${process.env.PUBLIC_URL}/sound/gun1_shoot.mp3`,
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
    soundDistance: 550, // enemies hear the shot this far (a wall between: 3 times less)
    damage: 8,
    sound: {
        reload: `${process.env.PUBLIC_URL}/sound/gun1_recharge.mp3`,
        shoot: `${process.env.PUBLIC_URL}/sound/gun2_shoot.mp3`,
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
    soundDistance: 500, // enemies hear the shot this far (a wall between: 3 times less)
    damage: 4,   // for each pellet
    sound: {
        reload: `${process.env.PUBLIC_URL}/sound/gun3_recharge.mp3`,
        shoot: `${process.env.PUBLIC_URL}/sound/gun3_shoot.mp3`,
    },
    bulletDeadRadius: 15,
    distanceStep: 2,
    rechargeTime: 2,
    // 5 pellets about 1 degree apart, each a bit off at random and a bit faster or slower:
    // a scatter of shot that widens with distance.
    shoot: (angle, getBullet) => [-2, -1, 0, 1, 2].map(step => {
        const jitter = (Math.random() - 0.5) * 0.8;   // up to 0.4 degree either way
        const pellet = getBullet(angle + (step + jitter) * Math.PI / 180);
        pellet.flyStep *= 0.88 + Math.random() * 0.24;
        return pellet;
    }),
}

//plasma
export const weapon_gun4 = {
    name: 'Plasma gun',
    type: GUN_TYPE.PLASMA,
    fireRate: 300, // ms between shots in auto mode
    bulletAmount: 12,
    reloadBulletAmount: 12,
    maxDistance: 900,
    soundDistance: 300, // enemies hear the shot this far (a wall between: 3 times less)
    damage: 10,
    freezeTime: 4000,  // a hit freezes the enemy for 4s: it can not move, turn or shoot
    bulletSpeed: 0.75, // plasma orbs fly a bit slower, so they are easy to see
    sound: {
        // no dedicated plasma sounds yet
        reload: `${process.env.PUBLIC_URL}/sound/gun1_recharge.mp3`,
        shoot: `${process.env.PUBLIC_URL}/sound/gun2_shoot.mp3`,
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
    soundDistance: 800, // enemies hear the shot this far (a wall between: 3 times less)
    damage: 33,
    bulletSpeed: 2,
    sound: {
        reload: `${process.env.PUBLIC_URL}/sound/gun3_recharge.mp3`,
        shoot: `${process.env.PUBLIC_URL}/sound/gun3_shoot.mp3`,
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
    soundDistance: 600, // enemies hear the shot this far (a wall between: 3 times less)
    damage: 22,
    sound: {
        reload: `${process.env.PUBLIC_URL}/sound/gun1_recharge.mp3`,
        shoot: `${process.env.PUBLIC_URL}/sound/gun2_shoot.mp3`,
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
    soundDistance: 700, // enemies hear the shot this far (a wall between: 3 times less)
    damage: 100,
    bulletSpeed: 0.6,
    splash: {radius: 85, damage: 18, soundDistance: 800, label: 'Rocket blast'},  // explosion: full damage in the middle, half at the edge
    sound: {
        reload: `${process.env.PUBLIC_URL}/sound/gun3_recharge.mp3`,
        shoot: `${process.env.PUBLIC_URL}/sound/gun3_shoot.mp3`,
    },
    bulletDeadRadius: 15,
    distanceStep: 2,
    rechargeTime: 2,
    shoot: (angle, getBullet) => ([getBullet(angle)]),
}

//revolver: few heavy rounds
export const weapon_revolver = {
    name: 'Revolver',
    type: GUN_TYPE.REVOLVER,
    fireRate: 400,
    bulletAmount: 6,
    reloadBulletAmount: 6,
    maxDistance: 900,
    soundDistance: 450, // enemies hear the shot this far (a wall between: 3 times less)
    damage: 8,
    sound: {
        reload: `${process.env.PUBLIC_URL}/sound/gun1_recharge.mp3`,
        shoot: `${process.env.PUBLIC_URL}/sound/gun1_shoot.mp3`,
    },
    bulletDeadRadius: 15,
    distanceStep: 2,
    rechargeTime: 2,
    shoot: (angle, getBullet) => ([getBullet(angle)]),
}

//flamethrower: short range cloud of fire
export const weapon_flamethrower = {
    name: 'Flamethrower',
    type: GUN_TYPE.FLAMETHROWER,
    fireRate: 60,
    bulletAmount: 90,
    reloadBulletAmount: 90,
    maxDistance: 260,
    soundDistance: 200, // enemies hear the shot this far (a wall between: 3 times less)
    damage: 26,
    burnTime: 1500,    // a hit sets the enemy on fire (fire + smoke) for 1.5s
    bulletSpeed: 0.8,
    sound: {
        reload: `${process.env.PUBLIC_URL}/sound/gun1_recharge.mp3`,
        shoot: `${process.env.PUBLIC_URL}/sound/gun2_shoot.mp3`,
    },
    bulletDeadRadius: 15,
    distanceStep: 2,
    rechargeTime: 2,
    shoot: (angle, getBullet) => [-1, 0, 1].map(i => getBullet(angle + i * 0.12 + (Math.random() - 0.5) * 0.1)),
}

//laser rifle: the strongest gun, instant-looking beam
export const weapon_laser = {
    name: 'Laser rifle',
    type: GUN_TYPE.LASER,
    fireRate: 450,
    bulletAmount: 8,
    reloadBulletAmount: 8,
    maxDistance: 1400,
    soundDistance: 250, // enemies hear the shot this far (a wall between: 3 times less)
    damage: 60,
    bulletSpeed: 3,
    sound: {
        reload: `${process.env.PUBLIC_URL}/sound/gun1_recharge.mp3`,
        shoot: `${process.env.PUBLIC_URL}/sound/gun2_shoot.mp3`,
    },
    bulletDeadRadius: 15,
    distanceStep: 2,
    rechargeTime: 2,
    shoot: (angle, getBullet) => ([getBullet(angle)]),
}

// Weaker copies for enemies: the same guns (same type, so they drop the real one),
// but tuned so a burst or a rocket does not kill the player at once.
export const enemy_pistol = {...weapon_gun1, damage: 2};
export const enemy_ak47 = {...weapon_gun2, damage: 3};
export const enemy_shotgun = {...weapon_gun3, damage: 2.5};
export const enemy_plasma = {...weapon_gun4, damage: 4, freezeTime: 0};
export const enemy_revolver = {...weapon_revolver, damage: 3};
export const enemy_machine_gun = {...weapon_machine_gun, damage: 2};
export const enemy_flamethrower = {...weapon_flamethrower, damage: 0.3, burnTime: 0};
export const enemy_sniper = {...weapon_sniper, damage: 9};
export const enemy_rocket = {...weapon_rocket, damage: 10, splash: {radius: 85, damage: 8, soundDistance: 800}};

/** How far a shot is heard: full distance in the open, a third through walls. */
export const WALL_SOUND_FACTOR = 1 / 3;
export const enemy_laser = {...weapon_laser, damage: 6};

export const getWeaponByType = type => WEAPONS.find(weapon => weapon.type === type);

/**
 * All 10 guns from weakest to strongest. Keys 1-9 and 0 pick them.
 * Mission level N brings gun N (see mission.data.js).
 */
export const WEAPONS = [
    weapon_gun1,          // 1 Pistol
    weapon_revolver,      // 2 Revolver
    weapon_gun2,          // 3 AK-47
    weapon_gun3,          // 4 Shotgun
    weapon_machine_gun,   // 5 Machine gun
    weapon_flamethrower,  // 6 Flamethrower
    weapon_gun4,          // 7 Plasma gun
    weapon_sniper,        // 8 Sniper rifle
    weapon_rocket,        // 9 Rocket launcher
    weapon_laser,         // 10 Laser rifle
];
