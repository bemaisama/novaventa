export function setCooldown(
  message: string,
  ms = 1500,
  onSkip: (() => void) | null = null
): void {
  const bar = document.getElementById('nvCooldown');
  if (!bar) return;

  bar.replaceChildren();
  const info = document.createElement('div');
  info.className = 'nv-cooldown-info';

  const msgSpan = document.createElement('span');
  msgSpan.textContent = String(message || '');
  info.appendChild(msgSpan);

  const timerSpan = document.createElement('span');
  timerSpan.className = 'nv-cooldown-timer';
  info.appendChild(timerSpan);
  bar.appendChild(info);

  if (onSkip) {
    const skipBtn = document.createElement('button');
    skipBtn.type = 'button';
    skipBtn.className = 'nv-btn nv-btn--secondary nv-btn--sm';
    skipBtn.textContent = 'Saltar y continuar';
    skipBtn.addEventListener('click', onSkip);
    bar.appendChild(skipBtn);
  }

  bar.classList.remove('nv-hidden');

  const startedAt = Date.now();
  if (window.__nvCooldownTimer) {
    clearInterval(window.__nvCooldownTimer);
  }

  const updateCountdown = () => {
    const remaining = Math.max(0, ms - (Date.now() - startedAt));
    timerSpan.textContent = `(reintento en ${Math.ceil(remaining / 1000)}s)`;
    if (remaining <= 0 && window.__nvCooldownTimer) {
      clearInterval(window.__nvCooldownTimer);
      window.__nvCooldownTimer = null;
    }
  };

  updateCountdown();
  window.__nvCooldownTimer = window.setInterval(updateCountdown, 200);
}

export function hideCooldown(): void {
  const bar = document.getElementById('nvCooldown');
  if (bar) {
    bar.classList.add('nv-hidden');
    bar.replaceChildren();
  }
  if (window.__nvCooldownTimer) {
    clearInterval(window.__nvCooldownTimer);
    window.__nvCooldownTimer = null;
  }
}
