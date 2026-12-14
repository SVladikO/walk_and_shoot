import React, {useEffect, useRef} from 'react';
import {useDispatch, useSelector} from "react-redux";
import {useNavigate} from "react-router";

import {
    Canvas,
    colors,
    Content,
    Controls,
    CreateButton,
    Divider,
    BottomBar,
    EditButton,
    GameTitle,
    Keys,
    Landscape,
    LevelButtons,
    LevelTitle,
    LevelWrapper,
    MissionBanner,
    MissionBanners,
    PlayButton,
    SectionHeader,
    SubWrapper,
    Wrapper
} from './menu.page.style.js';

import {setLevelForEditIndex, setSelectedLevel} from "../../features/app.slice";

import {getScreen} from "../../utils/screen";
import {MISSIONS} from "../../utils/mission.data";
import {missionUrl, URL} from "../../App";

const PREVIEW_WIDTH = 400;
const PREVIEW_HEIGHT = 200;
const SAND_SRC = `${process.env.PUBLIC_URL}/img/sand.webp`;

function drawPreview(canvas, blockIds, sandImg) {
    const dpr = window.devicePixelRatio || 1;
    canvas.width = PREVIEW_WIDTH * dpr;
    canvas.height = PREVIEW_HEIGHT * dpr;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Sand ground
    ctx.fillStyle = colors.sand;
    ctx.fillRect(0, 0, PREVIEW_WIDTH, PREVIEW_HEIGHT);
    if (sandImg && sandImg.complete && sandImg.naturalWidth) {
        ctx.globalAlpha = 0.6;
        ctx.fillStyle = ctx.createPattern(sandImg, 'repeat');
        ctx.fillRect(0, 0, PREVIEW_WIDTH, PREVIEW_HEIGHT);
        ctx.globalAlpha = 1;
    }

    const screen = getScreen(PREVIEW_WIDTH, PREVIEW_HEIGHT);
    const boxes = screen.getBoxes(blockIds).filter(Boolean);
    const depth = 3;

    // Drop shadows first so they never cover neighbouring blocks
    ctx.fillStyle = 'rgba(60, 30, 15, 0.35)';
    boxes.forEach(([x, y, w, h]) => ctx.fillRect(x + depth, y + depth, w, h));

    // Brick side (depth) + top face
    boxes.forEach(([x, y, w, h]) => {
        ctx.fillStyle = colors.brickDark;
        ctx.fillRect(x, y + depth, w, h - depth);
        ctx.fillStyle = colors.brick;
        ctx.fillRect(x, y, w, h - depth);
        ctx.fillStyle = colors.brickLight;
        ctx.fillRect(x, y, w, 2);
    });
}

const Desert = () => (
    <Landscape viewBox="0 0 1600 240" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <circle cx="1360" cy="120" r="55" fill="#f3dcae"/>
        <path d="M0 180 Q 200 150 400 175 T 800 170 T 1200 175 T 1600 165 V240 H0Z" fill="#2c5052"/>
        {/* left rocks */}
        <path d="M0 150 L60 110 L140 120 L200 160 L260 175 L300 240 H0Z" fill={colors.brick}/>
        <path d="M0 175 L70 140 L120 160 L170 200 L180 240 H0Z" fill={colors.brickDark}/>
        {/* adobe town */}
        <g fill={colors.brick}>
            <rect x="1180" y="150" width="70" height="90"/>
            <rect x="1250" y="120" width="90" height="120"/>
            <rect x="1340" y="90" width="80" height="150"/>
            <rect x="1420" y="60" width="90" height="180"/>
            <rect x="1510" y="100" width="90" height="140"/>
        </g>
        <g fill={colors.brickDark}>
            <rect x="1270" y="150" width="14" height="18"/>
            <rect x="1360" y="120" width="14" height="18"/>
            <rect x="1440" y="90" width="14" height="18"/>
            <rect x="1480" y="90" width="14" height="18"/>
            <path d="M1450 240 V190 Q1465 170 1480 190 V240Z"/>
            <rect x="1530" y="130" width="14" height="18"/>
        </g>
        {/* ground */}
        <path d="M0 215 Q 400 200 800 212 T 1600 205 V240 H0Z" fill="#d79a68"/>
    </Landscape>
);

export default function MenuPage() {
    const navigate = useNavigate();
    const dispatch = useDispatch();
    const canvasRefs = useRef([]);
    const {levels} = useSelector(state => state.app);

    useEffect(() => {
        const sandImg = new Image();
        const drawAll = () => levels.forEach((level, index) => {
            const canvas = canvasRefs.current[index];
            if (canvas) drawPreview(canvas, level.blockIds, sandImg);
        });

        drawAll();
        sandImg.onload = drawAll;
        sandImg.src = SAND_SRC;

        return () => {
            sandImg.onload = null;
        };
    }, [levels]);

    const play = index => {
        dispatch(setSelectedLevel(index));
        navigate('/play');
    };

    const edit = index => {
        dispatch(setLevelForEditIndex(index));
        navigate('/edit');
    };

    return (
        <Wrapper>
            <Content>
                <GameTitle className="game_title">WALK AND SHOOT</GameTitle>
                <MissionBanners>
                    {MISSIONS.map(mission => (
                        <MissionBanner
                            key={mission.id}
                            $theme={mission.theme}
                            onClick={() => navigate(missionUrl(mission.id))}
                        >
                            <small>MISSION · {mission.levels.length} LEVELS</small>
                            <span>{mission.title.toUpperCase()}</span>
                            <em>{mission.tagline}</em>
                        </MissionBanner>
                    ))}
                    <MissionBanner
                        style={{background: 'linear-gradient(100deg, #14292b, #1d3a3d 60%, #4f6b52)'}}
                        onClick={() => navigate(URL.RANGE)}
                    >
                        <small>PRACTICE · EVERY GUN</small>
                        <span>SHOOTING RANGE</span>
                        <em>Try any gun on any enemy and see how many hits each kill takes.</em>
                    </MissionBanner>
                    <MissionBanner
                        style={{background: 'linear-gradient(100deg, #14292b, #2b2440 60%, #6b4f7a)'}}
                        onClick={() => navigate(URL.SOUNDS)}
                    >
                        <small>LISTEN · EVERY SOUND</small>
                        <span>SOUND CHECK</span>
                        <em>Play every gun, animal, grenade and pickup sound by its number.</em>
                    </MissionBanner>
                </MissionBanners>

                <SectionHeader><h2>CHOOSE LEVEL</h2></SectionHeader>

                <SubWrapper>
                    {levels.map((level, index) => (
                        <LevelWrapper key={index}>
                            <Canvas ref={el => (canvasRefs.current[index] = el)}
                                    title="Double click to play"
                                    style={{cursor: 'pointer'}}
                                    onDoubleClick={() => play(index)}/>
                            <LevelTitle>LEVEL {index + 1}</LevelTitle>
                            <LevelButtons>
                                <PlayButton onClick={() => play(index)}>PLAY</PlayButton>
                                <EditButton onClick={() => edit(index)}>EDIT</EditButton>
                            </LevelButtons>
                        </LevelWrapper>
                    ))}
                </SubWrapper>

                <BottomBar>
                    <CreateButton onClick={() => edit(-1)}>CREATE NEW LEVEL</CreateButton>
                    <Divider/>
                    <Controls>
                        <Keys>
                            <div>W</div>
                            <div>A</div>
                            <div>S</div>
                            <div>D</div>
                        </Keys>
                        <span>MOVE</span>
                    </Controls>
                </BottomBar>
            </Content>
            <Desert/>
        </Wrapper>
    );
}
