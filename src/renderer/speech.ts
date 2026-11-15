// 펫 말풍선. say()로 띄우고, 누르거나 시간이 지나면 사라짐
export function createSpeech(el: HTMLElement, textEl: HTMLElement) {
  let hideTimer: ReturnType<typeof setTimeout> | undefined;
  let onClick: (() => void) | null = null;

  function hide() {
    clearTimeout(hideTimer);
    el.classList.add('invisible');
    el.classList.remove('animate-bubble-in');
    onClick = null;
  }

  // durationMs를 안 주면 누를 때까지 떠 있음
  function say(text: string, { durationMs, click }: { durationMs?: number; click?: () => void } = {}) {
    clearTimeout(hideTimer);
    textEl.textContent = text;
    onClick = click ?? null;
    el.classList.remove('invisible', 'animate-bubble-in');
    void el.offsetWidth; // 같은 말풍선을 다시 띄울 때도 등장 애니메이션이 나오게
    el.classList.add('animate-bubble-in');
    if (durationMs) hideTimer = setTimeout(hide, durationMs);
  }

  el.addEventListener('click', () => {
    const action = onClick;
    hide();
    action?.();
  });

  return { say, hide };
}

// 이름 뒤 호칭: 받침 있으면 "아", 없으면 "야" (한글 아니면 이름 그대로)
export function callName(name: string) {
  const last = name.charCodeAt(name.length - 1);
  if (last < 0xac00 || last > 0xd7a3) return name;
  return (last - 0xac00) % 28 ? `${name}아` : `${name}야`;
}

export function greetingByHour(hour: number) {
  if (hour < 5) return '아직 깨어 있구나! 🌙';
  if (hour < 11) return '좋은 아침! ☀️';
  if (hour < 17) return '좋은 오후! 🌤️';
  return '좋은 저녁! 🌆';
}
