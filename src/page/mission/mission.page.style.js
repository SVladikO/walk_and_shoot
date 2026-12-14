import styled, {css, keyframes} from 'styled-components';
import {colors, displayFont} from '../../utils/theme';

const button = css`
    ${displayFont};
    cursor: pointer;
    border-radius: 8px;
    padding: 6px 18px;
    font-size: 26px;
    line-height: 1.1;
    transition: filter 0.15s, transform 0.1s;

    &:hover:not(:disabled) {
        filter: brightness(1.12);
    }

    &:active:not(:disabled) {
        transform: translateY(1px);
    }

    &:disabled {
        cursor: not-allowed;
        opacity: 0.45;
    }
`;

export const Wrapper = styled.div`
    min-height: 100vh;
    box-sizing: border-box;
    padding: 32px 48px 60px;
    color: ${colors.cream};
    background: ${p => ({snow: '#1d3346', jungle: '#1c3320'})[p.$theme] || colors.bg};
    ${displayFont};
    display: flex;
    flex-direction: column;
    gap: 18px;

    & > * {
        width: 100%;
        max-width: 1300px;
        margin-left: auto;
        margin-right: auto;
    }
`;

export const Header = styled.div`
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    gap: 20px;
`;

export const Title = styled.h1`
    ${displayFont};
    margin: 0;
    font-size: clamp(44px, 7vw, 96px);
    line-height: 0.95;
    font-style: italic;
    text-shadow: 3px 3px 0 ${colors.red}, 6px 6px 0 ${colors.redDark};
    transform: skewX(-6deg);
    transform-origin: left;
`;

export const Subtitle = styled.div`
    font-size: 22px;
    color: ${colors.sand};
`;

export const BackButton = styled.button`
    ${button};
    background: transparent;
    color: ${colors.cream};
    border: 2px solid ${colors.cream};
`;

export const Roadmap = styled.div`
    position: relative;
    background: ${p => ({
        snow: 'radial-gradient(circle at 20% 30%, #ffffff, #dfe9f2 60%, #c9d9e8)',
        jungle: 'radial-gradient(circle at 25% 30%, #8fb257, #5d7a37 60%, #3f5a26)',
    })[p.$theme] || colors.sand};
    border: 4px solid ${colors.cream};
    border-radius: 12px;
    box-shadow: 0 6px 0 rgba(0, 0, 0, 0.25);
    overflow: hidden;
`;

export const MapPath = styled.svg`
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;

    path {
        fill: none;
        stroke-linecap: round;
        vector-effect: non-scaling-stroke;
    }

    .road-edge {
        stroke: ${p => ({snow: '#5f7f9c', jungle: '#3a2a16'})[p.$theme] || colors.brickDark};
        stroke-width: 26px;
    }

    .road {
        stroke: ${p => ({snow: '#a9c2d8', jungle: '#9c7a48'})[p.$theme] || '#d79a68'};
        stroke-width: 20px;
    }

    .road-dash {
        stroke: ${colors.cream};
        stroke-width: 3px;
        stroke-dasharray: 10 12;
    }
`;

const pulse = keyframes`
    0%, 100% { box-shadow: 0 0 0 0 rgba(224, 51, 43, 0.7), 0 4px 0 ${colors.ink}; }
    50% { box-shadow: 0 0 0 12px rgba(224, 51, 43, 0), 0 4px 0 ${colors.ink}; }
`;

export const Node = styled.button`
    ${displayFont};
    position: absolute;
    transform: translate(-50%, -50%);
    width: clamp(40px, 5vw, 60px);
    height: clamp(40px, 5vw, 60px);
    border-radius: 50%;
    font-size: clamp(20px, 2.6vw, 32px);
    cursor: pointer;
    color: ${colors.cream};
    background: ${p => p.$completed ? colors.ink : colors.red};
    border: 3px solid ${p => p.$selected ? '#f3b33d' : colors.cream};
    box-shadow: 0 4px 0 ${colors.ink};
    transition: transform 0.15s;

    ${p => p.$selected && css`
        transform: translate(-50%, -50%) scale(1.15);
    `}

    ${p => p.$current && css`
        animation: ${pulse} 1.6s infinite;
    `}

    &:disabled {
        cursor: not-allowed;
        background: #8a7a66;
        font-size: clamp(14px, 1.6vw, 20px);
    }
`;

export const NodeStars = styled.span`
    position: absolute;
    top: 100%;
    left: 50%;
    transform: translateX(-50%);
    margin-top: 6px;
    font-size: 16px;
    white-space: nowrap;
    color: #f3b33d;
    text-shadow: 1px 1px 0 ${colors.ink};
`;

export const DetailsPanel = styled.div`
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    flex-wrap: wrap;
    gap: 20px;
    padding: 18px 24px;
    color: ${colors.ink};
    background: ${colors.cream};
    border-radius: 12px;
    box-sizing: border-box;

    ${Subtitle} {
        color: ${colors.redDark};
    }

    & > div:last-child {
        display: flex;
        flex-direction: column;
        align-items: flex-end;
        gap: 8px;
    }
`;

export const DetailsTitle = styled.div`
    font-size: 42px;
    line-height: 1;
`;

export const Brief = styled.p`
    margin: 6px 0;
    font-family: system-ui, sans-serif;
    font-size: 15px;
    letter-spacing: 0;
`;

export const Chips = styled.div`
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
`;

export const Chip = styled.span`
    padding: 2px 10px;
    font-size: 18px;
    border-radius: 999px;
    color: ${colors.cream};
    background: ${p => p.$health ? '#2c7a3f' : p.$damage ? '#c46a0c' : p.$animal ? colors.brick : colors.ink};
`;

export const PlayButton = styled.button`
    ${button};
    font-size: 34px;
    padding: 8px 48px;
    color: ${colors.cream};
    background: ${colors.red};
    border: 2px solid ${colors.ink};
`;

export const Section = styled.div`
    display: flex;
    align-items: center;
    gap: 20px;
    margin-top: 10px;

    h2 {
        ${displayFont};
        margin: 0;
        font-size: 38px;
        font-style: italic;
    }

    &::after {
        content: '';
        order: 1;
        flex: 1;
        height: 2px;
        background: ${colors.cream};
        opacity: 0.8;
    }

    button {
        order: 2;
    }
`;

export const ResetButton = styled.button`
    ${button};
    font-size: 20px;
    background: transparent;
    color: ${colors.cream};
    border: 2px solid rgba(246, 233, 207, 0.5);
`;

export const Table = styled.table`
    border-collapse: collapse;
    font-size: 20px;
    color: ${colors.ink};
    background: ${colors.cream};
    border-radius: 12px;
    overflow: hidden;

    th, td {
        padding: 8px 12px;
        text-align: left;
        white-space: nowrap;
    }

    th {
        color: ${colors.cream};
        background: ${colors.ink};
        font-weight: normal;
    }

    td {
        font-variant-numeric: tabular-nums;
        border-top: 1px dashed rgba(20, 48, 51, 0.2);
    }

    tbody tr {
        cursor: pointer;
    }

    tbody tr:hover,
    tbody tr[data-selected="true"] {
        background: rgba(243, 179, 61, 0.3);
    }
`;

export const StatusCell = styled.td`
    color: ${p => ({Complete: '#2c7a3f', Open: colors.redDark, Locked: '#8a7a66'})[p.$status]};
`;
