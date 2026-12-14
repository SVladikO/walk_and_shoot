import styled, {css} from 'styled-components';
import {colors, displayFont} from '../../utils/theme';

export {colors};

// Subtle wavy lines like on the poster background.
const wavesPattern = encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" width="240" height="120" viewBox="0 0 240 120">
  <g fill="none" stroke="#ffffff" stroke-opacity="0.06" stroke-width="2">
    <path d="M0 20 C 40 0, 80 40, 120 20 S 200 0, 240 20"/>
    <path d="M0 60 C 40 40, 80 80, 120 60 S 200 40, 240 60"/>
    <path d="M0 100 C 40 80, 80 120, 120 100 S 200 80, 240 100"/>
  </g>
</svg>`);

export const Wrapper = styled.div`
    position: relative;
    min-height: 100vh;
    width: 100%;
    box-sizing: border-box;
    padding: 32px 48px 220px;
    overflow: auto;
    color: ${colors.cream};
    background-color: ${colors.bg};
    background-image: url("data:image/svg+xml,${wavesPattern}");
    ${displayFont};
`;

export const Content = styled.div`
    position: relative;
    z-index: 1;
    max-width: 1400px;
    margin: 0 auto;
    display: flex;
    flex-direction: column;
    gap: 28px;
`;

export const GameTitle = styled.h1`
    ${displayFont};
    margin: 0;
    font-size: clamp(48px, 8vw, 110px);
    line-height: 0.95;
    font-style: italic;
    color: ${colors.cream};
    text-shadow: 3px 3px 0 ${colors.red},
                 6px 6px 0 ${colors.redDark};
    transform: skewX(-6deg);
    transform-origin: left;
`;

export const SectionHeader = styled.div`
    display: flex;
    align-items: center;
    gap: 20px;

    h2 {
        ${displayFont};
        margin: 0;
        font-size: clamp(28px, 3.5vw, 44px);
        font-style: italic;
        color: ${colors.cream};
        white-space: nowrap;
    }

    &::after {
        content: '';
        flex: 1;
        height: 2px;
        background: ${colors.cream};
        opacity: 0.8;
    }
`;

export const SubWrapper = styled.div`
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
    gap: 28px;
`;

export const LevelWrapper = styled.div`
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 10px;
    background: ${colors.cream};
    border: 4px solid ${colors.cream};
    border-radius: 8px;
    box-shadow: 0 6px 0 rgba(0, 0, 0, 0.25);
    transition: border-color 0.15s, transform 0.15s;

    &:hover,
    &:focus-within {
        border-color: ${colors.red};
        transform: translateY(-3px);
    }
`;

export const Canvas = styled.canvas`
    display: block;
    width: 100%;
    aspect-ratio: 2 / 1;
    border: 2px solid ${colors.ink};
    border-radius: 2px;
    box-sizing: border-box;
`;

export const LevelTitle = styled.div`
    ${displayFont};
    font-size: 34px;
    text-align: center;
    color: ${colors.ink};
    line-height: 1;
`;

export const LevelButtons = styled.div`
    display: flex;
    gap: 10px;
    padding: 6px;
    background: ${colors.ink};
    border-radius: 8px;

    & > button {
        flex: 1;
    }
`;

const baseButton = css`
    ${displayFont};
    cursor: pointer;
    border-radius: 6px;
    padding: 6px 12px;
    font-size: 24px;
    line-height: 1.1;
    transition: filter 0.15s, transform 0.1s;

    &:hover {
        filter: brightness(1.12);
    }

    &:active {
        transform: translateY(1px);
    }
`;

export const PlayButton = styled.button`
    ${baseButton};
    background: ${colors.red};
    color: ${colors.cream};
    border: 2px solid ${colors.red};
`;

export const EditButton = styled.button`
    ${baseButton};
    background: transparent;
    color: ${colors.cream};
    border: 2px solid ${colors.cream};
`;

export const BottomBar = styled.div`
    display: flex;
    justify-content: center;
    align-items: center;
    gap: 40px;
    margin-top: 16px;
    flex-wrap: wrap;
`;

export const CreateButton = styled.button`
    ${baseButton};
    font-size: 38px;
    padding: 10px 44px;
    background: ${colors.ink};
    color: ${colors.cream};
    border: 3px solid ${colors.cream};
    border-radius: 12px;
`;

export const Divider = styled.div`
    width: 2px;
    height: 70px;
    background: ${colors.cream};
    opacity: 0.7;
`;

export const Controls = styled.div`
    display: flex;
    align-items: center;
    gap: 14px;

    span {
        ${displayFont};
        font-size: 26px;
        font-style: italic;
    }
`;

export const Keys = styled.div`
    display: grid;
    grid-template-columns: repeat(3, 34px);
    grid-template-rows: repeat(2, 34px);
    gap: 4px;

    & > div {
        ${displayFont};
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 20px;
        color: ${colors.cream};
        background: ${colors.ink};
        border: 2px solid ${colors.cream};
        border-radius: 5px;
    }

    & > div:first-child {
        grid-column: 2;
    }
`;

export const Landscape = styled.svg`
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    width: 100%;
    height: 240px;
    pointer-events: none;
    z-index: 0;
`;

export const MissionBanner = styled.button`
    ${displayFont};
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 4px;
    padding: 18px 28px;
    text-align: left;
    cursor: pointer;
    color: ${colors.cream};
    background: ${p => ({
        snow: 'linear-gradient(100deg, #1f4e79, #3b82c4 60%, #9cc9ea)',
        jungle: 'linear-gradient(100deg, #1f3d1c, #3f6b2a 60%, #8fb257)',
    })[p.$theme] || `linear-gradient(100deg, ${colors.redDark}, ${colors.red} 60%, ${colors.brick})`};
    border: 4px solid ${colors.cream};
    border-radius: 12px;
    box-shadow: 0 6px 0 rgba(0, 0, 0, 0.25);
    transition: transform 0.15s, filter 0.15s;

    &:hover {
        transform: translateY(-3px);
        filter: brightness(1.08);
    }

    small {
        font-size: 20px;
        opacity: 0.85;
    }

    span {
        font-size: clamp(36px, 5vw, 64px);
        line-height: 1;
        font-style: italic;
        text-shadow: 3px 3px 0 ${colors.ink};
    }

    em {
        font-family: system-ui, sans-serif;
        font-style: normal;
        font-size: 16px;
        letter-spacing: 0;
    }
`;

export const MissionBanners = styled.div`
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(380px, 1fr));
    gap: 20px;
`;
