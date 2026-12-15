import styled, {css, keyframes} from "styled-components";
import {colors, displayFont} from '../../utils/theme';

export const Wrapper = styled.div`
    overflow: hidden;
    background: #e8b27a;
`;

export const HeaderWrapper = styled.div`
    position: absolute;
    top: 6px;
    left: 6px;
    right: 6px;
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 6px;
    z-index: 1;
    pointer-events: none;

    & > * {
        pointer-events: auto;
    }
`;

export const LineGroup = styled.div`
    display: flex;
    gap: 4px;
    align-items: stretch;
`;

const panel = css`
    background: ${colors.bg};
    border: 2px solid ${colors.bgDark};
    border-radius: 5px;
    box-shadow: 0 2px 0 rgba(0, 0, 0, 0.3);
`;

export const Avatar = styled.canvas`
    ${panel};
    width: 35px;
    height: 35px;
    box-sizing: border-box;
    background: ${colors.bg};
`;

export const StatusPanel = styled.div`
    ${panel};
    ${displayFont};
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 2px;
    min-width: 130px;
    height: 35px;
    box-sizing: border-box;
    padding: 2px 7px;
    color: ${colors.cream};

    & > div:first-child {
        font-size: 14px;
        line-height: 1;
    }
`;

export const HealthRow = styled.div`
    display: flex;
    align-items: center;
    gap: 4px;

    svg {
        width: 11px;
        height: 11px;
        flex: none;
    }
`;

export const HealthBar = styled.div`
    position: relative;
    flex: 1;
    height: 8px;
    background: ${colors.cream};
    border: 1px solid ${colors.bgDark};
    border-radius: 5px;
    overflow: hidden;

    &::after {
        content: '';
        position: absolute;
        inset: 0;
        width: ${p => p.$value}%;
        background: ${p => p.$healing ? '#5cb85c' : colors.red};
        border-radius: 4px;
        transition: width 0.2s;
    }
`;

export const IconButton = styled.button`
    ${panel};
    display: flex;
    align-items: center;
    justify-content: center;
    width: 35px;
    height: 35px;
    box-sizing: border-box;
    padding: 0;
    cursor: pointer;
    transition: transform 0.1s;

    &:hover {
        transform: translateY(-2px) rotate(20deg);
    }

    svg {
        width: 20px;
        height: 20px;
    }

    color: ${colors.cream};
`;

// ------------------------------------------------------------ popups

export const Overlay = styled.div`
    position: absolute;
    inset: 0;
    z-index: 2;
    display: flex;
    align-items: center;
    justify-content: center;
    background: rgba(20, 41, 43, 0.55);

    ${p => p.$top && css`
        align-items: flex-start;   // on top of the screen, under the header
        padding-top: 60px;
        background: none;          // the level shows through
        pointer-events: none;      // the mouse still turns the player

        & > * {
            pointer-events: auto;
        }
    `}
`;

export const Popup = styled.div`
    ${displayFont};
    width: 420px;
    max-width: calc(100vw - 40px);
    padding: 24px 32px 28px;
    color: ${colors.ink};
    background: ${colors.cream};
    border: 4px solid ${colors.ink};
    border-radius: 12px;
    box-shadow: 0 8px 0 rgba(0, 0, 0, 0.35);
    display: flex;
    flex-direction: column;
    gap: 10px;
`;

export const Title = styled.div`
    ${displayFont};
    text-align: center;
    font-size: 48px;
    line-height: 1;
    margin: 0 0 10px;
    color: ${colors.cream};
    text-shadow: 2px 2px 0 ${colors.red}, 4px 4px 0 ${colors.ink};
    -webkit-text-stroke: 1px ${colors.ink};
`;

/** Under GAME OVER: what killed the player (a hazard). */
export const DeathCause = styled.div`
    text-align: center;
    font-size: 20px;
    margin: -6px 0 6px;
    color: ${colors.ink};
`;

export const SettingsItemWrapper = styled.label`
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 22px;
    padding: 4px 0;
    border-bottom: 1px dashed rgba(20, 48, 51, 0.25);
    cursor: pointer;
`;

export const Toggle = styled.button`
    position: relative;
    width: 52px;
    height: 28px;
    flex: none;
    cursor: pointer;
    border-radius: 14px;
    border: 2px solid ${colors.ink};
    background: ${p => p.$on ? colors.red : '#cdbfa5'};
    transition: background 0.15s;

    &::after {
        content: '';
        position: absolute;
        top: 2px;
        left: ${p => p.$on ? '26px' : '2px'};
        width: 20px;
        height: 20px;
        border-radius: 50%;
        background: ${colors.cream};
        border: 2px solid ${colors.ink};
        box-sizing: border-box;
        transition: left 0.15s;
    }
`;

export const MoreLessWrapper = styled.div`
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 22px;
    padding: 4px 0;

    & > div {
        display: flex;
        gap: 12px;
        align-items: center;
        font-size: 26px;
    }
`;

export const ButtonRow = styled.div`
    display: flex;
    gap: 12px;
    margin-top: 14px;

    & > button {
        flex: 1;
    }
`;

export const GameButton = styled.button`
    ${displayFont};
    cursor: pointer;
    font-size: 26px;
    line-height: 1.1;
    padding: 8px 16px;
    border-radius: 8px;
    border: 2px solid ${colors.ink};
    color: ${p => p.$primary ? colors.cream : colors.ink};
    background: ${p => p.$primary ? colors.red : 'transparent'};
    transition: filter 0.15s, transform 0.1s;

    &:hover {
        filter: brightness(1.1);
    }

    &:active {
        transform: translateY(1px);
    }

    ${p => p.$small && css`
        font-size: 22px;
        padding: 0;
        width: 36px;
        height: 36px;
    `}
`;

export const CanvasBoardWrapper = styled.div`
    position: relative;
    height: 100vh;
    overflow: hidden;
`;

export const CanvasBoard = styled.canvas`
    position: absolute;
    top: 0;
    left: 0;
`;

/** Map zoom buttons, bottom right over the board. */
/** Bottom left: MENU and play/pause buttons. */
/** Top right, next to the settings: back to the menu and play / pause. */
export const GamePanel = styled.div`
    ${panel};
    display: flex;
    align-items: center;
    gap: 4px;
    padding: 4px;
    color: ${colors.cream};

    button {
        ${displayFont};
        display: flex;
        align-items: center;
        justify-content: center;
        min-width: 34px;
        height: 30px;
        padding: 0 8px;
        font-size: 14px;
        line-height: 1;
        color: inherit;
        background: transparent;
        border: none;
        border-radius: 4px;
        cursor: pointer;

        &:hover:not(:disabled) {
            color: ${colors.sand};
            background: rgba(0, 0, 0, 0.15);
        }

        &:disabled {
            opacity: 0.35;
            cursor: default;
        }

        svg {
            width: 16px;
            height: 16px;
        }
    }
`;

/** Bottom center: the gun slots. */
export const GunDockWrapper = styled.div`
    position: absolute;
    left: 50%;
    bottom: 16px;
    transform: translateX(-50%);
    z-index: 1;
    max-width: calc(100% - 140px);   // clear of the zoom panel in the bottom-right corner
`;

export const PausedLabel = styled.div`
    ${displayFont};
    position: absolute;
    left: 50%;
    top: 50%;
    z-index: 1;
    transform: translate(-50%, -50%);
    padding: 8px 22px;
    font-size: 34px;
    letter-spacing: 2px;
    color: ${colors.cream};
    background: rgba(26, 20, 18, 0.6);
    border-radius: 6px;
    pointer-events: none;
`;

export const ZoomPanel = styled.div`
    ${panel};
    position: absolute;
    right: 16px;
    bottom: 16px;
    z-index: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    padding: 4px;
    color: ${colors.cream};

    button {
        width: 30px;
        height: 30px;
        padding: 0;
        font-size: 22px;
        line-height: 1;
        color: inherit;
        background: transparent;
        border: none;
        cursor: pointer;

        &:hover:not(:disabled) {
            color: ${colors.sand};
        }

        &:disabled {
            opacity: 0.35;
            cursor: default;
        }
    }

    span {
        font-size: 11px;
    }
`;

const bannerFade = keyframes`
    0% { opacity: 0; }
    10% { opacity: 1; }
    80% { opacity: 1; }
    100% { opacity: 0; visibility: hidden; }
`;

const noticeFade = keyframes`
    0% { opacity: 0; transform: translate(-50%, -8px); }
    8% { opacity: 1; transform: translate(-50%, 0); }
    85% { opacity: 1; }
    100% { opacity: 0; }
`;

/** Small message at the top of the game for 4 s, e.g. when the exit door opens. */
export const GameNotice = styled.div`
    position: absolute;
    top: 16px;
    left: 50%;
    z-index: 2;
    max-width: calc(100vw - 40px);
    padding: 7px 16px;
    font-family: system-ui, sans-serif;
    font-size: 14px;
    font-weight: 600;
    color: ${colors.cream};
    background: rgba(20, 41, 43, 0.9);
    border: 2px solid #8fd3ff;
    border-radius: 8px;
    box-shadow: 0 0 12px rgba(143, 211, 255, 0.45);
    pointer-events: none;
    animation: ${noticeFade} 4s ease forwards;
`;

/** Level name and brief, shown for a few seconds when a mission level starts: small, bottom left, it only fades. */
export const LevelBanner = styled.div`
    ${displayFont};
    position: absolute;
    bottom: 16px;
    left: 6px;
    z-index: 2;
    max-width: min(280px, calc(100vw - 40px));
    padding: 6px 14px 7px;
    text-align: left;
    color: ${colors.cream};
    background: rgba(20, 41, 43, 0.88);
    border: 2px solid ${colors.cream};
    border-radius: 6px;
    pointer-events: none;
    animation: ${bannerFade} 5s ease forwards;

    small {
        font-size: 9px;
        color: ${colors.sand};
    }

    div {
        font-size: 22px;
        line-height: 1;
        font-style: italic;
        text-shadow: 1px 1px 0 ${colors.red};
    }

    p {
        margin: 3px 0 0;
        font-family: system-ui, sans-serif;
        font-size: 8px;
        letter-spacing: 0;
    }
`;

export const ResultStars = styled.div`
    display: flex;
    justify-content: center;
    gap: 8px;
    font-size: 52px;
    line-height: 1;

    span {
        color: rgba(20, 48, 51, 0.2);
    }

    span[data-on="true"] {
        color: #f3b33d;
        text-shadow: 2px 2px 0 ${colors.ink};
    }
`;

export const ResultTable = styled.table`
    width: 100%;
    border-collapse: collapse;
    font-size: 22px;

    td {
        padding: 4px 0;
        border-bottom: 1px dashed rgba(20, 48, 51, 0.25);
    }

    td:last-child {
        text-align: right;
        font-variant-numeric: tabular-nums;
    }

    small {
        font-size: 16px;
        opacity: 0.6;
    }
`;

const healPulse = keyframes`
    0%, 100% { border-color: ${colors.bgDark}; }
    50% { border-color: #7ad36b; }
`;

/** Carried health bottles: click to drink. */
export const HudBottleButton = styled.button`
    ${panel};
    ${displayFont};
    display: flex;
    align-items: center;
    gap: 4px;
    height: 35px;
    box-sizing: border-box;
    padding: 2px 8px 2px 6px;
    cursor: pointer;
    color: ${colors.cream};
    font-size: 18px;
    transition: transform 0.1s;

    svg {
        width: 16px;
        height: 22px;
    }

    &:hover:not(:disabled) {
        transform: translateY(-1px);
        border-color: ${colors.cream};
    }

    &:disabled {
        cursor: default;
    }

    &:disabled svg {
        opacity: ${p => p.$healing ? 1 : 0.45};
    }

    ${p => p.$healing && css`
        animation: ${healPulse} 0.6s infinite;
    `}
`;

/** Grenades / mines left, with the key that uses them. */
export const ExplosiveCounter = styled.div`
    ${panel};
    ${displayFont};
    display: flex;
    align-items: center;
    gap: 4px;
    height: 35px;
    box-sizing: border-box;
    padding: 2px 8px 2px 6px;
    color: ${colors.cream};
    font-size: 18px;
    font-variant-numeric: tabular-nums;
    opacity: ${p => p.$empty ? 0.5 : 1};

    svg {
        width: 20px;
        height: 20px;
    }

    kbd {
        font-family: inherit;
        font-size: 13px;
        padding: 0 4px;
        border: 1px solid currentColor;
        border-radius: 3px;
        opacity: 0.7;
    }
`;

/** Grenades and mines, one under the other, in the top right corner: under the settings button. */
export const ExplosivesDockWrapper = styled.div`
    position: absolute;
    top: 53px;      // under the header row (MENU / pause is its tallest item) with a 6px gap
    right: 6px;     // right edges in line with the settings button
    z-index: 1;
    display: flex;
    flex-direction: column;
    align-items: stretch;
    gap: 4px;

    & > div {
        align-items: stretch;   // counters and tags of one width
    }
`;

/** The level number, top center over the board. */
export const LevelNumber = styled.div`
    ${panel};
    ${displayFont};
    position: absolute;
    top: 0;
    left: 50%;
    transform: translateX(-50%);
    height: 35px;
    box-sizing: border-box;
    display: flex;
    align-items: center;
    padding: 2px 14px;
    color: ${colors.cream};
    font-size: 20px;
    white-space: nowrap;
`;

/** Explosive counter with its damage tag under it, like the gun slots. */
export const ExplosiveColumn = styled.div`
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
`;

export const ExplosiveDamage = styled.span`
    ${displayFont};
    min-width: 54px;
    box-sizing: border-box;
    padding: 2px 3px;
    font-size: 10px;
    line-height: 1;
    text-align: center;
    white-space: nowrap;
    color: ${colors.cream};
    background: ${colors.bgDark};
    border-radius: 4px;
    opacity: 0.9;
`;

/** Seconds left of the x2 damage bottle. */
export const BoostTimer = styled.div`
    ${panel};
    ${displayFont};
    display: flex;
    align-items: center;
    gap: 4px;
    height: 35px;
    box-sizing: border-box;
    padding: 2px 8px 2px 6px;
    color: #f39a1e;
    font-size: 18px;
    font-variant-numeric: tabular-nums;

    svg {
        width: 12px;
        height: 18px;
    }
`;

/** Settings row with a 0-10 slider. $sub: a group's volume under the master one - smaller and moved in. */
export const VolumeRow = styled.label`
    display: grid;
    grid-template-columns: 1fr 150px 36px;
    align-items: center;
    gap: 10px;
    font-size: ${p => p.$sub ? 18 : 22}px;
    padding: ${p => p.$sub ? '2px 0 2px 18px' : '4px 0'};
    border-bottom: 1px dashed rgba(20, 48, 51, 0.25);

    input {
        width: 100%;
        accent-color: ${colors.red};
        cursor: pointer;
    }

    b {
        font-weight: normal;
        text-align: right;
        font-variant-numeric: tabular-nums;
    }
`;

/** Shooting range: control panel on the left. */
export const RangePanelWrapper = styled.div`
    ${panel};
    position: absolute;
    top: 56px;
    left: 6px;
    z-index: 1;
    width: 290px;
    max-height: calc(100vh - 130px);
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 10px;
    box-sizing: border-box;
    color: ${colors.cream};
    font-size: 13px;
    overflow: hidden;

    h3 {
        ${displayFont};
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin: 0;
        font-size: 20px;
        font-weight: normal;
    }

    label {
        ${displayFont};
        display: block;
        margin-bottom: 3px;
        font-size: 13px;
        opacity: 0.75;
    }

    select {
        width: 100%;
        padding: 4px;
        font-size: 13px;
        color: ${colors.ink};
        background: ${colors.cream};
        border: 2px solid ${colors.bgDark};
        border-radius: 4px;
    }
`;

export const RangeChips = styled.div`
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
`;

export const RangeChip = styled.button`
    ${displayFont};
    flex: ${p => p.$wide ? '1 1 100%' : '1'};
    padding: 4px 6px;
    font-size: 14px;
    text-align: ${p => p.$wide ? 'left' : 'center'};
    color: ${p => p.$on ? colors.ink : colors.cream};
    background: ${p => p.$on ? colors.sand : 'rgba(0, 0, 0, 0.2)'};
    border: 2px solid ${colors.bgDark};
    border-radius: 4px;
    cursor: pointer;

    &:hover {
        filter: brightness(1.1);
    }
`;

export const RangeActions = styled.div`
    display: flex;
    gap: 6px;

    button {
        ${displayFont};
        flex: 1;
        padding: 6px;
        font-size: 16px;
        color: ${colors.cream};
        background: rgba(0, 0, 0, 0.25);
        border: 2px solid ${colors.bgDark};
        border-radius: 4px;
        cursor: pointer;
    }

    button[data-primary] {
        background: ${colors.red};
    }

    button:hover {
        filter: brightness(1.1);
    }
`;

export const RangeResults = styled.div`
    min-height: 0;
    overflow-y: auto;

    table {
        width: 100%;
        border-collapse: collapse;
        font-size: 12px;
    }

    th {
        ${displayFont};
        font-weight: normal;
        text-align: left;
        opacity: 0.75;
        position: sticky;
        top: 0;
        background: ${colors.bg};
    }

    th, td {
        padding: 3px 4px;
        border-bottom: 1px solid rgba(0, 0, 0, 0.25);
    }

    td:nth-child(n + 3), th:nth-child(n + 3) {
        text-align: right;
        white-space: nowrap;
    }

    p {
        margin: 4px 0;
        opacity: 0.7;
    }
`;

export const RangeCollapsed = styled.button`
    ${panel};
    ${displayFont};
    position: absolute;
    top: 56px;
    left: 6px;
    z-index: 1;
    padding: 6px 12px;
    font-size: 16px;
    color: ${colors.cream};
    cursor: pointer;
`;

/** Gun choice before a level: a small panel on top of the screen holding one row of gun slots. */
export const GunPickPanel = styled.div`
    ${panel};
    ${displayFont};
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
    padding: 8px 12px 10px;
    color: ${colors.cream};
    font-size: 18px;
`;
