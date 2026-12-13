import styled, {css} from "styled-components";
import {colors, displayFont} from '../../utils/theme';

export const Wrapper = styled.div`
    display: flex;
    align-items: flex-start;
    gap: 4px;
`;

/** A gun slot with its damage label under it. */
export const SlotColumn = styled.div`
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
`;

export const Damage = styled.span`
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
    opacity: ${p => p.$locked ? 0.5 : 0.9};
`;

export const Slot = styled.button`
    ${displayFont};
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 54px;
    height: 35px;
    box-sizing: border-box;
    padding: 3px 5px;
    cursor: pointer;
    color: ${colors.cream};
    background: ${colors.bg};
    border: 2px solid ${colors.bgDark};
    border-radius: 5px;
    box-shadow: 0 2px 0 rgba(0, 0, 0, 0.3);
    transition: transform 0.1s, border-color 0.15s;

    &:hover {
        transform: translateY(-1px);
    }

    ${p => p.$active && css`
        border-color: ${colors.cream};
        outline: 1px solid ${colors.bgDark};
    `}

    ${p => p.$locked && css`
        cursor: not-allowed;
        border-style: dashed;

        &:hover {
            transform: none;
        }

        svg {
            opacity: 0.3;
            filter: grayscale(1);
        }
    `}

    svg {
        width: 100%;
        height: 100%;
        ${p => p.$active && css`width: 70%;`}
    }
`;

export const Ammo = styled.span`
    position: absolute;
    right: 4px;
    bottom: 2px;
    font-size: 12px;
    line-height: 1;
    color: ${p => p.$empty ? colors.red : colors.cream};
`;

export const KeyHint = styled.span`
    position: absolute;
    left: 3px;
    top: 2px;
    font-size: 8px;
    line-height: 1;
    opacity: 0.6;
`;

export const ModeSwitch = styled.button`
    ${displayFont};
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 1px;
    width: 46px;
    height: 35px;
    box-sizing: border-box;
    padding: 2px;
    cursor: pointer;
    color: ${colors.cream};
    background: ${p => p.$auto ? colors.red : colors.bg};
    border: 2px solid ${colors.bgDark};
    border-radius: 5px;
    box-shadow: 0 2px 0 rgba(0, 0, 0, 0.3);
    transition: transform 0.1s, background 0.15s;

    &:hover {
        transform: translateY(-1px);
    }

    svg {
        height: 11px;
    }

    span {
        font-size: 11px;
        line-height: 1;
    }
`;
