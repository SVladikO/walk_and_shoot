/**
 * Mission exit: a glowing door with "NEXT LEVEL" over it.
 * It is not there while gangsters are left: it rises (with a beam of light) where the last one
 * fell, and the player steps in to teleport to the next level.
 */
export const TELEPORT_TIME = 900;   // ms of the teleport flash before the level ends
export const DOOR_APPEAR_TIME = 1200;   // ms of the door rising out of the light

const OUTLINE = '#2a1a12';

/** Is the player standing in the doorway? */
export function isInExitDoor(door, x, y) {
    return Math.abs(x - door.x) <= door.width * 0.4 && Math.abs(y - door.y) <= door.height * 0.4;
}

/** The door on the ground (drawn under the units). appear: 0..1 while it shows up, then 1. */
export function drawExitDoor(ctx, door, now, appear = 1) {
    const {x, y} = door;
    const w = Math.min(door.width, door.height) * 0.62;
    const h = w * 1.25;
    const glow = 0.55 + 0.45 * Math.sin(now / 220);
    ctx.save();

    // beam of light while it appears
    if (appear < 1) {
        const beam = Math.sin(appear * Math.PI);
        const gradient = ctx.createLinearGradient(x, y - 260, x, y + h / 2);
        gradient.addColorStop(0, 'rgba(160, 255, 200, 0)');
        gradient.addColorStop(1, `rgba(200, 255, 225, ${0.8 * beam})`);
        ctx.fillStyle = gradient;
        ctx.fillRect(x - w * 0.6, y - 260, w * 1.2, 260 + h / 2);
    }

    // pad under the door
    ctx.beginPath();
    ctx.ellipse(x, y + h * 0.42, w * 0.75 * (0.4 + 0.6 * appear), w * 0.24, 0, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(90, 255, 160, ${0.25 + 0.25 * glow})`;
    ctx.fill();

    // the door grows up from the ground
    const grow = 1 - Math.pow(1 - Math.min(1, appear * 1.4), 3);
    ctx.translate(x, y + h / 2);
    ctx.scale(0.3 + 0.7 * grow, grow);
    ctx.translate(-x, -(y + h / 2));
    ctx.globalAlpha = Math.min(1, appear * 2);

    // frame
    ctx.fillStyle = '#6b4a2b';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2;
    ctx.fillRect(x - w / 2, y - h / 2, w, h);
    ctx.strokeRect(x - w / 2, y - h / 2, w, h);

    // inside: a glowing portal
    const ix = x - w / 2 + 5, iy = y - h / 2 + 5, iw = w - 10, ih = h - 7;
    const gradient = ctx.createRadialGradient(x, y, 2, x, y, ih * 0.7);
    gradient.addColorStop(0, '#eafff2');
    gradient.addColorStop(0.45, `rgba(80, 240, 160, ${0.8 + 0.2 * glow})`);
    gradient.addColorStop(1, '#13573a');
    ctx.fillStyle = gradient;
    ctx.shadowColor = '#5dffa8';
    ctx.shadowBlur = 12 + 12 * glow;
    ctx.fillRect(ix, iy, iw, ih);
    ctx.shadowBlur = 0;
    ctx.strokeRect(ix, iy, iw, ih);
    ctx.restore();
}

/** The sign over the door (drawn over the darkness, so it can be seen from afar). */
export function drawExitLabel(ctx, door, isLast, now, appear = 1) {
    if (appear < 0.5) return;   // the sign comes once the door is up
    const h = Math.min(door.width, door.height) * 0.62 * 1.25;
    const bob = Math.sin(now / 300) * 2;
    const title = isLast ? 'MISSION EXIT' : 'NEXT LEVEL';
    ctx.save();
    ctx.globalAlpha = Math.min(1, (appear - 0.5) * 2);
    ctx.translate(door.x, door.y - h / 2 - 16 + bob);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.font = `bold 18px 'Bebas Neue', 'Oswald', Impact, sans-serif`;
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(26, 20, 18, 0.9)';
    ctx.strokeText(title, 0, 0);
    ctx.fillStyle = '#7dffb5';
    ctx.fillText(title, 0, 0);
    ctx.restore();
}

/**
 * The door is off screen: a green arrow around the player points to it, with "EXIT".
 */
export function drawExitPointer(ctx, fromX, fromY, door, now) {
    const angle = Math.atan2(door.y - fromY, door.x - fromX);
    const distance = 58 + Math.sin(now / 200) * 4;
    ctx.save();
    ctx.translate(fromX + Math.cos(angle) * distance, fromY + Math.sin(angle) * distance);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(10, 0);
    ctx.lineTo(-6, -8);
    ctx.lineTo(-2, 0);
    ctx.lineTo(-6, 8);
    ctx.closePath();
    ctx.fillStyle = '#7dffb5';
    ctx.strokeStyle = 'rgba(26, 20, 18, 0.9)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fill();
    ctx.restore();
}

/** Teleport flash around the player: rings rise and the light grows, t = 0..1. */
export function drawTeleport(ctx, x, y, t) {
    ctx.save();
    for (let i = 0; i < 3; i++) {
        const k = (t * 1.5 + i / 3) % 1;
        ctx.beginPath();
        ctx.ellipse(x, y + 10 - k * 50, 26 - k * 8, 9 - k * 3, 0, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(110, 255, 180, ${(1 - k) * 0.9})`;
        ctx.lineWidth = 3;
        ctx.stroke();
    }
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, 40 + 40 * t);
    gradient.addColorStop(0, `rgba(235, 255, 245, ${0.4 + 0.6 * t})`);
    gradient.addColorStop(1, 'rgba(90, 255, 160, 0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(x - 90, y - 90, 180, 180);
    ctx.restore();
}
