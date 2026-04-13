import { createId } from '../../utils/id';
import type { Sound, SoundImportResult } from '../../types/models';
import { storageService } from '../storage/storageService';

export interface SoundLibraryService {
  importFiles(files: File[], audioContext?: AudioContext): Promise<SoundImportResult>;
  getBlob(soundId: string): Promise<Blob | null>;
}

const decodeDuration = async (file: File, audioContext?: AudioContext): Promise<number> => {
  const tempContext = audioContext ?? new AudioContext();
  const shouldClose = !audioContext;
  try {
    const buffer = await file.arrayBuffer();
    const decoded = await tempContext.decodeAudioData(buffer.slice(0));
    return decoded.duration;
  } finally {
    if (shouldClose) {
      await tempContext.close();
    }
  }
};

class IndexedDbSoundLibraryService implements SoundLibraryService {
  async importFiles(files: File[], audioContext?: AudioContext): Promise<SoundImportResult> {
    const imported: Sound[] = [];
    const errors: SoundImportResult['errors'] = [];

    for (const file of files) {
      try {
        const duration = await decodeDuration(file, audioContext);
        const now = new Date().toISOString();
        const soundId = createId('sound');
        const sound: Sound = {
          id: soundId,
          name: file.name.replace(/\.[^.]+$/, ''),
          originalFileName: file.name,
          format: file.type || 'audio/unknown',
          size: file.size,
          duration,
          source: {
            kind: 'indexeddb',
            blobKey: soundId
          },
          createdAt: now,
          updatedAt: now
        };

        await storageService.saveSoundBlob(soundId, file);
        imported.push(sound);
      } catch (error) {
        errors.push({
          fileName: file.name,
          reason: error instanceof Error ? error.message : 'Unknown decode error'
        });
      }
    }

    if (imported.length > 0) {
      const existing = await storageService.getSounds();
      await storageService.saveSounds([...imported, ...existing]);
    }

    return { sounds: imported, errors };
  }

  getBlob(soundId: string): Promise<Blob | null> {
    return storageService.getSoundBlob(soundId);
  }
}

export const soundLibraryService: SoundLibraryService = new IndexedDbSoundLibraryService();
