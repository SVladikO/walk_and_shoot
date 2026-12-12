import {GUN_TYPE} from '../../utils/types';

// Side-view header icons (different from the top-down guns units hold).
const CREAM = '#f6e9cf';
const RED = '#e0332b';
const OUTLINE = '#0e2224';

const common = {stroke: OUTLINE, strokeWidth: 2, strokeLinejoin: 'round'};

const Pistol = () => (
    <svg viewBox="0 0 120 50" aria-hidden="true">
        <path {...common} fill={CREAM}
              d="M22 12 H96 l4 4 v8 H58 l-4 4 h-6 l-4 -4 h-4 l-8 22 H18 l8 -24 l-6 -2 Z"/>
        <path {...common} fill="none" d="M46 28 q2 8 -6 8"/>
        <rect x="30" y="15" width="60" height="3" fill={OUTLINE} opacity="0.35"/>
    </svg>
);

const Ak = () => (
    <svg viewBox="0 0 160 50" aria-hidden="true">
        <path {...common} fill={RED} d="M4 18 L36 16 L38 28 L10 36 Z"/>
        <path {...common} fill={CREAM} d="M36 14 H92 V26 H36 Z"/>
        <path {...common} fill={RED} d="M60 26 h12 l8 20 h-12 Z"/>
        <path {...common} fill={CREAM} d="M46 26 h8 l-2 10 h-8 Z"/>
        <path {...common} fill={RED} d="M92 15 H118 V25 H92 Z"/>
        <path {...common} fill={CREAM} d="M118 17 H152 V22 H118 Z"/>
        <path {...common} fill={CREAM} d="M138 10 h4 v7 h-4 Z"/>
    </svg>
);

const Shotgun = () => (
    <svg viewBox="0 0 160 50" aria-hidden="true">
        <path {...common} fill={RED} d="M4 22 L40 16 L44 26 L34 30 L8 38 Z"/>
        <path {...common} fill={CREAM} d="M40 14 H64 V27 H44 Z"/>
        <path {...common} fill={CREAM} d="M64 15 H156 V21 H64 Z"/>
        <path {...common} fill={RED} d="M80 21 H110 V27 H80 Z"/>
        <path {...common} fill="none" d="M50 27 q2 7 -5 7"/>
    </svg>
);

const PLASMA_BLUE = '#4fd8ff';

const Plasma = () => (
    <svg viewBox="0 0 150 50" aria-hidden="true">
        <path {...common} fill={CREAM} d="M6 20 L30 14 V30 L10 34 Z"/>
        <path {...common} fill={CREAM} d="M30 10 H104 Q112 10 112 18 V28 H30 Z"/>
        <path {...common} fill={CREAM} d="M48 28 h14 l-5 16 h-13 Z"/>
        <rect {...common} x="44" y="15" width="44" height="9" rx="3" fill={PLASMA_BLUE}/>
        <path {...common} fill="none" d="M55 15 v9 M66 15 v9 M77 15 v9"/>
        <path {...common} fill={CREAM} d="M112 14 H130 V30 H112 Z"/>
        <circle {...common} cx="138" cy="22" r="8" fill={PLASMA_BLUE}/>
        <circle cx="138" cy="22" r="3.5" fill="#ffffff"/>
    </svg>
);

const OLIVE = '#7d8a4e';

const Sniper = () => (
    <svg viewBox="0 0 180 50" aria-hidden="true">
        <path {...common} fill={RED} d="M4 24 L38 18 L42 30 L10 38 Z"/>
        <path {...common} fill={CREAM} d="M38 17 H86 V29 H40 Z"/>
        <path {...common} fill={CREAM} d="M86 20 H168 V25 H86 Z"/>
        <path {...common} fill={CREAM} d="M164 18 h10 v9 h-10 Z"/>
        <rect {...common} x="46" y="5" width="40" height="8" rx="3" fill={OUTLINE}/>
        <path {...common} fill={CREAM} d="M54 13 v4 M78 13 v4"/>
        <path {...common} fill="none" d="M56 29 q2 8 -6 8"/>
    </svg>
);

const MachineGun = () => (
    <svg viewBox="0 0 170 50" aria-hidden="true">
        <path {...common} fill={CREAM} d="M4 20 L34 16 V30 L8 34 Z"/>
        <path {...common} fill={CREAM} d="M34 12 H100 V30 H34 Z"/>
        <path {...common} fill={OLIVE} d="M50 30 h22 v14 h-22 Z"/>
        <path {...common} fill={RED} d="M100 15 H140 V27 H100 Z"/>
        <path {...common} fill={OUTLINE} d="M106 19 h4 v4 h-4 Z M116 19 h4 v4 h-4 Z M126 19 h4 v4 h-4 Z"/>
        <path {...common} fill={CREAM} d="M140 18 H164 V24 H140 Z"/>
        <path {...common} fill="none" d="M120 27 l-8 16 M128 27 l8 16"/>
    </svg>
);

const Rocket = () => (
    <svg viewBox="0 0 170 50" aria-hidden="true">
        <rect {...common} x="8" y="14" width="150" height="16" rx="5" fill={OLIVE}/>
        <path {...common} fill={CREAM} d="M2 12 h12 v20 h-12 Z M150 12 h14 v20 h-14 Z"/>
        <path {...common} fill={CREAM} d="M60 30 h12 l-3 14 h-10 Z"/>
        <path {...common} fill={CREAM} d="M92 30 h10 l-2 10 h-9 Z"/>
        <rect x="120" y="14" width="6" height="16" fill={RED}/>
    </svg>
);

const Revolver = () => (
    <svg viewBox="0 0 120 50" aria-hidden="true">
        <path {...common} fill={RED} d="M24 22 h16 l-8 24 H18 l6 -16 l-4 -2 Z"/>
        <rect {...common} x="34" y="12" width="26" height="16" rx="5" fill={CREAM}/>
        <path {...common} fill="none" d="M40 14 v12 M47 14 v12 M54 14 v12"/>
        <path {...common} fill={CREAM} d="M60 15 H108 V22 H60 Z"/>
        <path {...common} fill={CREAM} d="M102 10 h4 v5 h-4 Z"/>
        <path {...common} fill="none" d="M38 28 q2 8 -6 8"/>
    </svg>
);

const Flamethrower = () => (
    <svg viewBox="0 0 170 50" aria-hidden="true">
        <rect {...common} x="10" y="22" width="34" height="22" rx="10" fill={RED}/>
        <path {...common} fill={CREAM} d="M30 12 H96 V26 H30 Z"/>
        <path {...common} fill={CREAM} d="M96 15 H140 V22 H96 Z"/>
        <path {...common} fill={OUTLINE} d="M140 12 h10 v13 h-10 Z"/>
        <path {...common} fill="#ffb347" d="M152 18 q10 -10 14 0 q-6 8 -14 0 Z"/>
        <path {...common} fill={CREAM} d="M56 26 h12 l-4 14 h-11 Z"/>
    </svg>
);

const LASER_RED = '#ff3b3b';

const Laser = () => (
    <svg viewBox="0 0 170 50" aria-hidden="true">
        <path {...common} fill={CREAM} d="M4 20 L32 14 V30 L8 34 Z"/>
        <path {...common} fill={CREAM} d="M32 10 H118 Q126 10 126 18 V30 H32 Z"/>
        <rect {...common} x="44" y="17" width="66" height="6" rx="3" fill={LASER_RED}/>
        <path {...common} fill={CREAM} d="M52 30 h14 l-5 14 h-13 Z"/>
        <path {...common} fill={OUTLINE} d="M126 15 H158 V25 H126 Z"/>
        <circle cx="160" cy="20" r="5" fill={LASER_RED} stroke={OUTLINE} strokeWidth="2"/>
    </svg>
);

export const GUN_ICONS = {
    [GUN_TYPE.REVOLVER]: Revolver,
    [GUN_TYPE.FLAMETHROWER]: Flamethrower,
    [GUN_TYPE.LASER]: Laser,
    [GUN_TYPE.SNIPER]: Sniper,
    [GUN_TYPE.MACHINE_GUN]: MachineGun,
    [GUN_TYPE.ROCKET]: Rocket,
    [GUN_TYPE.PISTOL]: Pistol,
    [GUN_TYPE.AK47]: Ak,
    [GUN_TYPE.GUN]: Shotgun,
    [GUN_TYPE.PLASMA]: Plasma,
};
