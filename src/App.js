import {BrowserRouter, Route, Routes} from "react-router";
import './App.css';

import PlayRoomPage from "./page/play-room/play-room.page.jsx";
import MenuPage from "./page/menu/menu.page.jsx";
import EditLevelPage from './page/edit-level/edit-level.page.jsx'
import MissionPage from './page/mission/mission.page.jsx'
import SoundsPage from './page/sounds/sounds.page.jsx'

export const URL = {
    PLAY_ROOM: '/play',
    MENU: '/',
    EDIT_LEVEL: '/edit',
    MISSION: '/mission/:missionId',
    RANGE: '/range',
    SOUNDS: '/sounds',
}

export const missionUrl = missionId => `/mission/${missionId}`;

function App() {
    return (
        <BrowserRouter>
            <Routes>
                <Route path={URL.PLAY_ROOM} element={<PlayRoomPage key="play"/>}/>
                <Route path={URL.MENU} element={<MenuPage/>}/>
                <Route path={URL.EDIT_LEVEL} element={<EditLevelPage/>}/>
                <Route path={URL.MISSION} element={<MissionPage/>}/>
                <Route path={URL.RANGE} element={<PlayRoomPage key="range" isRange/>}/>
                <Route path={URL.SOUNDS} element={<SoundsPage/>}/>
            </Routes>
        </BrowserRouter>
    );
}

export default App;
