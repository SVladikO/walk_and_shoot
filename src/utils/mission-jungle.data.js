import {ENEMY_KIND} from './types';
import {generatedLevel} from './level-generator';

/**
 * Mission "Jungle Raid": 15 levels under the canopy, mossy temple stones for walls.
 * Same rules as the other missions (see mission.data.js): level N brings gun N (1-10),
 * levels 11-15 are the endgame. Maps are seeded (level-generator.js), so they never change.
 * Animals of the jungle: jaguars, sloth bears and forest elephants.
 */
const {
    PISTOL, REVOLVER, AK47, SHOTGUN, MACHINE_GUN, FLAMER, PLASMA, SNIPER, ROCKETEER, LASER, BOSS,
    JAGUAR, SLOTH_BEAR, FOREST_ELEPHANT,
} = ENEMY_KIND;

export const JUNGLE_LEVELS = [
    generatedLevel({
        name: 'Jungle Edge', seed: 3001, scale: 1.5, parTime: 60,
        brief: 'Smugglers guard the trail into the jungle. They watch the trail, not the bushes.',
        units: {
            a: {kind: PISTOL, count: 2, facing: 'E'},
            b: {kind: PISTOL, count: 2, move: 'patrol', facing: 'W'},
        },
    }),
    generatedLevel({
        name: 'River Crossing', seed: 3002, scale: 1.5, parTime: 80,
        brief: 'Jaguars hunt by the river. One smuggler has a revolver: take it.',
        units: {
            J: {kind: JAGUAR, count: 2, facing: 'E'},
            a: {kind: PISTOL, count: 2, move: 'patrol'},
            r: {kind: REVOLVER, count: 2, facing: 'S', scan: true},
        },
    }),
    generatedLevel({
        name: 'Bamboo Grove', seed: 3003, scale: 1.75, parTime: 105,
        brief: 'Sloth bears sleep in the bamboo. The gang carries AK-47s now.',
        units: {
            S: {kind: SLOTH_BEAR, count: 2, move: 'patrol'},
            r: {kind: REVOLVER, count: 3, facing: 'S', onSpot: 'chase'},
            a: {kind: AK47, count: 2, facing: 'W', scan: true},
        },
    }),
    generatedLevel({
        name: 'Temple Steps', seed: 3004, scale: 2, parTime: 140,
        brief: 'Forest elephants walk the old temple. Take a shotgun from the gang.',
        units: {
            E: {kind: FOREST_ELEPHANT, count: 3, move: 'patrol'},
            a: {kind: AK47, count: 3, facing: 'S'},
            g: {kind: SHOTGUN, count: 2, facing: 'W', onSpot: 'chase'},
        },
    }),
    generatedLevel({
        name: "Smugglers' Camp", seed: 3005, scale: 2, parTime: 160,
        brief: 'The camp where the goods are hidden. Machine guns cover the tents.',
        units: {
            g: {kind: SHOTGUN, count: 3, facing: 'S', onSpot: 'chase'},
            m: {kind: MACHINE_GUN, count: 3, move: 'patrol'},
        },
    }),
    generatedLevel({
        name: 'Mangrove Swamp', seed: 3006, scale: 2.25, parTime: 180,
        brief: 'Flamers burn their way through the swamp. Bears hide in the roots.',
        units: {
            S: {kind: SLOTH_BEAR, count: 2, move: 'patrol'},
            m: {kind: MACHINE_GUN, count: 3, facing: 'W', scan: true},
            f: {kind: FLAMER, count: 3, facing: 'N'},
        },
    }),
    generatedLevel({
        name: 'Waterfall', seed: 3007, scale: 2.5, parTime: 225,
        brief: 'The noise of the water hides your steps, and theirs. Plasma gunners above the falls.',
        units: {
            J: {kind: JAGUAR, count: 3, move: 'patrol'},
            f: {kind: FLAMER, count: 3, onSpot: 'chase'},
            q: {kind: PLASMA, count: 3, facing: 'W', scan: true},
        },
    }),
    generatedLevel({
        name: 'Lost Temple', seed: 3008, scale: 2.5, parTime: 250,
        brief: 'Snipers in the temple towers. Get close before they see you.',
        units: {
            q: {kind: PLASMA, count: 4, facing: 'S'},
            s: {kind: SNIPER, count: 3, facing: 'W', scan: true},
        },
        health: 3,
    }),
    generatedLevel({
        name: 'Canopy Bridges', seed: 3009, scale: 2.75, parTime: 300,
        brief: 'Rope bridges over the trees. Rocketeers wait on the platforms.',
        units: {
            E: {kind: FOREST_ELEPHANT, count: 2, move: 'patrol'},
            S: {kind: SLOTH_BEAR, count: 1, move: 'patrol'},
            s: {kind: SNIPER, count: 3, facing: 'W', scan: true},
            k: {kind: ROCKETEER, count: 4, facing: 'S'},
        },
    }),
    generatedLevel({
        name: 'Jungle Lab', seed: 3010, scale: 3, parTime: 360,
        brief: 'A hidden lab in the green. Laser troopers guard it: take a laser rifle.',
        units: {
            J: {kind: JAGUAR, count: 2, facing: 'E'},
            k: {kind: ROCKETEER, count: 4, facing: 'W', scan: true},
            z: {kind: LASER, count: 4, facing: 'S'},
        },
        health: 3,
    }),
    generatedLevel({
        name: 'Overgrown Airstrip', seed: 3011, scale: 2.75, parTime: 380,
        brief: 'The gang flies its goods out from here. Jaguars sleep under the wings.',
        units: {
            J: {kind: JAGUAR, count: 3, move: 'patrol'},
            k: {kind: ROCKETEER, count: 4, facing: 'W', scan: true},
            z: {kind: LASER, count: 4, facing: 'S'},
            p: {kind: PLASMA, count: 3, move: 'patrol', onSpot: 'chase'},
        },
    }),
    generatedLevel({
        name: 'Snake River', seed: 3012, scale: 2.75, parTime: 400,
        brief: 'Boats on the river, snipers on the banks. Bears fish in the shallows.',
        units: {
            S: {kind: SLOTH_BEAR, count: 3, move: 'patrol'},
            s: {kind: SNIPER, count: 4, facing: 'W', scan: true},
            m: {kind: MACHINE_GUN, count: 4, move: 'patrol'},
            f: {kind: FLAMER, count: 3, facing: 'N', onSpot: 'chase'},
        },
    }),
    generatedLevel({
        name: 'Ruined City', seed: 3013, scale: 3, parTime: 420,
        brief: 'A city the jungle ate long ago. Elephants walk its streets.',
        units: {
            E: {kind: FOREST_ELEPHANT, count: 3, move: 'patrol'},
            z: {kind: LASER, count: 5, facing: 'S', scan: true},
            k: {kind: ROCKETEER, count: 4, facing: 'W'},
            q: {kind: PLASMA, count: 3, move: 'patrol'},
        },
        health: 3,
    }),
    generatedLevel({
        name: 'Green Hell', seed: 3014, scale: 3, parTime: 450,
        brief: 'The thickest jungle and the hardest guards. Every step counts.',
        units: {
            J: {kind: JAGUAR, count: 2, move: 'patrol'},
            S: {kind: SLOTH_BEAR, count: 2, move: 'patrol'},
            s: {kind: SNIPER, count: 4, facing: 'W', scan: true},
            z: {kind: LASER, count: 5, facing: 'S'},
            f: {kind: FLAMER, count: 3, onSpot: 'chase'},
        },
        health: 3,
    }),
    generatedLevel({
        name: 'Temple of the Boss', seed: 3015, scale: 3, parTime: 500,
        brief: 'The gang bosses hide in the great temple. End the smuggling for good.',
        units: {
            J: {kind: JAGUAR, count: 2, move: 'patrol'},
            z: {kind: LASER, count: 6, facing: 'W', scan: true},
            k: {kind: ROCKETEER, count: 5, facing: 'S'},
            s: {kind: SNIPER, count: 3, facing: 'W', scan: true},
            X: {kind: BOSS, count: 2, far: true, facing: 'W'},
        },
        health: 4, damage: 2,
    }),
];
