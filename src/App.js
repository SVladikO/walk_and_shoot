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

/**
 * The folder the game is served from, e.g. '/external/walker2' - the routes above are inside it.
 *  - a build for a folder (PUBLIC_URL=/external/walker2 npm run build): that folder,
 *  - a plain build (homepage "."): the folder its main script came from, so it runs from any folder,
 *  - the dev server: the site root.
 */
function routerBasename() {
    const publicUrl = process.env.PUBLIC_URL || '';
    if (publicUrl.startsWith('/')) return publicUrl.replace(/\/$/, '');
    const script = document.querySelector('script[src*="/static/js/main."]');
    return script ? new URL(script.src).pathname.replace(/\/static\/js\/[^/]*$/, '') : '';
}

function App() {
    return (
        <BrowserRouter basename={routerBasename()}>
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
