# Playtest: Mission 1 "Stop the Gangsters" (desert, 15 levels)

Played on 2026-12-15 by an automated bot (Claude), with real keyboard and mouse input in a visible browser.

**Caveat:** the bot reads game state directly: every enemy position, including those behind walls. It has information a human player doesn't, so the game is harder for people than these numbers suggest.

Final result: **MISSION COMPLETE ★★★**. The bot died 16 times in total, counting tries cut short to fix and restart the bot.

## Results per level (final run)

| # | Level | Time | Kills* | Accuracy | Health left | Tries |
|---|---|---|---|---|---|---|
| 1 | Dusty Outskirts | 0:22 | 6 | 48% | 98% | 1 |
| 2 | Tiger Ravine | 0:16 | 4 | 44% | 75% | 1 |
| 3 | Bear Hills | 0:36 | 6 | 56% | 96% | 1 |
| 4 | Elephant Crossing | 0:46 | 10 | 62% | 100% | 1 |
| 5 | Old Town | 0:42 | 11 | 60% | 100% | 1 |
| 6 | Market Square | 0:49 | 17 | 39% | 62% | 1 |
| 7 | Canyon Pass | 0:56 | 19 | 61% | 100% | 1 |
| 8 | Gang Warehouse | 2:00 | 23 | 52% | 100% | 1 |
| 9 | Hunting Camp | 0:43 | 30 | 50% | 100% | 1 |
| 10 | Boss Hideout | 1:01 | 36 | 59% | 100% | 1 |
| 11 | Oasis Ambush | 2:32 | 25 | 56% | 100% | 2 |
| 12 | Canyon Convoy | 1:39 | 30 | 61% | 100% | 1 |
| 13 | Sandstorm Depot | 1:48 | 26 | 57% | 90% | 2 |
| 14 | Scorpion Pass | 2:15 | 28 | 69% | 100% | 3 |
| 15 | Gang Fortress | 2:46 | 34 | 59% | 87% | 2 |

\*Kills include animals. Level 15 was 30 gangsters and 4 animals.

Levels 6, 11, 13 and 15 also had earlier tries in older versions of the bot. The "Tries" column counts only the final run.

## Levels

- **The difficulty jumps sharply at Level 11.** Levels 1–10 all went first try. Every death in the final runs came on 11–15, which also took 1:40–2:45 each, against under a minute for most of the first ten.
- **Level 8 is out of line.** Gang Warehouse took 2:00, while Level 9 had more kills and took 0:43. The layout seems to slow you down more than the enemies do.
- **Par times are loose.** Level 1: 0:21 against a par of 1:15. Level 15: 2:45 against a par of 10:25. Time stars come almost free.
- **"Health left" doesn't say much.** It was 100% on 9 of 15 levels, because a bottle refills health completely and bottles are plentiful. It shows whether you had a bottle at the end more than how well you played.
- **The exit door rising on the last body works well.** It makes the ending feel like a payoff, not a walk back.

## Guns

- **You get a lot of guns.** By Level 15 all 10 slots were full.
- **The Flamethrower is a trap.** It has 90 rounds but only 260 px range, while gangsters shoot from 400–700 px. Switching to it on pickup means hitting nothing while getting shot. It may need a range indicator or a different place in the order.
- **The Laser rifle looks too strong.** On paper it has 60 damage and 1400 px range, against the Pistol's 5 damage. Late fights were mostly about reaching the enemy, not shooting them. That's from the stats; hits per gun weren't measured.
- **Player and enemy guns were not symmetric during this playtest.** Enemy copies kept range and fire rate but dealt about 3–10× less damage (machine gun 22 against 2, laser 60 against 6, rocket 100 against 10). **Fixed afterwards:** enemies now use the player's guns as they are, so all the results above were played with the old, weaker enemy guns.
- **Grenades are very strong and too plentiful.** They fly over walls, so a gangster behind cover is an easy kill. The bot finished with 14 grenades unused.
- **The Rocket launcher was never used** (the bot skipped it on purpose), so it wasn't evaluated.

## Enemies

- **Enemy guns are weak; burst damage came from elsewhere.** Enemy guns deal much less damage than the player's (`src/utils/gun.js:236-248`; for example the machine gun does 22 for the player but 2 for an enemy, and the laser 60 against 6). Gunfire was steady chip damage of about 2 per hit. Most deaths came from big hits of 20–50, often with no enemy in sight. The bot didn't record damage sources, so these are candidates, not confirmed:
  - **Lightning gift in blue zones:** 80 → 60 → 40 matches "half of current health in two strikes", and the bot walked through gift zones without checking.
  - **Grenades:** a 63 → 13 drop is exactly a full 50-damage blast, from an enemy's grenade or the bot's own.
  - **Animals:** tiger 20, bear 25, elephant 30.

  Unseen damage is what made the late levels hard, and a human will find it unfair unless the cause is clearer. The hit-direction marks help.
- **Hits cancel a drink in progress.** Drinking during a fight wastes the bottle. That's a good tension, but nothing in the game explains it.
- **Calm gangsters are easy.** The slow-turning view cone lets you sneak up on them or grenade them. The early levels play like a stealth game, and that works well.
- **The animals are the best part of the design.** Elephants are peaceful until hurt, and then the whole herd attacks. The bot died once by shooting one. Animals fighting gangsters makes the world feel alive. Tigers and bears were a minor threat in practice.
- **Quicksand kills instantly.** That's harsh on late levels, which have more of it.

## Was it interesting?

Yes, as a puzzle. Each failure taught a real rule of the game: elephant herds stick together, the door rises on the body, damage can come from sources you can't see, quicksand is instant death. Every one of those deaths had a clear cause to act on.

## Suggestions

1. Smooth out the jump from Level 10 to Level 11.
2. Make the source of unseen damage clear (lightning gift, grenade, animal), e.g. with a short label on the hit.
3. Reduce how many grenades gangsters drop.
4. Tighten par times, so time stars mean something.
5. Show the gun's range when switching, especially for the Flamethrower and Shotgun.
6. Make "Health left" reflect damage taken across the level, not only health at the exit.
