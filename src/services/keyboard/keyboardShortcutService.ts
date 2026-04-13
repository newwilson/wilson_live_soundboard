import { onBeforeUnmount, onMounted } from 'vue';

const PAD_KEY_TO_ID = new Map<string, number>([
  ['1', 1],
  ['2', 2],
  ['3', 3],
  ['4', 4],
  ['q', 5],
  ['w', 6],
  ['e', 7],
  ['r', 8],
  ['a', 9],
  ['s', 10],
  ['d', 11],
  ['f', 12],
  ['z', 13],
  ['x', 14],
  ['c', 15],
  ['v', 16]
]);

const isEditableElement = (element: Element | null): boolean => {
  if (!(element instanceof HTMLElement)) {
    return false;
  }

  return (
    element instanceof HTMLInputElement ||
    element instanceof HTMLTextAreaElement ||
    element.isContentEditable ||
    element.closest('[contenteditable="true"]') !== null
  );
};

export const useKeyboardShortcuts = (options: {
  isAvailable?: () => boolean;
  isLocked: () => boolean;
  isDisabled: () => boolean;
  triggerPad: (padId: number) => void;
  triggerPanic: () => void;
  toggleLocked: () => void;
}): void => {
  const onKeydown = (event: KeyboardEvent) => {
    if (options.isAvailable && !options.isAvailable()) {
      return;
    }

    if (isEditableElement(document.activeElement) || isEditableElement(event.target as Element | null)) {
      return;
    }

    if (options.isDisabled()) {
      return;
    }

    const key = event.key.toLowerCase();

    if (options.isLocked()) {
      return;
    }

    if (key === 'm') {
      event.preventDefault();
      options.toggleLocked();
      return;
    }

    if (event.code === 'Space') {
      event.preventDefault();
      options.triggerPanic();
      return;
    }

    const padId = PAD_KEY_TO_ID.get(key);
    if (padId) {
      event.preventDefault();
      options.triggerPad(padId);
    }
  };

  onMounted(() => window.addEventListener('keydown', onKeydown));
  onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown));
};
