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

/** Links to each section, under the header: one chip per section in its color. */
export const JumpNav = styled.nav`
    position: sticky;
    top: 0;
    z-index: 1;
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    max-width: 900px;
    margin: 0 auto 24px;
    padding: 10px 0;
    background: ${colors.bg};
`;

export const JumpLink = styled.a`
    ${displayFont};
    padding: 6px 14px;
    font-size: 18px;
    color: ${colors.ink};
    text-decoration: none;
    background: ${p => p.$accent};
    border-radius: 16px;

    &:hover {
        filter: brightness(1.15);
    }
`;

/** A section: every mission, one mission or the choices - a card with a bar in its color on the left. */
export const Section = styled.section`
    max-width: 900px;
    margin: 0 auto 36px;
    padding: 0 18px 6px;
    background: rgba(0, 0, 0, 0.14);
    border-left: 6px solid ${p => p.$accent};
    border-radius: 6px;
    scroll-margin-top: 64px;
`;

export const SectionHeader = styled.div`
    display: flex;
    align-items: baseline;
    flex-wrap: wrap;
    gap: 6px 16px;
    padding: 14px 0 10px;
    margin-bottom: 14px;
    border-bottom: 2px solid ${p => p.$accent};

    h2 {
        ${displayFont};
        margin: 0;
        font-size: 36px;
        font-style: italic;
        color: ${p => p.$accent};
    }

    span {
        font-family: Arial, sans-serif;
        font-size: 14px;
        letter-spacing: 0;
        opacity: 0.7;
    }
`;

export const Group = styled.div`
    margin-bottom: 20px;

    h3 {
        ${displayFont};
        margin: 0 0 8px;
        font-size: 24px;
        font-style: italic;
        opacity: 0.85;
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
