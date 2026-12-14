/**
 * Procedural sprites for the play room (top-down, desert poster style).
 *
 * Every unit is drawn in a local frame facing +X and then rotated to its aim angle.
 * All units share the same body size and hand position (UNIT), so any skin can hold
 * any gun. Each gun defines where its muzzle is (GUNS[type].muzzle) — the fire flash
 * and the bullets start exactly there.
 */
import {GUN_TYPE} from './types';
import {FONT_FAMILY} from './theme';
import {drawGrass, drawHazards, drawTrees} from './terrain-sprites';

import deadNomadSrc from '../img/unit-dead-nomad.webp';
import deadRaiderSrc from '../img/unit-dead-raider.webp';
import deadTrooperSrc from '../img/unit-dead-trooper.webp';

const OUTLINE = '#2a1a12';

export const UNIT = {
    scale: 1.45,        // every unit is drawn at the same scale
    bodyRx: 11,         // front/back half-size of the torso
    bodyRy: 15,         // shoulder half-width
    headR: 9,
    handX: 9,           // where the gun grip sits (in front of the body)
    gunY: 5,            // gun is held slightly to the right side
    shadowOffset: {x: 4, y: 7},
    ringRadius: 25,
};

// ---------------------------------------------------------------- helpers

function seeded(seed) {
    let s = seed % 2147483647;
    if (s <= 0) s += 2147483646;
    return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
}

function fillStroke(ctx, fill, lineWidth = 2, stroke = OUTLINE) {
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.lineWidth = lineWidth;
    ctx.strokeStyle = stroke;
    ctx.stroke();
}

function part(ctx, x, y, w, h, fill, r = 1.5) {
    roundRect(ctx, x, y - h / 2, w, h, Math.min(r, h / 2));
    fillStroke(ctx, fill, 1.5);
}

// ---------------------------------------------------------------- guns (in hand, top-down)
// Coordinates: x=0 is the grip (hand), barrel points to +x, y=0 is the gun axis.

const WOOD = '#b8612f';
const WOOD_DARK = '#8a4422';
const METAL = '#3b3936';
const METAL_LIGHT = '#6d6a64';

export const GUNS = {
    [GUN_TYPE.PISTOL]: {
        muzzle: 17,
        support: 2,           // second hand position (pistol: both hands on the grip)
        flashSize: 13,
        tracer: {length: 16, width: 3},
        draw(ctx) {
            part(ctx, -3, 0, 20, 6, METAL, 2);
            ctx.fillStyle = METAL_LIGHT;
            ctx.fillRect(1, -1.2, 13, 1.4);
        },
    },
    [GUN_TYPE.AK47]: {
        muzzle: 40,
        support: 22,
        flashSize: 17,
        tracer: {length: 20, width: 3},
        draw(ctx) {
            part(ctx, -17, 0, 15, 6, WOOD, 2);          // stock
            part(ctx, -3, 0, 18, 7, METAL, 1.5);        // receiver
            part(ctx, 4, 4.5, 6, 5, WOOD_DARK, 1.5);    // magazine peeking out
            part(ctx, 15, 0, 13, 6, WOOD, 2);           // handguard
            part(ctx, 28, 0, 12, 3, METAL, 1);          // barrel
            ctx.fillStyle = METAL_LIGHT;
            ctx.fillRect(0, -1.5, 12, 1.4);
        },
    },
    [GUN_TYPE.GUN]: {
        muzzle: 46,
        support: 22,
        flashSize: 22,
        tracer: {length: 9, width: 2.6},
        projectile: 'pellet',
        draw(ctx) {
            part(ctx, -19, 0, 18, 6.5, WOOD, 2.5);      // stock
            part(ctx, -2, 0, 12, 6.5, METAL, 1.5);      // action
            part(ctx, 9, 0, 37, 4.5, METAL, 1.5);       // long barrel
            part(ctx, 17, 0, 11, 7, WOOD_DARK, 2);      // pump
            ctx.fillStyle = METAL_LIGHT;
            ctx.fillRect(10, -1, 34, 1.2);
        },
    },
    [GUN_TYPE.PLASMA]: {
        muzzle: 37,
        support: 18,
        flashSize: 18,
        effect: 'plasma',
        tracer: {length: 34, width: 6.5},
        draw(ctx) {
            const pulse = 0.6 + Math.sin(performance.now() / 120) * 0.4;
            part(ctx, -12, 0, 12, 7, '#2c3a4a', 3);      // stock
            part(ctx, -2, 0, 26, 9, '#3d5266', 3);       // body
            part(ctx, 24, 0, 9, 6, '#2c3a4a', 2);        // emitter neck
            // energy cell: glowing coils
            ctx.save();
            ctx.shadowColor = '#4fd8ff';
            ctx.shadowBlur = 8 * pulse;
            ctx.fillStyle = `rgba(110, 225, 255, ${0.75 + pulse * 0.25})`;
            [3, 9, 15].forEach(cx => ctx.fillRect(cx, -3, 3, 6));
            ctx.restore();
            // emitter ring at the muzzle
            ctx.beginPath();
            ctx.arc(34, 0, 3.5, 0, Math.PI * 2);
            fillStroke(ctx, '#8ae8ff', 1.5);
        },
    },
    [GUN_TYPE.REVOLVER]: {
        muzzle: 20,
        support: 2,
        flashSize: 15,
        tracer: {length: 16, width: 3.4},
        draw(ctx) {
            part(ctx, -3, 0, 9, 7, WOOD_DARK, 2.5);      // grip
            ctx.beginPath();
            ctx.arc(7, 0, 5, 0, Math.PI * 2);            // cylinder
            fillStroke(ctx, METAL_LIGHT, 1.5);
            part(ctx, 10, 0, 11, 3.5, METAL, 1);         // barrel
        },
    },
    [GUN_TYPE.FLAMETHROWER]: {
        muzzle: 40,
        support: 20,
        flashSize: 14,
        effect: 'flame',
        projectile: 'flame',
        tracer: {length: 14, width: 9},
        draw(ctx) {
            ctx.beginPath();
            ctx.arc(-6, 8, 6, 0, Math.PI * 2);           // fuel tank on the side
            fillStroke(ctx, '#c9361f', 1.5);
            part(ctx, -12, 0, 22, 8, METAL, 3);          // body
            part(ctx, 10, 0, 26, 4, METAL_LIGHT, 1.5);   // nozzle pipe
            part(ctx, 34, 0, 6, 6, METAL, 1.5);          // nozzle
            ctx.fillStyle = '#ffb347';
            ctx.beginPath();
            ctx.arc(41, 0, 1.8 + Math.random(), 0, Math.PI * 2);   // pilot flame
            ctx.fill();
        },
    },
    [GUN_TYPE.LASER]: {
        muzzle: 46,
        support: 24,
        flashSize: 16,
        effect: 'laser',
        projectile: 'laser',
        tracer: {length: 70, width: 2.2},
        draw(ctx) {
            const pulse = 0.6 + Math.sin(performance.now() / 90) * 0.4;
            part(ctx, -16, 0, 14, 7, '#d9d4cc', 3);      // stock
            part(ctx, -3, 0, 30, 9, '#efeae2', 3);       // white body
            part(ctx, 26, 0, 18, 5, '#3b3936', 2);       // emitter
            ctx.save();
            ctx.shadowColor = '#ff3b3b';
            ctx.shadowBlur = 8 * pulse;
            ctx.fillStyle = `rgba(255, 70, 70, ${0.7 + pulse * 0.3})`;
            ctx.fillRect(2, -1.5, 20, 3);                // power line
            ctx.beginPath();
            ctx.arc(45, 0, 2.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        },
    },
    [GUN_TYPE.SNIPER]: {
        muzzle: 56,
        support: 26,
        flashSize: 16,
        tracer: {length: 34, width: 2.2},
        draw(ctx) {
            part(ctx, -20, 0, 18, 6, WOOD_DARK, 2.5);    // stock
            part(ctx, -3, 0, 22, 6, '#4a5a3a', 2);       // body
            part(ctx, 18, 0, 38, 3, METAL, 1);           // long thin barrel
            part(ctx, 52, 0, 5, 4.5, METAL, 1);          // muzzle brake
            part(ctx, 0, 0, 18, 4, '#1f1d1b', 2);        // scope on top
            ctx.beginPath();
            ctx.arc(17, 0, 2.5, 0, Math.PI * 2);
            fillStroke(ctx, '#6fc3df', 1);               // scope lens
        },
    },
    [GUN_TYPE.MACHINE_GUN]: {
        muzzle: 48,
        support: 26,
        flashSize: 20,
        tracer: {length: 20, width: 3.2},
        draw(ctx) {
            part(ctx, -18, 0, 16, 7, METAL, 2);          // stock
            part(ctx, -3, 0, 24, 9, '#4d4a45', 2);       // receiver
            part(ctx, 3, 8, 12, 8, '#5b6b3a', 2);        // ammo box on the side
            part(ctx, 21, 0, 20, 6, METAL, 2);           // barrel jacket
            ctx.fillStyle = '#1f1d1b';
            [24, 28, 32, 36].forEach(x => ctx.fillRect(x, -1.5, 2, 3));   // cooling holes
            part(ctx, 41, 0, 7, 3.5, METAL, 1);          // barrel end
        },
    },
    [GUN_TYPE.ROCKET]: {
        muzzle: 42,
        support: 22,
        flashSize: 26,
        tracer: {length: 22, width: 5},
        projectile: 'rocket',
        draw(ctx) {
            part(ctx, -24, 0, 66, 10, '#5b6b3a', 4);     // launch tube
            part(ctx, -26, 0, 6, 12, '#3f4a28', 2);      // back cap
            part(ctx, 36, 0, 7, 12, '#3f4a28', 2);       // front cap
            part(ctx, 4, 0, 10, 12, '#3f4a28', 2);       // grip block
            ctx.fillStyle = '#e0332b';
            ctx.fillRect(24, -5, 3, 10);                 // warning stripe
        },
    },
};

export function getGunSprite(weapon) {
    return GUNS[weapon.type] || GUNS[GUN_TYPE.PISTOL];
}

/** Muzzle position in the unit's local (unrotated) frame. */
export function getMuzzleLocal(weapon) {
    return {x: (UNIT.handX + getGunSprite(weapon).muzzle) * UNIT.scale, y: UNIT.gunY * UNIT.scale};
}

// ---------------------------------------------------------------- skins

export const SKINS = {
    // Player: white helmet, teal scarf.
    nomad: {
        body: '#e8dcc2',
        sleeve: '#d9cbb0',
        drawBack(ctx, t) {
            // Scarf tails flapping behind.
            const wave = Math.sin(t / 140) * 3;
            ctx.lineCap = 'round';
            [[-5, 0], [3, 4]].forEach(([dy, phase], i) => {
                ctx.beginPath();
                ctx.moveTo(-6, dy);
                ctx.quadraticCurveTo(-20, dy - 8 + wave + phase, -34 + i * 4, dy - 4 - wave);
                ctx.lineWidth = 7;
                ctx.strokeStyle = OUTLINE;
                ctx.stroke();
                ctx.lineWidth = 4.5;
                ctx.strokeStyle = '#1f8ea0';
                ctx.stroke();
            });
        },
        drawHead(ctx) {
            ctx.beginPath();
            ctx.ellipse(-1, 0, 8, 11, 0, 0, Math.PI * 2);   // scarf around neck
            fillStroke(ctx, '#1f8ea0');
            ctx.beginPath();
            ctx.arc(0, 0, UNIT.headR, 0, Math.PI * 2);       // helmet
            fillStroke(ctx, '#f1e8d6');
            ctx.beginPath();
            ctx.arc(-2, -2, 4, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(255,255,255,0.7)';
            ctx.fill();
        },
    },
    // Enemy: red hood and cape.
    raider: {
        body: '#e5d6bc',
        sleeve: '#d8c6a6',
        drawBack(ctx, t) {
            const wave = Math.sin(t / 160) * 2.5;
            ctx.beginPath();
            ctx.moveTo(-2, -15);
            ctx.quadraticCurveTo(-22, -14 + wave, -30, -6 + wave);
            ctx.lineTo(-27, 10 - wave);
            ctx.quadraticCurveTo(-18, 16, -2, 15);
            ctx.closePath();
            fillStroke(ctx, '#c9361f');
        },
        drawHead(ctx) {
            ctx.beginPath();
            ctx.moveTo(-17, 0);                              // hood point
            ctx.quadraticCurveTo(-10, -11, 2, -10);
            ctx.quadraticCurveTo(11, 0, 2, 10);
            ctx.quadraticCurveTo(-10, 11, -17, 0);
            fillStroke(ctx, '#d43e26');
            ctx.beginPath();
            ctx.ellipse(4, 0, 4, 6, 0, -Math.PI / 2, Math.PI / 2);
            ctx.fillStyle = '#3a1810';
            ctx.fill();
        },
    },
    // Enemy: heavy armour with shoulder pads.
    trooper: {
        body: '#6b4a36',
        sleeve: '#5c3f2d',
        drawBack(ctx) {
            [-1, 1].forEach(side => {
                roundRect(ctx, -9, side * 13 - 5, 16, 10, 3);
                fillStroke(ctx, '#c8743c');
            });
        },
        drawHead(ctx) {
            ctx.beginPath();
            ctx.arc(0, 0, UNIT.headR, 0, Math.PI * 2);
            fillStroke(ctx, '#e6d8bf');
            ctx.beginPath();
            ctx.arc(0, 0, UNIT.headR - 2, -1.1, 1.1);
            ctx.lineWidth = 4;
            ctx.strokeStyle = '#2b1d16';
            ctx.stroke();
        },
    },
};

// Gang member: dark suit, red tie, fedora.
SKINS.gangster = {
    body: '#34302f',
    sleeve: '#2a2726',
    drawBack(ctx) {
        ctx.beginPath();
        ctx.moveTo(4, -2);
        ctx.lineTo(13, 0);
        ctx.lineTo(4, 2);
        ctx.closePath();
        fillStroke(ctx, '#c9361f', 1);
    },
    drawHead(ctx) {
        ctx.beginPath();
        ctx.arc(0, 0, UNIT.headR + 3.5, 0, Math.PI * 2);   // hat brim
        fillStroke(ctx, '#4a4340');
        ctx.beginPath();
        ctx.arc(0, 0, UNIT.headR - 1.5, 0, Math.PI * 2);   // crown
        fillStroke(ctx, '#3b3533');
        ctx.beginPath();
        ctx.arc(0, 0, UNIT.headR - 1.5, 0, Math.PI * 2);   // band
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#c9361f';
        ctx.stroke();
    },
};

export const ENEMY_SKINS = ['raider', 'trooper'];

// ---------------------------------------------------------------- mission outfits
// Each mission dresses everyone for its land: SKINS[`${skin}_${theme}`]. The desert uses the base skins.

const capeBack = color => (ctx, t) => {
    const wave = Math.sin(t / 160) * 2.5;
    ctx.beginPath();
    ctx.moveTo(-2, -15);
    ctx.quadraticCurveTo(-22, -14 + wave, -30, -6 + wave);
    ctx.lineTo(-27, 10 - wave);
    ctx.quadraticCurveTo(-18, 16, -2, 15);
    ctx.closePath();
    fillStroke(ctx, color);
};

const scarfBack = color => (ctx, t) => {
    const wave = Math.sin(t / 140) * 3;
    ctx.lineCap = 'round';
    [[-5, 0], [3, 4]].forEach(([dy, phase], i) => {
        ctx.beginPath();
        ctx.moveTo(-6, dy);
        ctx.quadraticCurveTo(-20, dy - 8 + wave + phase, -34 + i * 4, dy - 4 - wave);
        ctx.lineWidth = 7;
        ctx.strokeStyle = OUTLINE;
        ctx.stroke();
        ctx.lineWidth = 4.5;
        ctx.strokeStyle = color;
        ctx.stroke();
    });
};

const padsBack = color => ctx => {
    [-1, 1].forEach(side => {
        roundRect(ctx, -9, side * 13 - 5, 16, 10, 3);
        fillStroke(ctx, color);
    });
};

/** Round helmet with a visor band. */
const helmetHead = (shell, visor) => ctx => {
    ctx.beginPath();
    ctx.arc(0, 0, UNIT.headR, 0, Math.PI * 2);
    fillStroke(ctx, shell);
    ctx.beginPath();
    ctx.arc(0, 0, UNIT.headR - 2, -1.1, 1.1);
    ctx.lineWidth = 4;
    ctx.strokeStyle = visor;
    ctx.stroke();
};

/** Fur hood around the face (snow parka). */
const furHoodHead = (fur, face) => ctx => {
    ctx.beginPath();
    ctx.arc(0, 0, UNIT.headR + 3, 0, Math.PI * 2);
    fillStroke(ctx, fur);
    for (let i = 0; i < 10; i++) {   // fur tufts around the rim
        const a = i / 10 * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * (UNIT.headR + 2.5), Math.sin(a) * (UNIT.headR + 2.5), 2.2, 0, Math.PI * 2);
        ctx.fillStyle = fur;
        ctx.fill();
    }
    ctx.beginPath();
    ctx.ellipse(2, 0, UNIT.headR - 3, UNIT.headR - 2, 0, 0, Math.PI * 2);
    fillStroke(ctx, face, 1.5);
};

/** Hat with a wide brim (jungle boonie). */
const brimHatHead = (brim, crown, band) => ctx => {
    ctx.beginPath();
    ctx.arc(0, 0, UNIT.headR + 4.5, 0, Math.PI * 2);
    fillStroke(ctx, brim);
    ctx.beginPath();
    ctx.arc(0, 0, UNIT.headR - 1, 0, Math.PI * 2);
    fillStroke(ctx, crown);
    if (band) {
        ctx.beginPath();
        ctx.arc(0, 0, UNIT.headR - 1, 0, Math.PI * 2);
        ctx.lineWidth = 2;
        ctx.strokeStyle = band;
        ctx.stroke();
    }
};

/** Hood that comes to a point at the back. */
const hoodHead = (hood, face) => ctx => {
    ctx.beginPath();
    ctx.moveTo(-17, 0);
    ctx.quadraticCurveTo(-10, -11, 2, -10);
    ctx.quadraticCurveTo(11, 0, 2, 10);
    ctx.quadraticCurveTo(-10, 11, -17, 0);
    fillStroke(ctx, hood);
    ctx.beginPath();
    ctx.ellipse(4, 0, 4, 6, 0, -Math.PI / 2, Math.PI / 2);
    ctx.fillStyle = face;
    ctx.fill();
};

/** Leafy ghillie cape: a cape with leaves stuck on it. */
const leafCapeBack = (cape, leaf) => (ctx, t) => {
    capeBack(cape)(ctx, t);
    [[-10, -9], [-18, -3], [-24, 4], [-12, 6], [-20, 10], [-6, 0]].forEach(([lx, ly], i) => {
        ctx.beginPath();
        ctx.ellipse(lx, ly, 4, 2, i * 0.9, 0, Math.PI * 2);
        ctx.fillStyle = i % 2 ? leaf : cape;
        ctx.fill();
        ctx.lineWidth = 0.8;
        ctx.strokeStyle = OUTLINE;
        ctx.stroke();
    });
};

/** Fur hat with ear flaps (ushanka). */
const ushankaHead = (fur, top) => ctx => {
    [-1, 1].forEach(side => {
        ctx.beginPath();
        ctx.ellipse(-2, side * (UNIT.headR + 1), 6, 3.5, 0, 0, Math.PI * 2);
        fillStroke(ctx, fur, 1.5);
    });
    ctx.beginPath();
    ctx.arc(0, 0, UNIT.headR + 1.5, 0, Math.PI * 2);
    fillStroke(ctx, fur);
    ctx.beginPath();
    ctx.arc(-1, 0, UNIT.headR - 3, 0, Math.PI * 2);
    fillStroke(ctx, top, 1.5);
};

/** Beret tilted to one side. */
const beretHead = (beret, badge) => ctx => {
    ctx.beginPath();
    ctx.arc(0, 0, UNIT.headR, 0, Math.PI * 2);
    fillStroke(ctx, '#c98d62');
    ctx.beginPath();
    ctx.ellipse(-2, -2, UNIT.headR, UNIT.headR - 1.5, -0.4, 0, Math.PI * 2);
    fillStroke(ctx, beret);
    ctx.beginPath();
    ctx.arc(3, -5, 2, 0, Math.PI * 2);
    ctx.fillStyle = badge;
    ctx.fill();
};

Object.assign(SKINS, {
    // Frozen North: parkas, fur hoods, ushankas, snow camo.
    nomad_snow: {
        body: '#eef2f5', sleeve: '#dfe6ec',
        drawBack: scarfBack('#e0782b'),
        drawHead: furHoodHead('#c9b393', '#e9eef2'),
    },
    gangster_snow: {
        body: '#2f3846', sleeve: '#262e3a',
        drawBack: scarfBack('#8a93a0'),
        drawHead: ushankaHead('#6b4a2f', '#3d434d'),
    },
    raider_snow: {
        body: '#e3e9ef', sleeve: '#d3dbe3',
        drawBack: capeBack('#f2f6fa'),
        drawHead: hoodHead('#eef3f8', '#2b3440'),
    },
    trooper_snow: {
        body: '#4d5d6e', sleeve: '#43515f',
        drawBack: padsBack('#a9bdd0'),
        drawHead: helmetHead('#f1f4f7', '#22303e'),
    },
    // Jungle: olive and camo, boonie hats, berets, leafy capes.
    nomad_jungle: {
        body: '#7a8a43', sleeve: '#6b7a39',
        drawBack: scarfBack('#c9361f'),
        drawHead: brimHatHead('#b4a36a', '#9c8c55', '#5d6b2e'),
    },
    gangster_jungle: {
        body: '#4b5a2e', sleeve: '#404d27',
        drawBack: ctx => {   // ammo belt across the chest
            ctx.beginPath();
            ctx.moveTo(-8, -12);
            ctx.lineTo(8, 12);
            ctx.lineWidth = 4;
            ctx.strokeStyle = '#7a5a2a';
            ctx.stroke();
        },
        drawHead: beretHead('#a8231d', '#f3d21e'),
    },
    raider_jungle: {
        body: '#55703a', sleeve: '#4a6332',
        drawBack: leafCapeBack('#3f6b2a', '#6f9a3c'),
        drawHead: hoodHead('#4c7a30', '#1d2a12'),
    },
    trooper_jungle: {
        body: '#3e4a2a', sleeve: '#354024',
        drawBack: padsBack('#8c7a4a'),
        drawHead: helmetHead('#56653a', '#1d2412'),
    },
});

/** The skin a unit wears in this mission's land (theme), or the base skin. */
export function themedSkin(skin, theme) {
    return SKINS[`${skin}_${theme}`] ? `${skin}_${theme}` : skin;
}

// ---------------------------------------------------------------- unit

function drawArm(ctx, fromX, fromY, toX, toY, color) {
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(fromX, fromY);
    ctx.lineTo(toX, toY);
    ctx.lineWidth = 7.5;
    ctx.strokeStyle = OUTLINE;
    ctx.stroke();
    ctx.lineWidth = 5;
    ctx.strokeStyle = color;
    ctx.stroke();
}

function drawHand(ctx, x, y) {
    ctx.beginPath();
    ctx.arc(x, y, 3.2, 0, Math.PI * 2);
    fillStroke(ctx, '#c98d62', 1.5);
}

export function drawShadow(ctx, x, y) {
    ctx.beginPath();
    ctx.ellipse(x + UNIT.shadowOffset.x * UNIT.scale, y + UNIT.shadowOffset.y * UNIT.scale,
        19 * UNIT.scale, 13 * UNIT.scale, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(90, 40, 10, 0.28)';
    ctx.fill();
}

export function drawSelectionRing(ctx, x, y) {
    ctx.beginPath();
    const r = UNIT.ringRadius * UNIT.scale;
    ctx.ellipse(x, y + 4, r, r * 0.8, 0, 0, Math.PI * 2);
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(31, 142, 160, 0.9)';
    ctx.stroke();
}

/**
 * Draw a living unit.
 * @param ctx
 * @param {{x:number,y:number,angle:number,skin:string,weapon:object,showFireFromGunImage:number}} unit
 */
export function drawUnit(ctx, unit) {
    const skin = SKINS[unit.skin] || SKINS.raider;
    const gun = getGunSprite(unit.weapon);
    const t = performance.now();

    ctx.save();
    ctx.translate(unit.x, unit.y);
    ctx.rotate(unit.angle);
    ctx.scale(UNIT.scale, UNIT.scale);

    skin.drawBack(ctx, t);

    // Torso
    ctx.beginPath();
    ctx.ellipse(-2, 0, UNIT.bodyRx, UNIT.bodyRy, 0, 0, Math.PI * 2);
    fillStroke(ctx, skin.body);

    if (unit.isUnarmed) {
        // No gun: arms hang at the sides.
        drawArm(ctx, 0, 12, 6, 17, skin.sleeve);
        drawArm(ctx, 0, -12, 6, -17, skin.sleeve);
        drawHand(ctx, 6, 17);
        drawHand(ctx, 6, -17);
        skin.drawHead(ctx);
        ctx.restore();
        return;
    }

    // Arms under the gun, hands on top of it.
    // A calm enemy keeps the gun lowered: turned to the side instead of pointing forward.
    const gunTilt = unit.weaponLowered ? 0.75 : 0;
    const gripX = UNIT.handX, gripY = UNIT.gunY;
    const supportX = UNIT.handX + Math.cos(gunTilt) * gun.support;
    const supportY = UNIT.gunY - 1 + Math.sin(gunTilt) * gun.support;
    drawArm(ctx, 0, 12, gripX, gripY + 1, skin.sleeve);
    drawArm(ctx, 0, -12, supportX, supportY, skin.sleeve);

    ctx.save();
    ctx.translate(UNIT.handX, UNIT.gunY);
    ctx.rotate(gunTilt);
    gun.draw(ctx);
    ctx.restore();

    drawHand(ctx, gripX, gripY + 1);
    drawHand(ctx, supportX, supportY);

    skin.drawHead(ctx);

    if (unit.showFireFromGunImage > 0) {
        // local (unscaled) muzzle position: end of the barrel
        drawMuzzleFlash(ctx, UNIT.handX + gun.muzzle, UNIT.gunY, gun.flashSize, getEffect(unit.weapon));
    }

    ctx.restore();
}

// Personalized dead-unit images (cut from the 2.png art sheet), preloaded on startup.
// All three share one source scale, so DEAD_IMAGE_SCALE keeps their relative sizes.
const DEAD_IMAGE_SCALE = 0.3;
const deadImages = Object.fromEntries(
    Object.entries({nomad: deadNomadSrc, raider: deadRaiderSrc, trooper: deadTrooperSrc}).map(([skin, src]) => {
        const img = new Image();
        img.src = src;
        return [skin, img];
    })
);

export function drawDeadUnit(ctx, unit) {
    const img = deadImages[unit.skin];
    if (img && img.complete && img.naturalWidth) {
        const w = img.naturalWidth * DEAD_IMAGE_SCALE;
        const h = img.naturalHeight * DEAD_IMAGE_SCALE;
        ctx.save();
        ctx.translate(unit.x, unit.y);
        // Fall away from where the unit was aiming.
        if (Math.cos(unit.angle) < 0) {
            ctx.scale(-1, 1);
        }
        ctx.drawImage(img, -w / 2, -h / 2, w, h);
        ctx.restore();
        return;
    }
    drawDeadUnitFallback(ctx, unit);
}

/** Procedural body, used only if the image has not loaded yet. */
function drawDeadUnitFallback(ctx, unit) {
    const skin = SKINS[unit.skin] || SKINS.raider;
    ctx.save();
    ctx.translate(unit.x, unit.y);
    ctx.rotate(unit.angle + Math.PI);   // fell backwards
    ctx.scale(UNIT.scale, UNIT.scale);

    ctx.beginPath();
    ctx.ellipse(2, 3, 20, 14, 0.3, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(110, 30, 20, 0.35)';
    ctx.fill();

    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.ellipse(-2, 0, UNIT.bodyRy, UNIT.bodyRx, 0, 0, Math.PI * 2);
    fillStroke(ctx, skin.body);
    drawArm(ctx, 0, 10, 12, 18, skin.sleeve);
    drawArm(ctx, 0, -10, 10, -19, skin.sleeve);
    ctx.translate(12, 0);
    skin.drawHead(ctx);
    ctx.restore();
}

const EFFECTS = {
    flame: {
        glow: ['rgba(255, 240, 180, 0.9)', 'rgba(255, 150, 40, 0.7)', 'rgba(220, 60, 10, 0)'],
        core: '#ffd27a',
        trail: ['rgba(220, 60, 10, 0)', 'rgba(255, 140, 40, 0.7)', 'rgba(255, 230, 150, 0.95)'],
        head: '#fff1c2',
    },
    laser: {
        glow: ['rgba(255, 230, 230, 0.95)', 'rgba(255, 60, 60, 0.7)', 'rgba(200, 0, 0, 0)'],
        core: '#ffdede',
        trail: ['rgba(255, 30, 30, 0)', 'rgba(255, 60, 60, 0.8)', 'rgba(255, 220, 220, 1)'],
        head: '#ffffff',
    },
    fire: {
        glow: ['rgba(255, 250, 220, 0.95)', 'rgba(255, 210, 110, 0.7)', 'rgba(255, 150, 50, 0)'],
        core: '#fff4cc',
        trail: ['rgba(255, 170, 60, 0)', 'rgba(255, 200, 110, 0.75)', 'rgba(255, 250, 225, 1)'],
        head: '#fffbea',
    },
    plasma: {
        glow: ['rgba(230, 250, 255, 0.95)', 'rgba(90, 200, 255, 0.75)', 'rgba(30, 90, 255, 0)'],
        core: '#dff8ff',
        trail: ['rgba(40, 110, 255, 0)', 'rgba(70, 180, 255, 0.6)', 'rgba(190, 240, 255, 0.95)'],
        head: '#f2fdff',
    },
};

function getEffect(weapon) {
    return EFFECTS[getGunSprite(weapon).effect] || EFFECTS.fire;
}

export function drawMuzzleFlash(ctx, x, y, size, effect = EFFECTS.fire) {
    ctx.save();
    ctx.translate(x, y);
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, size);
    glow.addColorStop(0, effect.glow[0]);
    glow.addColorStop(0.4, effect.glow[1]);
    glow.addColorStop(1, effect.glow[2]);
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(size * 0.4, 0, size, 0, Math.PI * 2);
    ctx.fill();

    // Star spikes, the long one points forward.
    const spikes = 8;
    ctx.beginPath();
    for (let i = 0; i < spikes * 2; i++) {
        const a = (i / (spikes * 2)) * Math.PI * 2;
        const forward = Math.max(0, Math.cos(a));
        const r = i % 2 === 0 ? size * (0.55 + forward * 0.9) * (0.8 + Math.random() * 0.4) : size * 0.22;
        ctx.lineTo(Math.cos(a) * r + size * 0.2, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fillStyle = effect.core;
    ctx.fill();
    ctx.restore();
}

/** Blue plasma orb with a fading trail and a flickering halo. */
function drawPlasmaBolt(ctx, len, w, effect) {
    const trail = ctx.createLinearGradient(-len, 0, 0, 0);
    trail.addColorStop(0, effect.trail[0]);
    trail.addColorStop(0.6, effect.trail[1]);
    trail.addColorStop(1, effect.trail[2]);
    ctx.fillStyle = trail;
    ctx.beginPath();
    ctx.moveTo(-len, 0);
    ctx.quadraticCurveTo(-len * 0.4, -w, 0, -w * 0.8);
    ctx.lineTo(0, w * 0.8);
    ctx.quadraticCurveTo(-len * 0.4, w, -len, 0);
    ctx.fill();

    const r = w * (1.9 + Math.random() * 0.4);
    const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    halo.addColorStop(0, 'rgba(255, 255, 255, 1)');
    halo.addColorStop(0.35, 'rgba(120, 220, 255, 0.95)');
    halo.addColorStop(0.7, 'rgba(40, 130, 255, 0.45)');
    halo.addColorStop(1, 'rgba(30, 80, 255, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(0, 0, w * 0.7, 0, Math.PI * 2);
    ctx.fillStyle = effect.head;
    ctx.fill();
}

/** Puff of fire: flickers, a bit different every frame. */
function drawFlame(ctx, w) {
    const r = w * (0.8 + Math.random() * 0.6);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    g.addColorStop(0, 'rgba(255, 245, 200, 0.95)');
    g.addColorStop(0.45, 'rgba(255, 150, 40, 0.75)');
    g.addColorStop(1, 'rgba(200, 50, 10, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(-r * 0.3, (Math.random() - 0.5) * 3, r, 0, Math.PI * 2);
    ctx.fill();
}

/** Long red beam with a white core. */
function drawLaser(ctx, len, w) {
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(255, 40, 40, 0.35)';
    ctx.lineWidth = w * 4;
    ctx.beginPath();
    ctx.moveTo(-len, 0);
    ctx.lineTo(0, 0);
    ctx.stroke();
    ctx.strokeStyle = '#ff3b3b';
    ctx.lineWidth = w * 1.6;
    ctx.stroke();
    ctx.strokeStyle = '#fff2f2';
    ctx.lineWidth = w * 0.6;
    ctx.stroke();
}

/** Rocket with a flickering flame. */
function drawRocket(ctx, len, w) {
    const flame = len * (0.6 + Math.random() * 0.4);
    const fire = ctx.createLinearGradient(-len - flame, 0, -len, 0);
    fire.addColorStop(0, 'rgba(255, 150, 50, 0)');
    fire.addColorStop(1, 'rgba(255, 240, 180, 1)');
    ctx.fillStyle = fire;
    ctx.beginPath();
    ctx.moveTo(-len - flame, 0);
    ctx.lineTo(-len, -w * 0.7);
    ctx.lineTo(-len, w * 0.7);
    ctx.closePath();
    ctx.fill();

    roundRect(ctx, -len, -w / 2, len, w, w / 2);
    fillStroke(ctx, '#5b6b3a', 1.5);
    ctx.beginPath();
    ctx.moveTo(0, -w / 2);
    ctx.lineTo(w, 0);
    ctx.lineTo(0, w / 2);
    ctx.closePath();
    fillStroke(ctx, '#e0332b', 1.5);
    [-1, 1].forEach(side => {
        ctx.beginPath();
        ctx.moveTo(-len, side * w / 2);
        ctx.lineTo(-len - 4, side * w * 1.1);
        ctx.lineTo(-len + 5, side * w / 2);
        fillStroke(ctx, '#3f4a28', 1);
    });
}

/**
 * Explosion: a growing fire ball that fades away. progress 0..1.
 */
export function drawExplosion(ctx, x, y, radius, progress) {
    progress = Math.max(0, Math.min(1, progress));
    ctx.save();
    const r = radius * (0.4 + progress * 0.6);
    const glow = ctx.createRadialGradient(x, y, 0, x, y, r);
    glow.addColorStop(0, `rgba(255, 250, 220, ${1 - progress})`);
    glow.addColorStop(0.4, `rgba(255, 180, 60, ${0.9 * (1 - progress)})`);
    glow.addColorStop(1, 'rgba(200, 60, 20, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y, radius * (0.6 + progress * 0.5), 0, Math.PI * 2);
    ctx.lineWidth = 3 * (1 - progress);
    ctx.strokeStyle = `rgba(255, 240, 200, ${0.8 * (1 - progress)})`;
    ctx.stroke();
    ctx.restore();
}

export const BLAST_TIME = 1600;   // ms an explosion stays on screen (the smoke is the last to go)

/**
 * Particles of one explosion, made once when it goes off: sparks, debris and smoke puffs,
 * each with a direction and speed. drawBlast() works out where they are from the time alone.
 */
export function createBlast(x, y, radius) {
    const r = Math.max(radius, 45);   // small blasts (grenade) still look like a proper explosion
    const random = (min, max) => min + Math.random() * (max - min);
    const around = n => Array.from({length: n}, () => random(0, Math.PI * 2));
    return {
        x, y, radius: r,
        startedAt: performance.now(),
        sparks: around(16).map(angle => ({angle, speed: random(r * 5, r * 11), life: random(0.25, 0.5)})),
        debris: around(12).map(angle => ({
            angle, speed: random(r * 1.5, r * 4), life: random(0.6, 1), size: random(2, 4.5),
            spin: random(-12, 12), lift: random(10, 28), color: Math.random() < 0.5 ? '#4a3427' : '#7a5a43',
        })),
        smoke: around(8).map(angle => ({
            angle, speed: random(r * 0.25, r * 0.7), delay: random(0, 0.15), size: random(0.5, 0.9),
            shade: Math.round(random(70, 110)),
        })),
    };
}

/** Distance flown after t seconds by a particle that starts at `speed` and slows down (drag k). */
const flown = (speed, t, k = 4) => speed * (1 - Math.exp(-k * t)) / k;

/** One explosion at `now`: flash, fireball, shockwave, sparks, flying debris, then drifting smoke. */
export function drawBlast(ctx, blast, now) {
    const t = (now - blast.startedAt) / 1000;
    const {x, y, radius: r} = blast;
    ctx.save();

    // white flash
    if (t < 0.12) {
        ctx.globalAlpha = 1 - t / 0.12;
        ctx.fillStyle = '#fffbe8';
        ctx.beginPath();
        ctx.arc(x, y, r * 1.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
    }

    // fireball
    if (t < 0.5) drawExplosion(ctx, x, y, r * 1.1, t / 0.5);

    // shockwave ring
    if (t < 0.35) {
        const p = t / 0.35;
        ctx.beginPath();
        ctx.arc(x, y, r * (0.5 + p * 1.9), 0, Math.PI * 2);
        ctx.lineWidth = 5 * (1 - p) + 1;
        ctx.strokeStyle = `rgba(255, 245, 220, ${0.7 * (1 - p)})`;
        ctx.stroke();
    }

    // sparks: short hot streaks
    ctx.lineCap = 'round';
    blast.sparks.forEach(({angle, speed, life}) => {
        if (t > life) return;
        const p = t / life;
        const d = flown(speed, t, 6);
        const tail = Math.min(d, speed * 0.03);
        ctx.strokeStyle = `rgba(255, ${Math.round(220 - 120 * p)}, 80, ${1 - p})`;
        ctx.lineWidth = 2 * (1 - p) + 0.5;
        ctx.beginPath();
        ctx.moveTo(x + Math.cos(angle) * (d - tail), y + Math.sin(angle) * (d - tail));
        ctx.lineTo(x + Math.cos(angle) * d, y + Math.sin(angle) * d);
        ctx.stroke();
    });

    // debris: dark chunks thrown up and out, spinning, falling back down
    blast.debris.forEach(({angle, speed, life, size, spin, lift, color}) => {
        if (t > life) return;
        const p = t / life;
        const d = flown(speed, t, 3);
        const height = Math.sin(p * Math.PI) * lift;
        ctx.save();
        ctx.globalAlpha = p > 0.8 ? (1 - p) / 0.2 : 1;
        ctx.translate(x + Math.cos(angle) * d, y + Math.sin(angle) * d - height);
        ctx.rotate(spin * t);
        ctx.fillStyle = color;
        ctx.fillRect(-size / 2, -size / 2, size, size * 0.7);
        ctx.restore();
    });

    // smoke: grey puffs drifting out and up, growing and fading
    blast.smoke.forEach(({angle, speed, delay, size, shade}) => {
        const st = t - 0.08 - delay;
        if (st < 0) return;
        const p = st / (BLAST_TIME / 1000 - 0.25);
        if (p >= 1) return;
        const d = flown(speed, st, 1.5);
        const px = x + Math.cos(angle) * d;
        const py = y + Math.sin(angle) * d - st * 14;   // smoke rises
        const pr = r * size * (0.45 + p * 0.8);
        const g = ctx.createRadialGradient(px, py, 0, px, py, pr);
        const alpha = 0.55 * (1 - p) * Math.min(1, st / 0.15);
        g.addColorStop(0, `rgba(${shade}, ${shade - 6}, ${shade - 12}, ${alpha})`);
        g.addColorStop(1, `rgba(${shade}, ${shade - 6}, ${shade - 12}, 0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(px, py, pr, 0, Math.PI * 2);
        ctx.fill();
    });
    ctx.restore();
}

/**
 * A gun lying on the ground (dropped by a killed gangster), with a ring when it can be taken.
 */
export function drawDroppedGun(ctx, weapon, x, y, angle, inReach, now) {
    const sprite = getGunSprite(weapon);
    ctx.save();
    ctx.translate(x, y);
    const pulse = 0.5 + Math.sin(now / 250) * 0.5;
    ctx.beginPath();
    ctx.ellipse(0, 4, 34, 16, 0, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255, 246, 220, ${0.18 + pulse * 0.12})`;
    ctx.fill();
    if (inReach) {
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = `rgba(255, 246, 220, ${0.5 + pulse * 0.4})`;
        ctx.stroke();
    }
    ctx.rotate(angle);
    ctx.scale(1.3, 1.3);
    ctx.translate(-sprite.muzzle / 2, 0);
    sprite.draw(ctx);
    ctx.restore();
}

const SOUND_COLOR = '47, 155, 224';

/** Ring that runs out from a shot to the distance where it can be heard. progress 0..1 */
export function drawSoundWave(ctx, x, y, radius, progress) {
    if (!radius) return;
    // A wave made during this frame starts a few ms "in the future": keep progress in 0..1.
    progress = Math.max(0, Math.min(1, progress));
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, radius * Math.min(1, progress * 1.3), 0, Math.PI * 2);
    ctx.lineWidth = 3;
    ctx.strokeStyle = `rgba(${SOUND_COLOR}, ${0.55 * (1 - progress)})`;
    ctx.stroke();
    ctx.restore();
}

/** Scorch mark left on the ground (static layer). */
export function drawScorch(ctx, x, y, radius) {
    ctx.save();
    const g = ctx.createRadialGradient(x, y, 0, x, y, radius * 0.7);
    g.addColorStop(0, 'rgba(40, 20, 10, 0.45)');
    g.addColorStop(1, 'rgba(40, 20, 10, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, radius * 0.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
}

/**
 * How far the current gun shoots and how far it is heard:
 *  - range: a faint dashed circle plus a bright arc and a dashed line in the aim direction;
 *  - sound: a blue circle (heard in the open) and a fainter one at a third (heard through walls).
 */
export function drawWeaponRange(ctx, x, y, angle, weapon) {
    const range = weapon.maxDistance;
    ctx.save();

    if (weapon.soundDistance) {
        ctx.setLineDash([2, 6]);
        ctx.lineWidth = 2;
        ctx.strokeStyle = `rgba(${SOUND_COLOR}, 0.5)`;
        ctx.beginPath();
        ctx.arc(x, y, weapon.soundDistance, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = `rgba(${SOUND_COLOR}, 0.28)`;
        ctx.beginPath();
        ctx.arc(x, y, weapon.soundDistance / 3, 0, Math.PI * 2);
        ctx.stroke();
    }

    ctx.setLineDash([6, 10]);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = 'rgba(42, 26, 18, 0.22)';
    ctx.beginPath();
    ctx.arc(x, y, range, 0, Math.PI * 2);
    ctx.stroke();

    ctx.setLineDash([3, 9]);
    ctx.strokeStyle = 'rgba(255, 246, 220, 0.55)';
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(angle) * 40, y + Math.sin(angle) * 40);
    ctx.lineTo(x + Math.cos(angle) * range, y + Math.sin(angle) * range);
    ctx.stroke();

    ctx.setLineDash([]);
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(224, 51, 43, 0.75)';
    const arc = Math.min(0.35, 60 / range);
    ctx.beginPath();
    ctx.arc(x, y, range, angle - arc, angle + arc);
    ctx.stroke();

    ctx.restore();
}

export function drawTracer(ctx, x, y, angle, weapon, scale = 1) {
    const sprite = getGunSprite(weapon);
    const effect = getEffect(weapon);
    const len = sprite.tracer.length * scale;
    const w = sprite.tracer.width * scale;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    if (sprite.effect === 'plasma') {
        drawPlasmaBolt(ctx, len, w, effect);
        ctx.restore();
        return;
    }

    if (sprite.projectile === 'rocket') {
        drawRocket(ctx, len, w);
        ctx.restore();
        return;
    }

    if (sprite.projectile === 'flame') {
        drawFlame(ctx, w);
        ctx.restore();
        return;
    }

    if (sprite.projectile === 'laser') {
        drawLaser(ctx, len, w);
        ctx.restore();
        return;
    }

    if (sprite.projectile === 'pellet') {
        // shotgun: a small lead ball with a short streak, each pellet on its own
        ctx.strokeStyle = effect.trail[1];
        ctx.lineWidth = w * 0.9;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-len, 0);
        ctx.lineTo(0, 0);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 0, w, 0, Math.PI * 2);
        ctx.fillStyle = '#3a3532';
        ctx.fill();
        ctx.lineWidth = 1;
        ctx.strokeStyle = effect.head;
        ctx.stroke();
        ctx.restore();
        return;
    }

    const grad = ctx.createLinearGradient(-len, 0, 0, 0);
    grad.addColorStop(0, effect.trail[0]);
    grad.addColorStop(0.6, effect.trail[1]);
    grad.addColorStop(1, effect.trail[2]);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(-len / 2, 0, len / 2, w, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 0, w * 0.75, 0, Math.PI * 2);
    ctx.fillStyle = effect.head;
    ctx.fill();
    ctx.restore();
}

// ---------------------------------------------------------------- unit overlay (bars)

export function drawUnitBars(ctx, unit, {showAmmoText, showAmmoBar = true, offsetY = 0}) {
    const width = 84, barH = 9, gap = 2, pad = 2;
    const barsHeight = showAmmoBar ? barH * 2 + gap : barH;
    const x = Math.round(unit.x - width / 2);
    // bottom edge stays where it was with the old small bars, the bars grow up
    const y = Math.round(unit.y - 34 * UNIT.scale - 14 - offsetY - (barsHeight - (showAmmoBar ? 14 : 6)));
    const health = Math.min(1, Math.max(0, unit.health / unit.maxHealth));
    const ammo = Math.min(1, Math.max(0, unit.bulletAmount / unit.weapon.reloadBulletAmount));
    const healthLeft = Math.max(0, Math.ceil(unit.health));
    unit.barTop = y - pad;   // damage numbers float up from here

    ctx.save();
    roundRect(ctx, x - pad, y - pad, width + pad * 2, barsHeight + pad * 2, 3);
    ctx.fillStyle = '#2b2522';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#1a1412';
    ctx.stroke();

    ctx.fillStyle = '#4a403b';
    ctx.fillRect(x, y, width, barH);
    ctx.fillStyle = '#e0332b';
    ctx.fillRect(x, y, width * health, barH);
    if (showAmmoBar) {
        ctx.fillStyle = '#4a403b';
        ctx.fillRect(x, y + barH + gap, width, barH);
        ctx.fillStyle = '#2f9be0';
        ctx.fillRect(x, y + barH + gap, width * ammo, barH);
    }

    // numbers inside the bars: left / total
    ctx.font = `bold 9px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = 'rgba(26, 20, 18, 0.9)';
    ctx.fillStyle = '#fff6e6';
    const label = (text, barY) => {
        ctx.strokeText(text, unit.x, barY + barH / 2 + 0.5);
        ctx.fillText(text, unit.x, barY + barH / 2 + 0.5);
    };
    label(`${healthLeft}/${Math.round(unit.maxHealth)}`, y);
    if (showAmmoBar) {
        label(`${unit.bulletAmount}/${unit.weapon.reloadBulletAmount}`, y + barH + gap);
    }

    // the player: a reload hint above the bars when the gun is empty (the numbers are in the bar now)
    if (showAmmoText && unit.bulletAmount <= 0) {
        const text = 'SPACE - RELOAD';
        ctx.font = `20px ${FONT_FAMILY}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.lineWidth = 3;
        ctx.strokeStyle = 'rgba(246, 233, 207, 0.8)';
        ctx.strokeText(text, unit.x, y - pad - 1);
        ctx.fillStyle = '#c1261d';
        ctx.fillText(text, unit.x, y - pad - 1);
    }
    ctx.restore();
}

/**
 * An animal's protected radius: its body plus the aggression gap. Anyone stepping inside is attacked.
 * Drawn under the animal at half opacity; redder while it fights.
 */
export function drawProtectedRadius(ctx, x, y, radius, isFighting) {
    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = isFighting ? '#e0332b' : '#f39a1e';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = isFighting ? '#a8231d' : '#b8612f';
    ctx.stroke();
    ctx.restore();
}

/**
 * "!" when the enemy has spotted you, "?" when it heard something.
 */
export function drawAlertMarker(ctx, x, y, mark) {
    ctx.save();
    ctx.font = `30px ${FONT_FAMILY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#2a1a12';
    ctx.strokeText(mark, x, y);
    ctx.fillStyle = mark === '!' ? '#e0332b' : '#f3c44b';
    ctx.fillText(mark, x, y);
    ctx.restore();
}

/**
 * Faint cone that shows where an enemy is looking and how far it sees.
 */
export function drawVisionCone(ctx, x, y, angle, fov, distance, isAlert) {
    ctx.save();
    const gradient = ctx.createRadialGradient(x, y, 10, x, y, distance);
    const color = isAlert ? '224, 51, 43' : '255, 246, 220';
    gradient.addColorStop(0, `rgba(${color}, ${isAlert ? 0.22 : 0.28})`);
    gradient.addColorStop(1, `rgba(${color}, 0)`);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.arc(x, y, distance, angle - fov / 2, angle + fov / 2);
    ctx.closePath();
    ctx.fillStyle = gradient;
    ctx.fill();
    ctx.restore();
}

/**
 * Area behind the back (outside the view cone) where steps are heard:
 * a faint sector with a dashed edge.
 */
export function drawHearingArea(ctx, x, y, angle, fov, radius) {
    const from = angle + fov / 2;
    const to = angle - fov / 2 + Math.PI * 2;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.arc(x, y, radius, from, to);
    ctx.closePath();
    ctx.fillStyle = 'rgba(31, 142, 160, 0.14)';
    ctx.fill();
    ctx.setLineDash([3, 4]);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = 'rgba(31, 142, 160, 0.6)';
    ctx.beginPath();
    ctx.arc(x, y, radius, from, to);
    ctx.stroke();
    ctx.restore();
}

/**
 * Cracks and a small health bar on a damaged wall. damage: 0..1.
 */
export function drawBlockDamage(ctx, [x, y, w, h], damage, seed) {
    const rnd = seeded(seed * 7919 + 101);
    const cracks = Math.ceil(damage * 6);
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let i = 0; i < cracks; i++) {
        // from a random point on the edge toward the middle, zigzag
        const side = Math.floor(rnd() * 4);
        const t = 0.15 + rnd() * 0.7;
        let px = [x + w * t, x + w, x + w * t, x][side];
        let py = [y, y + h * t, y + h, y + h * t][side];
        const tx = x + w * (0.3 + rnd() * 0.4);
        const ty = y + h * (0.3 + rnd() * 0.4);
        const steps = 3 + Math.floor(rnd() * 2);
        ctx.beginPath();
        ctx.moveTo(px, py);
        for (let s = 1; s <= steps; s++) {
            const k = s / steps * (0.5 + damage * 0.5);
            px = px + (tx - px) * k + (rnd() - 0.5) * w * 0.15;
            py = py + (ty - py) * k + (rnd() - 0.5) * h * 0.15;
            ctx.lineTo(px, py);
        }
        ctx.lineWidth = 1 + damage * 1.5;
        ctx.strokeStyle = `rgba(30, 18, 10, ${0.45 + damage * 0.4})`;
        ctx.stroke();
    }

    const barW = Math.min(w - 8, 44);
    const barX = x + (w - barW) / 2;
    const barY = y + 4;
    ctx.fillStyle = '#2b2522';
    ctx.fillRect(barX - 1, barY - 1, barW + 2, 6);
    ctx.fillStyle = '#4a403b';
    ctx.fillRect(barX, barY, barW, 4);
    ctx.fillStyle = '#e6a23c';
    ctx.fillRect(barX, barY, barW * (1 - damage), 4);
    ctx.restore();
}

/**
 * A burning unit: flickering flames on the body and smoke puffs rising.
 * left: ms of burning left (the last 0.5s the fire fades).
 */
export function drawBurning(ctx, x, y, size, left, now) {
    const fade = Math.min(1, left / 500);
    ctx.save();
    // smoke: puffs rising and growing, each on its own cycle
    for (let i = 0; i < 5; i++) {
        const t = ((now / 900) + i / 5) % 1;
        const px = x + Math.sin(now / 300 + i * 1.7) * size * 0.25 + (i - 2) * size * 0.12;
        const py = y - size * 0.4 - t * size * 1.6;
        ctx.globalAlpha = fade * (1 - t) * 0.45;
        ctx.fillStyle = '#4b4541';
        ctx.beginPath();
        ctx.arc(px, py, size * (0.18 + t * 0.32), 0, Math.PI * 2);
        ctx.fill();
    }
    // flames
    for (let i = 0; i < 6; i++) {
        const fx = x + (i / 5 - 0.5) * size * 0.9;
        const flicker = 0.6 + 0.4 * Math.sin(now / 60 + i * 2.3);
        const fh = size * (0.45 + 0.35 * flicker);
        const fy = y + size * 0.15;
        const fw = size * 0.16;
        [['#e0332b', 1], ['#f39a1e', 0.7], ['#ffe27a', 0.4]].forEach(([color, k]) => {
            ctx.globalAlpha = fade * 0.9;
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.moveTo(fx - fw * k, fy);
            ctx.quadraticCurveTo(fx - fw * k, fy - fh * k * 0.6, fx, fy - fh * k);
            ctx.quadraticCurveTo(fx + fw * k, fy - fh * k * 0.6, fx + fw * k, fy);
            ctx.closePath();
            ctx.fill();
        });
    }
    ctx.restore();
}

/**
 * A frozen unit: icy shell over the body, crystals, a ring and seconds left next to the unit.
 * part: 0..1 of the freeze time left, leftMs: ms left.
 */
export function drawFrozen(ctx, x, y, size, part, leftMs) {
    ctx.save();
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = '#bfe8ff';
    ctx.beginPath();
    ctx.arc(x, y, size, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.9;
    ctx.strokeStyle = '#e9f8ff';
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
        const a = i * Math.PI / 3 + 0.3;
        const r0 = size * 0.55;
        const r1 = size * 1.05;
        ctx.beginPath();
        ctx.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0);
        ctx.lineTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1);
        ctx.stroke();
    }
    ctx.strokeStyle = '#3aa8e0';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, size + 5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * part);
    ctx.stroke();

    // seconds left, counting down: 4s, 3s, 2s, 1s
    const text = `${Math.ceil(leftMs / 1000)}s`;
    const tx = x + size + 14;
    const ty = y;
    ctx.globalAlpha = 1;
    ctx.font = 'bold 28px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#123247';
    ctx.strokeText(text, tx, ty);
    ctx.fillStyle = '#bfe8ff';
    ctx.fillText(text, tx, ty);
    ctx.restore();
}

/**
 * Where the player was hit from: a red arc around the player toward the attacker.
 * Hits from outside the view cone (from the back) get a bigger, pulsing mark with an arrow,
 * because the player can not see that attacker.
 */
export function drawHitMarks(ctx, x, y, viewAngle, fov, marks, duration, now) {
    marks.forEach(({angle, at}) => {
        const age = (now - at) / duration;
        const fade = 1 - age;
        let diff = angle - viewAngle;
        diff = Math.atan2(Math.sin(diff), Math.cos(diff));
        const fromBack = Math.abs(diff) > fov / 2;

        ctx.save();
        if (fromBack) {
            const pulse = 0.75 + 0.25 * Math.sin(now / 70);
            const inner = 40;
            const outer = 120;
            const half = 0.45;
            // glowing wedge toward the attacker
            const gradient = ctx.createRadialGradient(x, y, inner, x, y, outer);
            gradient.addColorStop(0, `rgba(255, 40, 30, ${0.55 * fade * pulse})`);
            gradient.addColorStop(1, 'rgba(255, 40, 30, 0)');
            ctx.beginPath();
            ctx.arc(x, y, outer, angle - half, angle + half);
            ctx.arc(x, y, inner, angle + half, angle - half, true);
            ctx.closePath();
            ctx.fillStyle = gradient;
            ctx.fill();
            // thick arc
            ctx.globalAlpha = fade;
            ctx.lineCap = 'round';
            ctx.lineWidth = 7;
            ctx.strokeStyle = '#ff2a1f';
            ctx.beginPath();
            ctx.arc(x, y, inner + 4, angle - half, angle + half);
            ctx.stroke();
            // arrow pointing at the attacker
            const tipR = inner + 30 + 4 * Math.sin(now / 70);
            const tx = x + Math.cos(angle) * tipR;
            const ty = y + Math.sin(angle) * tipR;
            const back = 14;
            const side = 10;
            ctx.beginPath();
            ctx.moveTo(tx, ty);
            ctx.lineTo(tx - Math.cos(angle) * back - Math.sin(angle) * side, ty - Math.sin(angle) * back + Math.cos(angle) * side);
            ctx.lineTo(tx - Math.cos(angle) * back + Math.sin(angle) * side, ty - Math.sin(angle) * back - Math.cos(angle) * side);
            ctx.closePath();
            ctx.fillStyle = '#ff2a1f';
            ctx.fill();
            ctx.lineWidth = 2;
            ctx.strokeStyle = '#2a0b08';
            ctx.stroke();
        } else {
            const half = 0.3;
            ctx.globalAlpha = fade * 0.85;
            ctx.lineCap = 'round';
            ctx.lineWidth = 4;
            ctx.strokeStyle = '#ff3b2f';
            ctx.beginPath();
            ctx.arc(x, y, 40, angle - half, angle + half);
            ctx.stroke();
        }
        ctx.restore();
    });
}

let printsBuffer = null;

/**
 * Draw a world-sized layer on ctx: drawLayer(ctx) paints it in world coordinates. With shadowBlocks, the parts behind
 * those walls, seen from (x, y), are cut out first: what is behind a wall is not shown.
 */
export function drawLayerInSight(ctx, drawLayer, {x, y, far, shadowBlocks = null}) {
    if (!shadowBlocks) {
        drawLayer(ctx);
        return;
    }
    const {width, height} = ctx.canvas;
    if (!printsBuffer) printsBuffer = document.createElement('canvas');
    if (printsBuffer.width !== width || printsBuffer.height !== height) {
        printsBuffer.width = width;
        printsBuffer.height = height;
    }
    const b = printsBuffer.getContext('2d');
    b.setTransform(1, 0, 0, 1, 0, 0);
    b.globalCompositeOperation = 'source-over';
    b.clearRect(0, 0, width, height);
    b.setTransform(ctx.getTransform());
    drawLayer(b);
    b.globalCompositeOperation = 'destination-out';
    b.beginPath();
    traceBlockShadows(b, x, y, shadowBlocks, far);
    b.fill('nonzero');

    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(printsBuffer, 0, 0);
    ctx.restore();
}

const HIDDEN_COLOR = 'rgb(14, 9, 6)';
const HIDDEN_ALPHA = 0.425;
let hiddenMask = null;

/** Add to the path the shadow quads every wall casts away from (x, y), all with the same winding. */
export function traceBlockShadows(ctx, x, y, blocks, far) {
    const project = (px, py) => {
        const dx = px - x;
        const dy = py - y;
        const length = Math.hypot(dx, dy) || 1;
        return [px + dx / length * far, py + dy / length * far];
    };
    blocks.forEach(([bx, by, w, h]) => {
        // corners clockwise; each edge with its outward normal
        const edges = [
            [[bx, by], [bx + w, by], 0, -1],
            [[bx + w, by], [bx + w, by + h], 1, 0],
            [[bx + w, by + h], [bx, by + h], 0, 1],
            [[bx, by + h], [bx, by], -1, 0],
        ];
        edges.forEach(([a, b, nx, ny]) => {
            // only edges facing away from the viewer cast a shadow
            if ((x - a[0]) * nx + (y - a[1]) * ny > 0) return;
            let quad = [a, b, project(...b), project(...a)];
            const area = quad.reduce((sum, p, i) => {
                const q = quad[(i + 1) % 4];
                return sum + p[0] * q[1] - q[0] * p[1];
            }, 0);
            if (area < 0) quad = quad.reverse();
            ctx.moveTo(...quad[0]);
            quad.slice(1).forEach(p => ctx.lineTo(...p));
            ctx.closePath();
        });
    });
}

/**
 * Everything the player can not see, shaded with ONE color: outside the view cone and
 * (optionally) behind walls. The areas are merged in a mask first, so where they overlap
 * it is not darker.
 *
 * shadowBlocks - walls that cast shadows (null: walls hide nothing),
 * seenBlocks   - walls shown whole (seen at least in part),
 * holes        - [{x, y, radius}] spots kept clear (units the player sees or hears).
 */
export function drawHiddenArea(ctx, {x, y, angle, fov, far, shadowBlocks = null, seenBlocks = [], holes = []}) {
    const {width, height} = ctx.canvas;
    if (!hiddenMask) hiddenMask = document.createElement('canvas');
    if (hiddenMask.width !== width || hiddenMask.height !== height) {
        hiddenMask.width = width;
        hiddenMask.height = height;
    }
    const m = hiddenMask.getContext('2d');
    m.setTransform(1, 0, 0, 1, 0, 0);
    m.globalCompositeOperation = 'source-over';
    m.clearRect(0, 0, width, height);
    m.setTransform(ctx.getTransform());
    m.fillStyle = HIDDEN_COLOR;

    // outside the view cone
    m.beginPath();
    m.rect(-far, -far, far * 3, far * 3);
    m.moveTo(x, y);
    m.arc(x, y, far, angle - fov / 2, angle + fov / 2);
    m.closePath();
    m.fill('evenodd');

    // behind walls
    if (shadowBlocks) {
        m.beginPath();
        traceBlockShadows(m, x, y, shadowBlocks, far);
        m.fill('nonzero');
    }

    // clear spots: whole seen walls and seen units
    m.globalCompositeOperation = 'destination-out';
    m.beginPath();
    seenBlocks.forEach(([bx, by, w, h]) => m.rect(bx - 2, by - 2, w + 4, h + 4));
    holes.forEach(hole => {
        m.moveTo(hole.x + hole.radius, hole.y);
        m.arc(hole.x, hole.y, hole.radius, 0, Math.PI * 2);
    });
    m.fill();

    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = HIDDEN_ALPHA;
    ctx.drawImage(hiddenMask, 0, 0);
    ctx.restore();

    // edges of the view cone
    ctx.save();
    ctx.setLineDash([8, 8]);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = 'rgba(255, 246, 220, 0.45)';
    ctx.beginPath();
    [angle - fov / 2, angle + fov / 2].forEach(a => {
        ctx.moveTo(x + Math.cos(a) * 24, y + Math.sin(a) * 24);
        ctx.lineTo(x + Math.cos(a) * far, y + Math.sin(a) * far);
    });
    ctx.stroke();
    ctx.restore();
}

// ---------------------------------------------------------------- arena (static layer)

let dotPattern = null;

/** Halftone dots, like the printed shadows in the art. */
function getDots(ctx) {
    if (dotPattern) return dotPattern;
    const c = document.createElement('canvas');
    c.width = c.height = 4;
    const p = c.getContext('2d');
    p.fillStyle = 'rgba(50, 25, 8, 0.85)';
    p.beginPath();
    p.arc(1, 1, 1.15, 0, Math.PI * 2);
    p.arc(3, 3, 1.15, 0, Math.PI * 2);
    p.fill();
    dotPattern = ctx.createPattern(c, 'repeat');
    return dotPattern;
}

function drawSand(ctx, width, height, rnd) {
    ctx.fillStyle = '#e8b27a';
    ctx.fillRect(0, 0, width, height);

    // Soft light patches
    for (let i = 0; i < 14; i++) {
        const x = rnd() * width, y = rnd() * height, r = 120 + rnd() * 260;
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, rnd() > 0.5 ? 'rgba(250, 210, 160, 0.35)' : 'rgba(205, 130, 75, 0.2)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }

    // Wind streaks
    ctx.lineCap = 'round';
    const streaks = Math.round((width * height) / 2500);
    for (let i = 0; i < streaks; i++) {
        const x = rnd() * width, y = rnd() * height;
        const len = 12 + rnd() * 50;
        const a = -0.38 + (rnd() - 0.5) * 0.15;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + Math.cos(a) * len / 2, y + Math.sin(a) * len / 2 - 3, x + Math.cos(a) * len, y + Math.sin(a) * len);
        ctx.lineWidth = 1 + rnd() * 1.5;
        ctx.strokeStyle = rnd() > 0.35 ? 'rgba(196, 110, 55, 0.28)' : 'rgba(255, 232, 195, 0.4)';
        ctx.stroke();
    }

    // Pebbles
    for (let i = 0; i < streaks / 6; i++) {
        ctx.beginPath();
        ctx.arc(rnd() * width, rnd() * height, 1 + rnd() * 2.2, 0, Math.PI * 2);
        ctx.fillStyle = rnd() > 0.5 ? 'rgba(140, 70, 35, 0.5)' : 'rgba(110, 60, 30, 0.35)';
        ctx.fill();
    }
}

function drawTuft(ctx, x, y, rnd) {
    ctx.save();
    ctx.translate(x, y);
    ctx.lineCap = 'round';
    for (let i = 0; i < 7; i++) {
        const a = -Math.PI / 2 + (i - 3) * 0.32 + (rnd() - 0.5) * 0.2;
        const l = 9 + rnd() * 9;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(Math.cos(a) * l * 0.4, Math.sin(a) * l * 0.6, Math.cos(a) * l, Math.sin(a) * l);
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = i % 2 ? '#6f7d3a' : '#8c9a4a';
        ctx.stroke();
    }
    ctx.restore();
}

function drawRock(ctx, x, y, r, rnd) {
    ctx.beginPath();
    ctx.ellipse(x + 3, y + 3, r, r * 0.7, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(90, 40, 10, 0.25)';
    ctx.fill();
    ctx.beginPath();
    const n = 7;
    for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const rr = r * (0.75 + rnd() * 0.3);
        ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.75);
    }
    ctx.closePath();
    fillStroke(ctx, '#c07a4c', 1.5);
}

function drawPot(ctx, x, y) {
    ctx.beginPath();
    ctx.ellipse(x + 5, y + 6, 15, 10, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(90, 40, 10, 0.25)';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y, 14, 0, Math.PI * 2);
    fillStroke(ctx, '#c46b3a');
    ctx.beginPath();
    ctx.arc(x, y, 6, 0, Math.PI * 2);
    fillStroke(ctx, '#5a2c16', 1.5);
    ctx.beginPath();
    ctx.arc(x, y, 10, Math.PI * 0.1, Math.PI * 0.9);
    ctx.strokeStyle = '#f1d9b0';
    ctx.lineWidth = 2;
    ctx.stroke();
}

function drawCrate(ctx, x, y, s) {
    ctx.fillStyle = 'rgba(90, 40, 10, 0.25)';
    ctx.fillRect(x + 5, y + 5, s, s);
    ctx.beginPath();
    ctx.rect(x, y, s, s);
    fillStroke(ctx, '#c79a5b');
    ctx.beginPath();
    ctx.rect(x + 4, y + 4, s - 8, s - 8);
    ctx.moveTo(x + 4, y + 4);
    ctx.lineTo(x + s - 4, y + s - 4);
    ctx.moveTo(x + s - 4, y + 4);
    ctx.lineTo(x + 4, y + s - 4);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#6b4520';
    ctx.stroke();
}

function drawDecorations(ctx, width, height, border, rnd) {
    const inBand = () => {
        // random point inside the border band around the play area
        const side = Math.floor(rnd() * 4);
        const along = rnd();
        const depth = 12 + rnd() * (border - 24);
        switch (side) {
            case 0: return [along * width, depth];
            case 1: return [along * width, height - depth];
            case 2: return [depth, along * height];
            default: return [width - depth, along * height];
        }
    };

    const count = Math.round((width + height) / 70);
    for (let i = 0; i < count; i++) {
        const [x, y] = inBand();
        const kind = rnd();
        if (kind < 0.45) drawTuft(ctx, x, y, rnd);
        else if (kind < 0.8) drawRock(ctx, x, y, 5 + rnd() * 9, rnd);
        else if (kind < 0.9) drawPot(ctx, x, y);
        else drawCrate(ctx, x - 14, y - 14, 28);
    }
}

// Both faces are the same orange: the side is just 10% darker than the top.
const BLOCK_STYLES = {
    // orange adobe blocks
    desert: {
        top: [237, 134, 61], sideShade: 0.9, outline: '#3b1e10',
        shadow: 'rgba(100, 50, 18, 0.45)', light: 'rgba(255, 215, 165, 0.45)', crack: 'rgba(80, 35, 15, 0.6)',
    },
    // icy grey-blue rock with snow on top
    snow: {
        top: [150, 178, 204], sideShade: 0.78, outline: '#22364a',
        shadow: 'rgba(40, 70, 110, 0.35)', light: 'rgba(235, 248, 255, 0.6)', crack: 'rgba(30, 60, 95, 0.55)',
        snowCap: true,
    },
    // mossy old stone, vines hanging over the edge
    jungle: {
        top: [122, 128, 98], sideShade: 0.78, outline: '#1e2814',
        shadow: 'rgba(20, 40, 15, 0.45)', light: 'rgba(220, 235, 190, 0.35)', crack: 'rgba(30, 40, 20, 0.6)',
        mossCap: true,
    },
};
const rgb = ([r, g, b], k = 1) => `rgb(${Math.round(r * k)}, ${Math.round(g * k)}, ${Math.round(b * k)})`;

/**
 * Blocks look like stacked clay bricks seen from above at a slight angle:
 *  - every cell has a top face; the darker side face shows only where no block sits below,
 *  - one halftone shadow is cast down-right from the whole wall silhouette.
 */
function drawBlocks(ctx, blocks, theme = 'desert') {
    if (!blocks.length) return;
    const look = BLOCK_STYLES[theme] || BLOCK_STYLES.desert;
    const BLOCK_TOP = look.top;
    const BLOCK_SIDE_SHADE = look.sideShade;
    const cellH = blocks[0][3];
    const depth = Math.max(6, Math.min(22, cellH * 0.3));   // height of the side face
    const shadow = cellH * 0.4;                               // how far the shadow is cast
    const key = (x, y) => `${Math.round(x)}_${Math.round(y)}`;
    const occupied = new Set(blocks.map(([x, y]) => key(x, y)));
    const hasBelow = ([x, y, , h]) => occupied.has(key(x, y + h));

    // 1. One shadow for the whole silhouette: sweep the footprint down-right into a mask,
    //    then fill the mask with halftone dots. No double-darkening where cells overlap.
    //    The mask is canvas size and uses the same transform: ctx may be one chunk of a bigger map.
    const {width, height} = ctx.canvas;
    const transform = ctx.getTransform();
    const mask = document.createElement('canvas');
    mask.width = width;
    mask.height = height;
    const m = mask.getContext('2d');
    m.setTransform(transform);
    m.fillStyle = '#000';
    for (let t = 2; t <= shadow; t += 1.5) {
        blocks.forEach(([x, y, w, h]) => m.fillRect(x + t, y + t, w, h));
    }
    m.globalCompositeOperation = 'source-in';
    m.fillStyle = look.shadow;
    // the canvas area in world coordinates: the dot pattern stays tied to the world, chunks join seamlessly
    const left = -transform.e / transform.a, top = -transform.f / transform.d;
    m.fillRect(left, top, width / transform.a, height / transform.d);
    m.globalCompositeOperation = 'source-atop';
    m.fillStyle = getDots(m);
    m.fillRect(left, top, width / transform.a, height / transform.d);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(mask, 0, 0);
    ctx.restore();

    // 2. Cells. Side faces first, then top faces, then outlines (so inner seams stay crisp).
    const outline = look.outline;
    blocks.forEach(([x, y, w, h], i) => {
        const showSide = !hasBelow([x, y, w, h]);
        const topH = showSide ? h - depth : h;
        const rnd = seeded(Math.round(x * 31 + y * 17));   // by position: the same look after a wall is destroyed

        if (showSide) {
            roundRect(ctx, x, y + topH - 4, w, depth + 4, 5);
            ctx.fillStyle = rgb(BLOCK_TOP, BLOCK_SIDE_SHADE);
            ctx.fill();
            ctx.lineWidth = 2.5;
            ctx.strokeStyle = outline;
            ctx.stroke();
        }

        // top face
        roundRect(ctx, x, y, w, topH, 5);
        const grad = ctx.createLinearGradient(x, y, x, y + topH);
        grad.addColorStop(0, rgb(BLOCK_TOP, 1.02));
        grad.addColorStop(1, rgb(BLOCK_TOP, 0.97));
        ctx.fillStyle = grad;
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = outline;
        ctx.stroke();

        // soft light on the upper-left inner edge
        ctx.strokeStyle = look.light;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x + 4, y + topH - 6);
        ctx.lineTo(x + 4, y + 4);
        ctx.lineTo(x + w - 6, y + 4);
        ctx.stroke();

        // hairline cracks for the hand-drawn feel
        const cracks = rnd() > 0.45 ? 1 + Math.floor(rnd() * 2) : 0;
        ctx.strokeStyle = look.crack;
        ctx.lineWidth = 1.2;
        for (let c = 0; c < cracks; c++) {
            const cx = x + w * (0.15 + rnd() * 0.6);
            const cy = y + topH * (0.25 + rnd() * 0.5);
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.lineTo(cx + 4 + rnd() * 6, cy + 2 - rnd() * 4);
            ctx.lineTo(cx + 9 + rnd() * 8, cy + 3 - rnd() * 3);
            ctx.stroke();
        }

        if (look.snowCap) {
            drawSnowCap(ctx, x, y, w, topH, rnd);
        }
        if (look.mossCap) {
            drawMossCap(ctx, x, y, w, topH, rnd);
        }
    });
}

/** Soft snow lying on top of a block, with a wavy lower edge. */
function drawSnowCap(ctx, x, y, w, topH, rnd) {
    const depth = topH * (0.4 + rnd() * 0.2);
    const bumps = 3;
    ctx.beginPath();
    ctx.moveTo(x + 3, y + 6);
    ctx.quadraticCurveTo(x + 3, y + 2, x + 8, y + 2);
    ctx.lineTo(x + w - 8, y + 2);
    ctx.quadraticCurveTo(x + w - 3, y + 2, x + w - 3, y + 6);
    for (let i = bumps; i >= 0; i--) {
        const px = x + 3 + (w - 6) * i / bumps;
        const py = y + depth + (i % 2 ? 5 : -3) * (0.6 + rnd() * 0.6);
        ctx.quadraticCurveTo(px + (w - 6) / bumps / 2, py + 6, px, py);
    }
    ctx.closePath();
    ctx.fillStyle = '#f7fbff';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = 'rgba(34, 54, 74, 0.45)';
    ctx.stroke();
    // blue shade along the lower edge of the snow
    ctx.fillStyle = 'rgba(160, 195, 225, 0.35)';
    ctx.fillRect(x + 6, y + depth - 4, w - 12, 3);
}

/** Moss patches on top of an old stone block and a vine hanging down its side. */
function drawMossCap(ctx, x, y, w, topH, rnd) {
    const patches = 2 + Math.floor(rnd() * 3);
    for (let i = 0; i < patches; i++) {
        const px = x + 6 + rnd() * (w - 12), py = y + 5 + rnd() * (topH - 10);
        const r = 4 + rnd() * Math.min(w, topH) * 0.18;
        ctx.beginPath();
        ctx.ellipse(px, py, r, r * 0.7, rnd() * 3, 0, Math.PI * 2);
        ctx.fillStyle = rnd() > 0.5 ? 'rgba(86, 130, 52, 0.85)' : 'rgba(110, 156, 64, 0.8)';
        ctx.fill();
    }
    if (rnd() > 0.45) {
        const vx = x + 8 + rnd() * (w - 16);
        const len = topH * (0.5 + rnd() * 0.6);
        ctx.beginPath();
        ctx.moveTo(vx, y + 2);
        ctx.quadraticCurveTo(vx + 6, y + len / 2, vx - 2, y + len);
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#3f6b2a';
        ctx.stroke();
        for (let k = 0.25; k < 1; k += 0.25) {
            ctx.beginPath();
            ctx.ellipse(vx + 3 * Math.sin(k * 6), y + len * k, 3, 1.6, k * 4, 0, Math.PI * 2);
            ctx.fillStyle = '#5c8f34';
            ctx.fill();
        }
    }
}

// ---------------------------------------------------------------- jungle ground

function drawJungleGround(ctx, width, height, rnd) {
    ctx.fillStyle = '#5d7a37';
    ctx.fillRect(0, 0, width, height);

    // dark shade under the canopy and sunny spots
    const patches = Math.max(14, Math.round(width * height / 110000));
    for (let i = 0; i < patches; i++) {
        const x = rnd() * width, y = rnd() * height, r = 110 + rnd() * 260;
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, rnd() > 0.55 ? 'rgba(200, 220, 120, 0.25)' : 'rgba(25, 45, 20, 0.3)');
        g.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }

    // leaf litter: little leaves lying every way
    const leaves = Math.round((width * height) / 2600);
    for (let i = 0; i < leaves; i++) {
        const x = rnd() * width, y = rnd() * height;
        ctx.beginPath();
        ctx.ellipse(x, y, 2.5 + rnd() * 3, 1.2 + rnd() * 1.2, rnd() * Math.PI, 0, Math.PI * 2);
        const k = rnd();
        ctx.fillStyle = k < 0.45 ? 'rgba(70, 104, 42, 0.7)' : k < 0.8 ? 'rgba(124, 150, 64, 0.55)' : 'rgba(150, 110, 50, 0.5)';
        ctx.fill();
    }

    // mud specks
    for (let i = 0; i < leaves / 6; i++) {
        ctx.beginPath();
        ctx.arc(rnd() * width, rnd() * height, 1 + rnd() * 2.4, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(70, 50, 25, 0.35)';
        ctx.fill();
    }
}

/** Top-down palm: long feathered leaves around the top. */
function drawPalm(ctx, x, y, r, rnd) {
    ctx.beginPath();
    ctx.ellipse(x + r * 0.35, y + r * 0.4, r, r * 0.7, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(20, 40, 15, 0.3)';
    ctx.fill();
    const fronds = 7;
    for (let i = 0; i < fronds; i++) {
        const a = i / fronds * Math.PI * 2 + rnd() * 0.3;
        const ex = x + Math.cos(a) * r, ey = y + Math.sin(a) * r;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + Math.cos(a + 0.3) * r * 0.6, y + Math.sin(a + 0.3) * r * 0.6, ex, ey);
        ctx.quadraticCurveTo(x + Math.cos(a - 0.3) * r * 0.6, y + Math.sin(a - 0.3) * r * 0.6, x, y);
        fillStroke(ctx, i % 2 ? '#3f7a2c' : '#4f8f36', 1.2, '#1e3414');
    }
    ctx.beginPath();
    ctx.arc(x, y, r * 0.16, 0, Math.PI * 2);
    fillStroke(ctx, '#7a5a2e', 1.2, '#1e3414');
}

function drawFern(ctx, x, y, rnd) {
    ctx.save();
    ctx.translate(x, y);
    ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
        const a = i / 6 * Math.PI * 2 + rnd() * 0.4;
        const l = 10 + rnd() * 8;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(Math.cos(a + 0.4) * l * 0.5, Math.sin(a + 0.4) * l * 0.5, Math.cos(a) * l, Math.sin(a) * l);
        ctx.lineWidth = 3;
        ctx.strokeStyle = i % 2 ? '#2f5f22' : '#467d30';
        ctx.stroke();
    }
    ctx.restore();
}

function drawMossRock(ctx, x, y, r, rnd) {
    drawRock(ctx, x, y, r, rnd);
    ctx.beginPath();
    ctx.ellipse(x - r * 0.2, y - r * 0.3, r * 0.55, r * 0.3, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(86, 130, 52, 0.9)';
    ctx.fill();
}

function drawJungleDecorations(ctx, width, height, border, rnd) {
    const count = Math.round((width + height) / 60);
    for (let i = 0; i < count; i++) {
        const side = Math.floor(rnd() * 4);
        const along = rnd();
        const depth = 14 + rnd() * (border - 28);
        const [x, y] = [
            [along * width, depth],
            [along * width, height - depth],
            [depth, along * height],
            [width - depth, along * height],
        ][side];
        const kind = rnd();
        if (kind < 0.4) drawPalm(ctx, x, y, 18 + rnd() * 12, rnd);
        else if (kind < 0.75) drawFern(ctx, x, y, rnd);
        else drawMossRock(ctx, x, y, 6 + rnd() * 8, rnd);
    }
}

// ---------------------------------------------------------------- snow ground

function drawSnowGround(ctx, width, height, rnd) {
    ctx.fillStyle = '#e9f0f6';
    ctx.fillRect(0, 0, width, height);

    // soft blue shadows and bright patches of fresh snow
    const patches = Math.max(14, Math.round(width * height / 120000));
    for (let i = 0; i < patches; i++) {
        const x = rnd() * width, y = rnd() * height, r = 120 + rnd() * 260;
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, rnd() > 0.5 ? 'rgba(255, 255, 255, 0.7)' : 'rgba(170, 195, 222, 0.3)');
        g.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }

    // wind ripples in the snow
    ctx.lineCap = 'round';
    const streaks = Math.round((width * height) / 3200);
    for (let i = 0; i < streaks; i++) {
        const x = rnd() * width, y = rnd() * height;
        const len = 16 + rnd() * 50;
        const a = 0.25 + (rnd() - 0.5) * 0.15;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + Math.cos(a) * len / 2, y + Math.sin(a) * len / 2 - 4, x + Math.cos(a) * len, y + Math.sin(a) * len);
        ctx.lineWidth = 1 + rnd() * 1.5;
        ctx.strokeStyle = rnd() > 0.4 ? 'rgba(150, 180, 210, 0.35)' : 'rgba(255, 255, 255, 0.9)';
        ctx.stroke();
    }

    // sparkles and a few dark stones poking through
    for (let i = 0; i < streaks / 4; i++) {
        ctx.beginPath();
        ctx.arc(rnd() * width, rnd() * height, 0.8 + rnd() * 1.5, 0, Math.PI * 2);
        ctx.fillStyle = rnd() > 0.15 ? 'rgba(255, 255, 255, 0.95)' : 'rgba(80, 95, 110, 0.5)';
        ctx.fill();
    }
}

/** Top-down pine tree: star-shaped layers of needles with snow. */
function drawPine(ctx, x, y, r, rnd) {
    ctx.beginPath();
    ctx.ellipse(x + r * 0.3, y + r * 0.35, r, r * 0.7, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(40, 70, 110, 0.25)';
    ctx.fill();
    [[1, '#2f5a43'], [0.72, '#3b6d50'], [0.45, '#4d8462']].forEach(([k, color]) => {
        const spikes = 9;
        ctx.beginPath();
        for (let i = 0; i < spikes * 2; i++) {
            const a = (i / (spikes * 2)) * Math.PI * 2 + rnd() * 0.1;
            const rr = (i % 2 ? r * 0.6 : r) * k;
            ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
        }
        ctx.closePath();
        fillStroke(ctx, color, 1.2, '#1d3328');
    });
    // snow on the branches
    for (let i = 0; i < 5; i++) {
        const a = rnd() * Math.PI * 2, d = rnd() * r * 0.7;
        ctx.beginPath();
        ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, 2 + rnd() * 2.5, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(248, 252, 255, 0.95)';
        ctx.fill();
    }
}

function drawSnowRock(ctx, x, y, r, rnd) {
    ctx.beginPath();
    ctx.ellipse(x + 3, y + 3, r, r * 0.7, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(40, 70, 110, 0.25)';
    ctx.fill();
    ctx.beginPath();
    const n = 7;
    for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const rr = r * (0.75 + rnd() * 0.3);
        ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.75);
    }
    ctx.closePath();
    fillStroke(ctx, '#7d8d9c', 1.5, '#22364a');
    ctx.beginPath();
    ctx.ellipse(x - r * 0.15, y - r * 0.25, r * 0.6, r * 0.35, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#f7fbff';
    ctx.fill();
}

function drawDrift(ctx, x, y, rnd) {
    const w = 20 + rnd() * 30;
    ctx.beginPath();
    ctx.ellipse(x, y, w, w * 0.35, -0.2, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x + 2, y + w * 0.2, w * 0.9, w * 0.15, -0.2, 0, Math.PI);
    ctx.strokeStyle = 'rgba(140, 170, 205, 0.5)';
    ctx.lineWidth = 2;
    ctx.stroke();
}

function drawSnowDecorations(ctx, width, height, border, rnd) {
    const count = Math.round((width + height) / 70);
    for (let i = 0; i < count; i++) {
        const side = Math.floor(rnd() * 4);
        const along = rnd();
        const depth = 14 + rnd() * (border - 28);
        const [x, y] = [
            [along * width, depth],
            [along * width, height - depth],
            [depth, along * height],
            [width - depth, along * height],
        ][side];
        const kind = rnd();
        if (kind < 0.45) drawPine(ctx, x, y, 16 + rnd() * 10, rnd);
        else if (kind < 0.75) drawSnowRock(ctx, x, y, 6 + rnd() * 9, rnd);
        else drawDrift(ctx, x, y, rnd);
    }
}

/**
 * Render the whole static layer: sand, decorations in the border band, play area frame and blocks.
 */
/** The map: ground, decorations, grass, walls and bare trees (trees, grass: cell rects, see terrain-sprites.js). */
export function drawArena(ctx, {width, height, border, blocks, trees = [], grass = [], hazards = [], seed = 7,
                              theme = 'desert'}) {
    const rnd = seeded(seed * 7919 + 13);
    const isSnow = theme === 'snow';
    const isJungle = theme === 'jungle';
    if (isSnow) drawSnowGround(ctx, width, height, rnd);
    else if (isJungle) drawJungleGround(ctx, width, height, rnd);
    else drawSand(ctx, width, height, rnd);

    // Darken the border band so the walkable area reads clearly.
    const band = isSnow ? '60, 100, 140' : isJungle ? '20, 40, 15' : '120, 55, 20';
    ctx.save();
    ctx.fillStyle = `rgba(${band}, 0.12)`;
    ctx.beginPath();
    ctx.rect(0, 0, width, height);
    ctx.rect(border, border, width - border * 2, height - border * 2);
    ctx.fill('evenodd');
    ctx.setLineDash([10, 8]);
    ctx.lineWidth = 2;
    ctx.strokeStyle = `rgba(${band}, 0.35)`;
    ctx.strokeRect(border, border, width - border * 2, height - border * 2);
    ctx.restore();

    if (isSnow) drawSnowDecorations(ctx, width, height, border, rnd);
    else if (isJungle) drawJungleDecorations(ctx, width, height, border, rnd);
    else drawDecorations(ctx, width, height, border, rnd);
    drawGrass(ctx, grass, theme);
    drawHazards(ctx, hazards);
    drawBlocks(ctx, blocks, theme);
    drawTrees(ctx, trees, theme);
}

const PORTRAIT = {
    desert: {shoulders: '#e8dcc2', scarf: '#1f8ea0', hat: '#f1e8d6'},
    snow: {shoulders: '#eef2f5', scarf: '#e0782b', hat: '#c9b393'},
    jungle: {shoulders: '#7a8a43', scarf: '#c9361f', hat: '#b4a36a'},
};

/** Front-facing portrait of the player for the HUD, dressed for the mission's land. */
export function drawPortrait(ctx, size, theme = 'desert') {
    const look = PORTRAIT[theme] || PORTRAIT.desert;
    ctx.clearRect(0, 0, size, size);
    ctx.save();
    ctx.scale(size / 64, size / 64);

    // shoulders
    ctx.beginPath();
    ctx.moveTo(6, 64);
    ctx.quadraticCurveTo(10, 44, 32, 42);
    ctx.quadraticCurveTo(54, 44, 58, 64);
    fillStroke(ctx, look.shoulders);
    // face
    ctx.beginPath();
    ctx.ellipse(32, 30, 12, 13, 0, 0, Math.PI * 2);
    fillStroke(ctx, '#c98d62');
    // scarf over mouth and neck
    ctx.beginPath();
    ctx.moveTo(18, 32);
    ctx.quadraticCurveTo(32, 38, 46, 32);
    ctx.lineTo(48, 46);
    ctx.quadraticCurveTo(32, 54, 16, 46);
    ctx.closePath();
    fillStroke(ctx, look.scarf);
    ctx.beginPath();
    ctx.moveTo(44, 44);
    ctx.quadraticCurveTo(52, 50, 50, 60);
    ctx.lineTo(44, 58);
    ctx.closePath();
    fillStroke(ctx, look.scarf);
    // eyes
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(25, 26, 4, 3);
    ctx.fillRect(35, 26, 4, 3);
    // helmet
    ctx.beginPath();
    ctx.moveTo(16, 24);
    ctx.quadraticCurveTo(16, 6, 32, 6);
    ctx.quadraticCurveTo(48, 6, 48, 24);
    ctx.lineTo(51, 25);
    ctx.lineTo(13, 25);
    ctx.closePath();
    fillStroke(ctx, look.hat);
    ctx.beginPath();
    ctx.ellipse(26, 13, 5, 3, -0.4, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.fill();

    ctx.restore();
}

/** "z z" floating up over a sleeping animal. */
export function drawSleepMarks(ctx, x, y) {
    const now = performance.now();
    ctx.save();
    ctx.font = `bold 15px ${FONT_FAMILY}`;
    ctx.textAlign = 'center';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(42, 26, 18, 0.8)';
    ctx.fillStyle = 'rgba(255, 246, 220, 0.95)';
    [0, 1, 2].forEach(i => {
        const t = ((now / 1800) + i / 3) % 1;
        const zx = x + 8 + t * 14;
        const zy = y - t * 22;
        ctx.globalAlpha = Math.sin(t * Math.PI);
        ctx.font = `bold ${11 + t * 8}px ${FONT_FAMILY}`;
        ctx.strokeText('z', zx, zy);
        ctx.fillText('z', zx, zy);
    });
    ctx.restore();
}
