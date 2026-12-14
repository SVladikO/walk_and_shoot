import styled from 'styled-components';
import {colors, displayFont} from '../../utils/theme';

export const Wrapper = styled.div`
    min-height: 100vh;
    box-sizing: border-box;
    padding: 28px 48px 64px;
    color: ${colors.cream};
    background: ${colors.bg};
    ${displayFont};
`;

export const Header = styled.div`
    display: flex;
    align-items: center;
    gap: 24px;
    flex-wrap: wrap;
    max-width: 900px;
    margin: 0 auto 24px;
`;

export const Title = styled.h1`
    ${displayFont};
    flex: 1;
    margin: 0;
    font-size: 56px;
    font-style: italic;
    text-shadow: 3px 3px 0 ${colors.red}, 6px 6px 0 ${colors.redDark};
`;

export const BackButton = styled.button`
    ${displayFont};
    padding: 8px 14px;
    font-size: 18px;
    color: ${colors.cream};
    background: rgba(0, 0, 0, 0.25);
    border: 2px solid ${colors.bgDark};
    border-radius: 4px;
    cursor: pointer;

    &:hover {
        border-color: ${colors.cream};
    }
`;

export const VolumeBox = styled.label`
    display: flex;
    align-items: center;
    gap: 10px;
    font-size: 18px;

    b {
        min-width: 32px;
    }
`;

export const Group = styled.section`
    max-width: 900px;
    margin: 0 auto 28px;

    h2 {
        ${displayFont};
        margin: 0 0 10px;
        font-size: 30px;
        font-style: italic;
        border-bottom: 2px solid rgba(246, 233, 207, 0.6);
    }
`;

export const Row = styled.div`
    display: flex;
    align-items: center;
    gap: 14px;
    padding: 6px 10px;
    margin-bottom: 4px;
    font-family: Arial, sans-serif;
    font-size: 15px;
    letter-spacing: 0;
    border-radius: 4px;
    background: ${p => p.$playing ? 'rgba(224, 51, 43, 0.35)' : 'rgba(0, 0, 0, 0.18)'};
    transition: background 0.2s;
`;

export const PlayButton = styled.button`
    flex: none;
    width: 38px;
    height: 38px;
    font-size: 16px;
    color: ${colors.cream};
    background: ${colors.red};
    border: 2px solid ${colors.redDark};
    border-radius: 50%;
    cursor: pointer;

    &:hover {
        background: ${colors.redDark};
    }
`;

export const Id = styled.span`
    ${displayFont};
    flex: none;
    width: 64px;
    font-size: 22px;
    color: ${colors.sand};
`;

export const Used = styled.div`
    margin-top: 2px;
    font-size: 13px;
    opacity: 0.65;
`;
