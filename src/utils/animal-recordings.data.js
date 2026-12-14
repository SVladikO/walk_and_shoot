/**
 * Real animal recordings (CC0, from freesound.org - see public/sound/animals/CREDITS.txt):
 * ANIMAL_RECORDING_CHOICES[event][voice] = [{file, title}, ...]: three to choose from for each voice (ten for the
 * wolf attack, public/sound/wolf/).
 * Which one plays is set in ANIMAL_RECORDINGS (animal-sounds.js).
 */
export const ANIMAL_RECORDING_CHOICES = {
    attack: {
        WOLF: [
            {file: 'wolf/wolf_1.mp3', title: 'Dog bark, deep (Barking 1)'},
            {file: 'wolf/wolf_2.mp3', title: 'Dog bark, deep (Barking 2)'},
            {file: 'wolf/wolf_3.mp3', title: 'Dog bark, double (Barking 3)'},
            {file: 'wolf/wolf_4.mp3', title: 'Dog bark, deep (Barking 5)'},
            {file: 'wolf/wolf_5.mp3', title: 'Dog bark, short (Barking 4)'},
            {file: 'wolf/wolf_6.mp3', title: 'Single dog bark'},
            {file: 'wolf/wolf_7.mp3', title: 'Dog snarl'},
            {file: 'wolf/wolf_8.mp3', title: 'Beast snarling'},
            {file: 'wolf/wolf_9.mp3', title: 'Wolf growling (Lobo gruñendo)'},
            {file: 'wolf/wolf_10.mp3', title: 'Beast growl'},
        ],
        RACCOON: [
            {file: 'animals/raccoon_attack_1.mp3', title: '180907 Raccoons, hiss growl sniff attack TORONTO.f'},
            {file: 'animals/raccoon_attack_2.mp3', title: 'Angry Raccoon'},
            {file: 'animals/raccoon_attack_3.mp3', title: '180530 Raccoons, scream growl bark whine, falls ou'},
        ],
        RAT: [
            {file: 'animals/rat_attack_1.mp3', title: 'Rat.ogg'},
            {file: 'animals/rat_attack_2.mp3', title: 'rat-squeak.wav'},
            {file: 'animals/rat_attack_3.mp3', title: 'squeak.wav'},
        ],
        TIGER: [
            {file: 'animals/tiger_attack_1.mp3', title: 'Tiger roar female'},
            {file: 'animals/tiger_attack_2.mp3', title: 'Tiger Roar'},
            {file: 'animals/tiger_attack_3.mp3', title: 'tiger, roar, growl, wild'},
        ],
        BEAR: [
            {file: 'animals/bear_attack_1.mp3', title: 'R19-13-Bear Roaring.wav'},
            {file: 'animals/bear_attack_2.mp3', title: 'bear_mad.wav'},
            {file: 'animals/bear_attack_3.mp3', title: 'Bear Angry Growl'},
        ],
        ELEPHANT: [
            {file: 'animals/elephant_attack_1.mp3', title: 'Angry Elephant.aiff'},
            {file: 'animals/elephant_attack_2.mp3', title: 'Elephant Trumpets Growls.flac'},
            {file: 'animals/elephant_attack_3.mp3', title: 'R01-34-Elephant trumpet.wav'},
        ],
    },
    flee: {
        WOLF: [
            {file: 'animals/wolf_flee_1.mp3', title: 'Dog Long Greeting Yelp'},
            {file: 'animals/wolf_flee_2.mp3', title: 'bark yelp dog small int.flac'},
            {file: 'animals/wolf_flee_3.mp3', title: 'Dog\'s Yelping 7'},
        ],
        RACCOON: [
            {file: 'animals/raccoon_flee_1.mp3', title: 'racoon gecker.wav'},
            {file: 'animals/raccoon_flee_2.mp3', title: '230127 Raccoon calls, noisy world, EMT272s, roof,'},
            {file: 'animals/raccoon_flee_3.mp3', title: '120827 Raccoon, bark, screech, yelp, squeal, backy'},
        ],
        RAT: [
            {file: 'animals/rat_flee_1.mp3', title: 'Rodents - Brown Rats; Several Babies Squeaking, Cl'},
            {file: 'animals/rat_flee_2.mp3', title: 'Rats.mp3'},
            {file: 'animals/rat_flee_3.mp3', title: 'ratSqueak.wav'},
        ],
    },
    die: {
        WOLF: [
            {file: 'animals/wolf_die_1.mp3', title: 'dog small whimper +run.flac'},
            {file: 'animals/wolf_die_2.mp3', title: 'dog crying.wav'},
            {file: 'animals/wolf_die_3.mp3', title: 'Dog whine'},
        ],
        RACCOON: [
            {file: 'animals/raccoon_die_1.mp3', title: '180530 Raccoons, scream growl bark whine, falls ou'},
            {file: 'animals/raccoon_die_2.mp3', title: '120827 Raccoon, bark, screech, yelp, squeal, backy'},
            {file: 'animals/raccoon_die_3.mp3', title: 'Angry Raccoon'},
        ],
        RAT: [
            {file: 'animals/rat_die_1.mp3', title: '16_Ratón_chillando.wav'},
            {file: 'animals/rat_die_2.mp3', title: 'Screech'},
            {file: 'animals/rat_die_3.mp3', title: 'ratty squeaks.wav'},
        ],
        TIGER: [
            {file: 'animals/tiger_die_1.mp3', title: 'Tiger Growl'},
            {file: 'animals/tiger_die_2.mp3', title: 'Angry tiger.wav'},
            {file: 'animals/tiger_die_3.mp3', title: 'tiger, roar, growl, wild'},
        ],
        BEAR: [
            {file: 'animals/bear_die_1.mp3', title: 'Grizzly Bear growl eating'},
            {file: 'animals/bear_die_2.mp3', title: 'Bear Angry Growl'},
            {file: 'animals/bear_die_3.mp3', title: 'Growl'},
        ],
        ELEPHANT: [
            {file: 'animals/elephant_die_1.mp3', title: 'elephant_sad.wav'},
            {file: 'animals/elephant_die_2.mp3', title: 'elephant-screaming-0-25'},
            {file: 'animals/elephant_die_3.mp3', title: 'Elephant scream.wav'},
        ],
    },
};
