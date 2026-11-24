import { beforeEach, describe, expect, it } from 'vitest';
import type { GameReviewRecord, OpeningProgress } from '../domain';
import { createBrowserStorage, PREFERENCES_STORAGE_KEY } from './browserStorage';
import { createMemoryStorage } from './memoryStorage';
import type { StorageRepository } from './StorageRepository';
import { markLineDrilled, markLineLearned, toggleCourseBookmark } from '../openings/progress';

const sampleReview = (overrides: Partial<GameReviewRecord> = {}): GameReviewRecord => ({
  id: 'review-1',
  title: 'The Opera Game',
  pgn: '1. e4 e5 2. Nf3 d6 3. d4 Bg4',
  createdAt: '2026-01-01T10:00:00.000Z',
  updatedAt: '2026-01-01T10:00:00.000Z',
  whitePlayer: 'Morphy',
  blackPlayer: 'Duke of Brunswick',
  result: '1-0',
  source: 'pgn',
  moves: [
    {
      ply: 1,
      san: 'e4',
      uci: 'e2e4',
      fen: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1',
      classification: 'Book',
      evalCp: 20,
      mateIn: null,
    },
  ],
  retryCompletedPlies: [],
  ...overrides,
});

const adapters: Array<{ name: string; create: () => StorageRepository }> = [
  { name: 'memory storage', create: () => createMemoryStorage() },
  {
    name: 'browser storage (IndexedDB + localStorage)',
    create: () => createBrowserStorage({ dbName: `magnum-test-${crypto.randomUUID()}` }),
  },
];

describe.each(adapters)('StorageRepository ($name)', ({ create }) => {
  let storage: StorageRepository;

  beforeEach(() => {
    localStorage.clear();
    storage = create();
  });

  it('returns dark-first default preferences and merges partial updates', async () => {
    const defaults = await storage.getPreferences();
    expect(defaults).toEqual({
      theme: 'dark',
      showCoordinates: true,
      soundEnabled: true,
      defaultBoardOrientation: 'white',
    });

    const updated = await storage.savePreferences({ theme: 'light', soundEnabled: false });
    expect(updated).toEqual({
      theme: 'light',
      showCoordinates: true,
      soundEnabled: false,
      defaultBoardOrientation: 'white',
    });

    expect(await storage.getPreferences()).toEqual(updated);
  });

  it('saves, lists newest-first, retrieves, and deletes Game Reviews', async () => {
    const older = sampleReview({ id: 'older', updatedAt: '2026-01-01T10:00:00.000Z' });
    const newer = sampleReview({
      id: 'newer',
      title: 'Immortal Game',
      updatedAt: '2026-01-02T12:00:00.000Z',
    });

    await storage.saveGameReview(older);
    await storage.saveGameReview(newer);

    const listed = await storage.listGameReviews();
    expect(listed.map((r) => r.id)).toEqual(['newer', 'older']);
    expect(await storage.getGameReview('newer')).toEqual(newer);

    await storage.deleteGameReview('newer');
    expect(await storage.getGameReview('newer')).toBeNull();
    expect((await storage.listGameReviews()).map((r) => r.id)).toEqual(['older']);
  });

  it('persists Opening Course bookmarks and drill progress independently per course', async () => {
    const italian: OpeningProgress = {
      courseId: 'italian-game',
      bookmarked: true,
      completedLineIds: ['giuoco-piano'],
      drilledLineIds: ['giuoco-piano'],
      lastStudiedAt: '2026-01-03T09:00:00.000Z',
    };
    const sicilian: OpeningProgress = {
      courseId: 'sicilian-najdorf',
      bookmarked: false,
      completedLineIds: ['main-line'],
      drilledLineIds: [],
    };

    await storage.saveOpeningProgress(italian);
    await storage.saveOpeningProgress(sicilian);

    expect(await storage.getOpeningProgress('italian-game')).toEqual(italian);
    expect(await storage.getOpeningProgress('unknown-course')).toBeNull();
    const all = await storage.listOpeningProgress();
    expect(all).toHaveLength(2);
  });

  it('keeps overlapping bookmark, learned and drilled updates to one Opening Course', async () => {
    await Promise.all([
      toggleCourseBookmark(storage, 'italian-game'),
      markLineLearned(storage, 'italian-game', 'giuoco-piano'),
      markLineDrilled(storage, 'italian-game', 'evans'),
    ]);

    expect(await storage.getOpeningProgress('italian-game')).toMatchObject({
      bookmarked: true,
      completedLineIds: ['giuoco-piano'],
      drilledLineIds: ['evans'],
    });
  });

  it('tracks clean, assisted, and failed Puzzle attempts with streaks and deduplicated IDs', async () => {
    await storage.recordPuzzleAttempt({
      puzzleId: 'p-1',
      result: 'clean',
      timestamp: '2026-01-04T10:00:00.000Z',
    });
    await storage.recordPuzzleAttempt({
      puzzleId: 'p-2',
      result: 'assisted',
      timestamp: '2026-01-04T10:01:00.000Z',
    });
    await storage.recordPuzzleAttempt({
      puzzleId: 'p-1',
      result: 'clean',
      timestamp: '2026-01-04T10:02:00.000Z',
    });
    const afterFail = await storage.recordPuzzleAttempt({
      puzzleId: 'p-3',
      result: 'failed',
      timestamp: '2026-01-04T10:03:00.000Z',
    });

    expect(afterFail).toEqual({
      solvedClean: 2,
      solvedAssisted: 1,
      failedAttempts: 1,
      currentStreak: 0,
      bestStreak: 3,
      solvedPuzzleIds: ['p-1'],
      assistedPuzzleIds: ['p-2'],
      lastPlayedAt: '2026-01-04T10:03:00.000Z',
    });
  });
});

describe('createBrowserStorage resilience', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('recovers cleanly from corrupt localStorage preference payloads', async () => {
    localStorage.setItem(PREFERENCES_STORAGE_KEY, '{not-valid-json');
    const storage = createBrowserStorage({ dbName: `magnum-corrupt-${crypto.randomUUID()}` });

    expect(await storage.getPreferences()).toEqual({
      theme: 'dark',
      showCoordinates: true,
      soundEnabled: true,
      defaultBoardOrientation: 'white',
    });
  });
});

describe('createBrowserStorage IndexedDB failures', () => {
  it('falls back to in-memory storage when IndexedDB refuses to open', async () => {
    const dbName = `magnum-newer-${crypto.randomUUID()}`;
    // A database already at a newer version makes openDB(version 1) reject with VersionError.
    await new Promise<void>((resolve, reject) => {
      const request = indexedDB.open(dbName, 99);
      request.onsuccess = () => {
        request.result.close();
        resolve();
      };
      request.onerror = () => reject(request.error);
    });
    const storage = createBrowserStorage({ dbName });

    await storage.saveGameReview(sampleReview());
    expect((await storage.listGameReviews()).map((r) => r.id)).toEqual(['review-1']);
  });

  it('fills missing Line progress arrays on legacy stored records', async () => {
    const dbName = `magnum-legacy-${crypto.randomUUID()}`;
    const storage = createBrowserStorage({ dbName });
    await storage.saveOpeningProgress({
      courseId: 'italian-game',
      bookmarked: true,
    } as OpeningProgress);

    const next = await markLineDrilled(storage, 'italian-game', 'evans');
    expect(next).toMatchObject({
      bookmarked: true,
      completedLineIds: [],
      drilledLineIds: ['evans'],
    });
  });
});
