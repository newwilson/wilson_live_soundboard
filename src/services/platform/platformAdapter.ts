export interface PlatformAdapter {
  toggleFullscreen(): Promise<boolean>;
  isFullscreen(): boolean;
  pickAudioFiles(): Promise<File[]>;
}

class WebPlatformAdapter implements PlatformAdapter {
  async toggleFullscreen(): Promise<boolean> {
    if (!document.fullscreenElement) {
      await document.documentElement.requestFullscreen();
      return true;
    }
    await document.exitFullscreen();
    return false;
  }

  isFullscreen(): boolean {
    return Boolean(document.fullscreenElement);
  }

  async pickAudioFiles(): Promise<File[]> {
    return new Promise((resolve) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'audio/*';
      input.multiple = true;
      input.style.position = 'fixed';
      input.style.pointerEvents = 'none';
      input.style.opacity = '0';

      let settled = false;

      const cleanup = () => {
        window.removeEventListener('focus', handleWindowFocus);
        input.removeEventListener('change', handleChange);
        input.removeEventListener('cancel', handleCancel as EventListener);
        input.remove();
      };

      const settle = (files: File[]) => {
        if (settled) {
          return;
        }
        settled = true;
        cleanup();
        resolve(files);
      };

      const handleChange = () => {
        settle(Array.from(input.files ?? []));
      };

      const handleCancel = () => {
        settle([]);
      };

      const handleWindowFocus = () => {
        window.setTimeout(() => {
          if (!settled) {
            settle(Array.from(input.files ?? []));
          }
        }, 300);
      };

      input.addEventListener('change', handleChange);
      input.addEventListener('cancel', handleCancel as EventListener);
      window.addEventListener('focus', handleWindowFocus, { once: false });
      document.body.appendChild(input);
      input.click();
    });
  }
}

export const platformAdapter: PlatformAdapter = new WebPlatformAdapter();
