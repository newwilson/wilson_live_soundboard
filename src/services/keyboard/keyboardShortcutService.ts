import { onBeforeUnmount, onMounted } from 'vue';

export const useKeyboardShortcuts = (handler: (padId: number) => void): void => {
  const onKeydown = (event: KeyboardEvent) => {
    const target = event.target as HTMLElement | null;
    const isTypingContext =
      target instanceof HTMLInputElement ||
      target instanceof HTMLTextAreaElement ||
      target?.isContentEditable;

    if (isTypingContext) {
      return;
    }

    const padId = Number(event.key);
    if (padId >= 1 && padId <= 8) {
      event.preventDefault();
      handler(padId);
    }
  };

  onMounted(() => window.addEventListener('keydown', onKeydown));
  onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown));
};
