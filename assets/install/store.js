// Keep destinations fixed. Instagram adds tracking parameters to inbound links.
const isKorean = document.documentElement.dataset.course === 'kr';
const appleId = isKorean ? 6843263247 : 6761683071;
const apple = document.querySelector('#apple');
const play = document.querySelector('#play');
const message = document.querySelector('#status');
const retry = document.querySelector('#retry');
const english = isKorean && !navigator.language.startsWith('ko');
const label = (ko, en) => english ? en : ko;

if (english) {
  document.documentElement.lang = 'en';
  message.textContent = 'Choose your app store.';
  retry.textContent = 'Check again';
}

const android = /Android/i.test(navigator.userAgent);
const ios = /iPad|iPhone|iPod/i.test(navigator.userAgent)
  || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

function openStore(link) {
  // Keep a real link on screen if the in-app browser blocks automatic navigation.
  message.textContent = label('자동으로 열리지 않으면 아래 버튼을 눌러 주세요.', 'If the store doesn’t open, tap the button below.');
  link.parentElement.prepend(link);
  location.replace(link.href);
}

async function checkApple() {
  retry.hidden = true;
  message.textContent = label('App Store 출시 여부를 확인하고 있어요.', 'Checking App Store availability…');
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 4500);
  try {
    const response = await fetch('https://itunes.apple.com/lookup?id=' + appleId + '&country=kr', {
      signal: controller.signal, referrerPolicy: 'no-referrer', cache: 'no-store'
    });
    if (!response.ok) throw new Error('Apple lookup failed');
    const { results } = await response.json();
    if (results.some(app => app.trackId === appleId && app.kind === 'software')) {
      apple.hidden = false;
      if (ios) openStore(apple);
      else message.textContent = label('스토어를 선택해 주세요.', 'Choose your app store.');
      return;
    }
    message.textContent = label('아이폰 버전은 출시 준비 중이에요. 출시 후 이 링크를 다시 열어 주세요.', 'The iPhone app is coming soon. Open this link again after launch.');
  } catch {
    message.textContent = label('App Store에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.', 'Unable to check the App Store. Please try again.');
  } finally {
    clearTimeout(timeout);
  }
  retry.hidden = false;
}

if (android) {
  openStore(play);
} else if (isKorean) {
  retry.onclick = checkApple;
  if (ios) play.hidden = true;
  checkApple();
} else if (ios) {
  openStore(apple);
}
