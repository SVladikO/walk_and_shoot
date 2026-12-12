import {useDispatch, useSelector} from 'react-redux';

import {Ammo, KeyHint, ModeSwitch, Slot, Wrapper} from './gun-list.style'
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
 * Header gun slots + fire mode switcher. Clicking a slot (or pressing 1-7) gives the player that gun.
 */
export default function GunList({weaponType, bulletAmount}) {
    return (
        <Wrapper>
            {WEAPONS.map((weapon, index) => {
                const Icon = GUN_ICONS[weapon.type];
                const isActive = weapon.type === weaponType;

                return (
                    <Slot
                        key={weapon.type}
                        $active={isActive}
                        title={`${weapon.name} (${index + 1}) · damage ${weapon.damage}${weapon.splash ? ' + blast' : ''} · range ${weapon.maxDistance}`}
                        onClick={() => game.setUserWeapon(weapon)}
                    >
                        <KeyHint>{index + 1}</KeyHint>
                        <Icon/>
                        {isActive && (
                            <Ammo $empty={bulletAmount <= 0}>{bulletAmount}/{weapon.reloadBulletAmount}</Ammo>
                        )}
                    </Slot>
                );
            })}
            <ShootModeSwitch/>
        </Wrapper>
    )
}
