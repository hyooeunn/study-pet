import type { MenuItemSpec } from '../shared/ipc.js';
import { STATES, type StatusId } from './states.config.js';
import * as store from './state.js';
import { formatTime } from './timer.js';
import { createCharacter } from './character.js';
import { setupDrag } from './drag.js';
import { setupClickThrough } from './clickThrough.js';
import { setupAutoSleep } from './autoSleep.js';
import { callName, createSpeech, greetingByHour } from './speech.js';

const api = window.petAPI;
const $ = (id: string) => document.getElementById(id)!;
const stage = $('stage');
const timerEl = $('timer');

store.setProfile(await api.getProfile());
api.onProfileChanged((profile) => store.setProfile(profile));

const character = createCharacter(stage, { size: 150, appearance: store.getState().profile?.appearance });
const drag = setupDrag(character.el);

// 돌아다녀도 되는 상태 + 마우스가 안 올라가 있을 때만 걷기 (드래그·메뉴는 main이 따로 멈춤)
let hovering = false;
function syncWander() {
  api.setWanderAllowed(STATES[store.getState().status].wander && !hovering);
}

setupClickThrough({
  character,
  isDragging: drag.isDragging,
  onHoverChange: (on) => {
    hovering = on;
    syncWander();
  },
});

api.onWalk((info) => character.setActivity(info ? 'walk' : null, info?.dir));
setupAutoSleep();

// ---------- 말풍선: 그날 처음 컴퓨터를 쓸 때 인사 ----------
const speech = createSpeech($('bubble'), $('bubble-text'));
const GREET_KEY = 'lastGreetDate';
const todayKey = () => new Date().toLocaleDateString('sv'); // 2026-11-15 형식

function lastGreet() {
  try {
    return localStorage.getItem(GREET_KEY);
  } catch {
    return null;
  }
}

function greet({ remember = true } = {}) {
  const name = store.getState().profile?.nickname;
  const hello = greetingByHour(new Date().getHours());
  // TODO(#1): 오늘 계획 창이 생기면 click으로 열기
  speech.say(`${name ? `${callName(name)}, ` : ''}${hello}
오늘 할 일을 등록해 줘!`);
  if (!remember) return;
  try {
    localStorage.setItem(GREET_KEY, todayKey());
  } catch {}
}

// 날짜가 바뀐 뒤 키보드·마우스 입력이 처음 생기는 순간 = "오늘 처음 본" 순간
// (아침에 켤 때, 절전에서 깰 때, 켜 둔 채 자정이 지난 뒤 처음 만질 때 모두 포함)
api.onSystemIdle((idleSeconds) => {
  if (idleSeconds < 5 && lastGreet() !== todayKey()) greet();
});

function buildMenu(status: StatusId): MenuItemSpec[] {
  return [
    {
      kind: 'item',
      id: 'study',
      label: status === 'rest' || status === 'sleepy' ? '공부 다시 시작' : '공부 시작',
      enabled: status !== 'study',
    },
    { kind: 'item', id: 'rest', label: '휴식', enabled: status !== 'rest' && status !== 'idle' },
    { kind: 'item', id: 'idle', label: '공부 종료', enabled: status !== 'idle' },
    { kind: 'separator' },
    {
      kind: 'submenu',
      label: '상태 테스트',
      submenu: [
        ...Object.entries(STATES).map(([id, def]) => ({
          kind: 'item' as const,
          id,
          label: def.label,
          checked: id === status,
        })),
        { kind: 'separator' },
        { kind: 'item', id: 'preview:greet', label: '말풍선 미리보기' },
      ],
    },
  ];
}

function renderTimer() {
  const def = STATES[store.getState().status];
  timerEl.classList.toggle('invisible', !def.showTimer);
  timerEl.classList.toggle('opacity-60', def.timer !== 'run');
  if (def.showTimer) timerEl.textContent = formatTime(store.getStudyElapsedMs());
}

store.subscribe((next, prev) => {
  if (next.status !== prev.status) {
    character.setStatus(next.status);
    syncWander();
  }
  if (next.profile && next.profile.appearance !== prev.profile?.appearance) {
    character.setAppearance(next.profile.appearance);
  }
  renderTimer();
});

character.el.addEventListener('contextmenu', (e) => {
  e.preventDefault();
  api.showMenu(buildMenu(store.getState().status));
});

api.onMenuAction((id) => {
  if (id === 'preview:greet') return greet({ remember: false });
  store.setStatus(id);
});

character.setStatus(store.getState().status);
renderTimer();
syncWander();
setInterval(renderTimer, 500);
