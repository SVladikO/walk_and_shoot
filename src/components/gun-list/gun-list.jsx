import {useDispatch, useSelector} from 'react-redux';

import {Ammo, Damage, KeyHint, ModeSwitch, Slot, SlotColumn, Wrapper} from './gun-list.style'
import {GUN_ICONS} from './gun-icons';

import {game} from '../../utils/game';
import {WEAPONS} from "../../utils/gun";
import {setIsAutoShoot} from "../../features/app.slice";

// One bullet for single mode, a burst of three for auto.
const BulletsIcon = ({count}) => (
    <svg viewBox={`0 0 ${count * 8} 16`} aria-hidden="true">
        {Array.from({length: count}, (_, i) => (
            <path key={i} transform={`translate(${i * 8} 0)`} fill="currentColor"
                  d="M1 16 V7 Q1 1 3.5 0 Q6 1 6 7 V16 Z"/>
        ))}
    </svg>
);

/**
 * Short damage label: "20", "14×5" for several bullets per shot, plus fire / freeze effects.
 */
function damageLabel(weapon) {
    const bullets = weapon.shoot(0, () => ({})).length;
    let label = bullets > 1 ? `${weapon.damage}×${bullets}` : `${weapon.damage}`;
    if (weapon.burnTime) label += ' 🔥';
    if (weapon.freezeTime) label += ` ❄${weapon.freezeTime / 1000}s`;
    if (weapon.splash) label += ' 💥';
    return label;
}

/**
 * Header switcher between single (one shot per click) and auto (hold to fire) mode.
 */
function ShootModeSwitch() {
    const dispatch = useDispatch();
    const isAutoShoot = useSelector(state => state.app.isAutoShoot);

    return (
        <ModeSwitch
            type="button"
            $auto={isAutoShoot}
            role="switch"
            aria-checked={!!isAutoShoot}
            title={isAutoShoot ? 'Auto fire: hold to shoot. Click for single' : 'Single fire: one shot per click. Click for auto'}
            onClick={() => dispatch(setIsAutoShoot(!isAutoShoot))}
        >
            <BulletsIcon count={isAutoShoot ? 3 : 1}/>
            <span>{isAutoShoot ? 'AUTO' : 'SINGLE'}</span>
        </ModeSwitch>
    );
}

/**
 * Header gun slots + fire mode switcher. Clicking a slot (or pressing 1-9, 0) gives the player that gun.
 * Mission levels: only guns of this level are shown (levelGuns), the ones not taken yet are locked.
 * onPick: pick mode (the gun choice before a level) - a click calls onPick(weapon), no fire mode switch.
 */
export default function GunList({weaponType, bulletAmount, ownedGuns = [], levelGuns = null, onPick = null}) {
    return (
        <Wrapper>
            {WEAPONS.map((weapon, index) => {
                if (levelGuns && !levelGuns.has(weapon.type)) {
                    return null;
                }
                const Icon = GUN_ICONS[weapon.type];
                const isActive = weapon.type === weaponType;
                const isLocked = !ownedGuns.includes(weapon.type);
                const stats = `damage ${weapon.damage}${weapon.splash ? ' + blast' : ''} · range ${weapon.maxDistance}`
                    + ` · heard ${weapon.soundDistance} (${Math.round(weapon.soundDistance / 3)} through walls)`;

                return (
                    <SlotColumn key={weapon.type}>
                        <Slot
                            $active={isActive}
                            $locked={isLocked}
                            disabled={isLocked}
                            title={isLocked
                                ? `${weapon.name}: kill a gangster with this gun and take it`
                                : `${weapon.name} (key ${(index + 1) % 10}) · ${stats}`}
                            onMouseDown={e => e.preventDefault()}
                            onClick={() => onPick ? onPick(weapon) : game.setUserWeapon(weapon)}
                        >
                            <KeyHint>{isLocked ? '🔒' : (index + 1) % 10}</KeyHint>
                            <Icon/>
                            {isActive && (
                                <Ammo $empty={bulletAmount <= 0}>{bulletAmount}/{weapon.reloadBulletAmount}</Ammo>
                            )}
                        </Slot>
                        <Damage $locked={isLocked} title={`Damage: ${stats}`}>{damageLabel(weapon)}</Damage>
                    </SlotColumn>
                );
            })}
            {!onPick && <ShootModeSwitch/>}
        </Wrapper>
    )
}
