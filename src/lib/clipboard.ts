/** Copies text through the modern API and the native selection fallback. */
export async function copyText(text: string, selectionTarget?: HTMLInputElement | HTMLTextAreaElement | null): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Continue with the click-safe fallback below.
  }

  const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  const area = selectionTarget ?? document.createElement('textarea');
  const temporary = !selectionTarget;

  try {
    if (temporary) {
      area.value = text;
      area.setAttribute('readonly', '');
      area.setAttribute('aria-hidden', 'true');
      area.style.position = 'fixed';
      area.style.inset = 'auto auto 0 -9999px';
      area.style.width = '1px';
      area.style.height = '1px';
      area.style.opacity = '0';
      document.body.appendChild(area);
    }

    area.focus({ preventScroll: true });
    area.select();
    area.setSelectionRange(0, area.value.length);
    const copied = document.execCommand('copy');
    if (copied && temporary && previous && previous !== area) previous.focus({ preventScroll: true });
    return copied;
  } catch {
    return false;
  } finally {
    if (temporary) area.remove();
  }
}
