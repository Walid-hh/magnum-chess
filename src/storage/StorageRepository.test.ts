import { setImmediate } from 'node:timers/promises';
import { openDB } from 'idb';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { CheckmateProgress, GameReviewRecord, OpeningProgress, PuzzleStats } from '../domain';
import { createBrowserStorage, PREFERENCES_STORAGE_KEY } from './browserStorage';
import { createMemoryStorage } from './memoryStorage';
import type { StorageRepository } from './StorageRepository';
import {
  emptyOpeningProgress,
  markLineDrilled,
  markLineLearned,
  recordQuizMastery,
  toggleCourseBookmark,
} from '../openings/progress';

const appearanceDefaults = {
  appTheme: 'atelier-indigo',
  boardTheme: null,
  pieceSet: 'classic',
  sidebarCollapsed: null,
};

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

  it('round-trips both player avatars on a saved Game Review', async () => {
    const avatars = {
      whiteAvatarUrl: 'https://images.chesscomfiles.com/uploads/v1/user/123/white.png',
      blackAvatarUrl: 'https://images.chesscomfiles.com/uploads/v1/user/456/black.png',
    };
    const review = { ...sampleReview(), ...avatars };

    await storage.saveGameReview(review);

    expect(await storage.getGameReview(review.id)).toMatchObject(avatars);
  });

  it('returns dark-first default preferences and merges partial updates', async () => {
    const defaults = await storage.getPreferences();
    expect(defaults).toEqual({
      ...appearanceDefaults,
      theme: 'dark',
      showCoordinates: true,
      showSquareCoordinates: false,
      soundEnabled: true,
      defaultBoardOrientation: 'white',
    });

    const updated = await storage.savePreferences({ theme: 'light', soundEnabled: false });
    expect(updated).toEqual({
      ...appearanceDefaults,
      theme: 'light',
      showCoordinates: true,
      showSquareCoordinates: false,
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
      ...emptyOpeningProgress('italian-game'),
      bookmarked: true,
      completedLineIds: ['giuoco-piano'],
      drilledLineIds: ['giuoco-piano'],
      lastStudiedAt: '2026-01-03T09:00:00.000Z',
    };
    const sicilian: OpeningProgress = {
      ...emptyOpeningProgress('sicilian-najdorf'),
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

  it('keeps overlapping bookmark, learned and drilled updates to one Checkmate Pattern', async () => {
    const patternId = 'back-rank-mate';
    await storage.saveCheckmateProgress({
      patternId,
      bookmarked: false,
      learned: false,
      drilledExerciseIds: ['exercise-1'],
    });

    await Promise.all([
      storage.updateCheckmateProgress(patternId, (current) => ({ ...current, bookmarked: true })),
      storage.updateCheckmateProgress(patternId, (current) => ({ ...current, learned: true })),
      storage.updateCheckmateProgress(patternId, (current) => ({
        ...current,
        drilledExerciseIds: [...current.drilledExerciseIds, 'exercise-2'],
        lastStudiedAt: '2026-01-04T10:00:00.000Z',
      })),
    ]);

    expect(await storage.getCheckmateProgress(patternId)).toEqual({
      patternId,
      bookmarked: true,
      learned: true,
      drilledExerciseIds: ['exercise-1', 'exercise-2'],
      lastStudiedAt: '2026-01-04T10:00:00.000Z',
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

  it.each([
    { name: 'missing avatar fields', fields: {} },
    {
      name: 'corrupt non-string player names and avatars',
      fields: { whitePlayer: 42, blackPlayer: {}, whiteAvatarUrl: 42, blackAvatarUrl: {} },
    },
    {
      name: 'non-HTTPS avatars',
      fields: {
        whiteAvatarUrl: 'http://images.chesscomfiles.com/white.png',
        blackAvatarUrl: 'http://images.chesscomfiles.com/black.png',
      },
    },
    {
      name: 'avatars on an untrusted HTTPS host',
      fields: {
        whiteAvatarUrl: 'https://evil.example/white.png',
        blackAvatarUrl: 'https://evil.example/black.png',
      },
    },
  ])('normalizes a raw Game Review with $name', async ({ fields }) => {
    const dbName = `magnum-review-avatars-${crypto.randomUUID()}`;
    const storage = createBrowserStorage({ dbName });
    await storage.listGameReviews();
    const review = sampleReview();
    const db = await openDB(dbName);
    try {
      await db.put('gameReviews', { ...review, ...fields });
    } finally {
      db.close();
    }

    const { whitePlayer, blackPlayer, ...withoutPlayers } = review;
    expect(await storage.getGameReview(review.id)).toStrictEqual(
      'whitePlayer' in fields ? withoutPlayers : { ...withoutPlayers, whitePlayer, blackPlayer },
    );
  });

  it('fills missing Appearance and board preferences without replacing legacy preferences', async () => {
    const legacy = {
      theme: 'light',
      showCoordinates: false,
      soundEnabled: false,
    };
    localStorage.setItem(PREFERENCES_STORAGE_KEY, JSON.stringify(legacy));

    expect(await createBrowserStorage().getPreferences()).toEqual({
      ...legacy,
      ...appearanceDefaults,
      showSquareCoordinates: false,
      defaultBoardOrientation: 'white',
    });
  });

  it('discards invalid Appearance fields while retaining valid stored preferences', async () => {
    const valid = {
      theme: 'light',
      showCoordinates: false,
      showSquareCoordinates: true,
      soundEnabled: false,
      defaultBoardOrientation: 'black',
    };
    localStorage.setItem(
      PREFERENCES_STORAGE_KEY,
      JSON.stringify({
        ...valid,
        appTheme: 'unknown',
        boardTheme: 'neon',
        pieceSet: 42,
        sidebarCollapsed: 'yes',
      }),
    );

    expect(await createBrowserStorage().getPreferences()).toEqual({
      ...valid,
      ...appearanceDefaults,
    });
  });

  it('persists each combination of Coords and Square Coords across repository instances', async () => {
    const storage = createBrowserStorage();

    await storage.savePreferences({ showSquareCoordinates: true });
    expect(await createBrowserStorage().getPreferences()).toMatchObject({
      showCoordinates: true,
      showSquareCoordinates: true,
    });

    await storage.savePreferences({ showCoordinates: false });
    expect(await createBrowserStorage().getPreferences()).toMatchObject({
      showCoordinates: false,
      showSquareCoordinates: true,
    });

    await storage.savePreferences({ showSquareCoordinates: false });
    expect(await createBrowserStorage().getPreferences()).toMatchObject({
      showCoordinates: false,
      showSquareCoordinates: false,
    });

    await storage.savePreferences({ showCoordinates: true });
    expect(await createBrowserStorage().getPreferences()).toMatchObject({
      showCoordinates: true,
      showSquareCoordinates: false,
    });
  });

  it('recovers cleanly from corrupt localStorage preference payloads', async () => {
    localStorage.setItem(PREFERENCES_STORAGE_KEY, '{not-valid-json');
    const storage = createBrowserStorage({ dbName: `magnum-corrupt-${crypto.randomUUID()}` });

    expect(await storage.getPreferences()).toEqual({
      ...appearanceDefaults,
      theme: 'dark',
      showCoordinates: true,
      showSquareCoordinates: false,
      soundEnabled: true,
      defaultBoardOrientation: 'white',
    });
  });

  it.each([
    { kind: 'legacy', fields: {}, expectedIds: [] },
    {
      kind: 'invalid mastery field',
      fields: { masteredQuizQuestionIds: 'develop-knight' },
      expectedIds: [],
    },
    {
      kind: 'mixed mastery entries',
      fields: { masteredQuizQuestionIds: ['develop-knight', 42, 'develop-knight', 'claim-centre'] },
      expectedIds: ['develop-knight', 'claim-centre'],
    },
  ])(
    'normalizes $kind without losing existing Opening Course progress',
    async ({ fields, expectedIds }) => {
      const storage = createBrowserStorage({ dbName: `magnum-mastery-${crypto.randomUUID()}` });
      const progress = {
        courseId: 'italian-game',
        bookmarked: true,
        completedLineIds: ['giuoco-piano'],
        drilledLineIds: ['evans'],
      };
      await storage.saveOpeningProgress({ ...progress, ...fields } as OpeningProgress);

      expect(await storage.getOpeningProgress(progress.courseId)).toEqual({
        ...progress,
        masteredQuizQuestionIds: expectedIds,
      });
    },
  );

  it('persists an idempotent union of mastered questions and refreshes last studied time', async () => {
    const storage = createBrowserStorage({ dbName: `magnum-union-${crypto.randomUUID()}` });
    const courseId = 'italian-game';
    const previousProgress = {
      ...emptyOpeningProgress(courseId),
      bookmarked: true,
      completedLineIds: ['giuoco-piano'],
      drilledLineIds: ['evans'],
      lastStudiedAt: '2026-01-01T10:00:00.000Z',
    };
    await storage.saveOpeningProgress(previousProgress);

    vi.useFakeTimers({ toFake: ['Date'] });
    try {
      vi.setSystemTime(new Date('2026-01-02T10:00:00.000Z'));
      await recordQuizMastery(storage, courseId, ['develop-knight', 'advance-pawn']);
      vi.setSystemTime(new Date('2026-01-03T10:00:00.000Z'));
      await recordQuizMastery(storage, courseId, [
        'develop-knight',
        'claim-centre',
        'claim-centre',
      ]);

      expect(await storage.getOpeningProgress(courseId)).toEqual({
        ...previousProgress,
        masteredQuizQuestionIds: ['develop-knight', 'advance-pawn', 'claim-centre'],
        lastStudiedAt: '2026-01-03T10:00:00.000Z',
      });
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('Checkmate Pattern storage', () => {
  it('upgrades an existing IndexedDB v1 database in place and persists Checkmate Pattern progress', async () => {
    const dbName = `magnum-upgrade-${crypto.randomUUID()}`;
    const review = sampleReview();
    const opening = {
      courseId: 'italian-game',
      bookmarked: true,
      completedLineIds: ['giuoco-piano'],
      drilledLineIds: ['evans'],
      lastStudiedAt: '2026-01-03T09:00:00.000Z',
    };
    const puzzles: PuzzleStats = {
      solvedClean: 2,
      solvedAssisted: 1,
      failedAttempts: 1,
      currentStreak: 1,
      bestStreak: 2,
      solvedPuzzleIds: ['p-1', 'p-2'],
      assistedPuzzleIds: ['p-3'],
      lastPlayedAt: '2026-01-04T10:00:00.000Z',
    };
    const legacyDb = await openDB(dbName, 1, {
      upgrade(db) {
        db.createObjectStore('gameReviews', { keyPath: 'id' }).createIndex(
          'by-updatedAt',
          'updatedAt',
        );
        db.createObjectStore('openingProgress', { keyPath: 'courseId' });
        db.createObjectStore('puzzleStats');
      },
    });
    try {
      const tx = legacyDb.transaction(
        ['gameReviews', 'openingProgress', 'puzzleStats'],
        'readwrite',
      );
      await Promise.all([
        tx.objectStore('gameReviews').put(review),
        tx.objectStore('openingProgress').put(opening),
        tx.objectStore('puzzleStats').put(puzzles, 'singleton'),
        tx.done,
      ]);
    } finally {
      legacyDb.close();
    }

    const storage = createBrowserStorage({ dbName });
    expect(await storage.listGameReviews()).toEqual([review]);
    expect(await storage.listOpeningProgress()).toEqual([
      { ...opening, masteredQuizQuestionIds: [] },
    ]);
    expect(await storage.getPuzzleStats()).toEqual(puzzles);
    const upgradedDb = await openDB(dbName);
    const upgradedVersion = upgradedDb.version;
    upgradedDb.close();
    expect(upgradedVersion).toBe(2);

    const progress: CheckmateProgress = {
      patternId: 'smothered-mate',
      bookmarked: true,
      learned: true,
      drilledExerciseIds: ['exercise-1'],
      lastStudiedAt: '2026-01-05T10:00:00.000Z',
    };
    expect(await storage.getCheckmateProgress(progress.patternId)).toBeNull();
    await storage.saveCheckmateProgress(progress);

    const reopened = createBrowserStorage({ dbName });
    expect(await reopened.listCheckmateProgress()).toEqual([progress]);
    expect(await reopened.getCheckmateProgress(progress.patternId)).toEqual(progress);
  });

  it('keeps Checkmate Pattern progress in memory when a v1 connection blocks the upgrade', async () => {
    const dbName = `magnum-blocked-${crypto.randomUUID()}`;
    const legacyDb = await openDB(dbName, 1);
    const storage = createBrowserStorage({ dbName });
    const progress: CheckmateProgress = {
      patternId: 'back-rank-mate',
      bookmarked: true,
      learned: false,
      drilledExerciseIds: [],
    };

    try {
      expect(await storage.listCheckmateProgress()).toEqual([]);
      await storage.saveCheckmateProgress(progress);
    } finally {
      legacyDb.close();
    }

    expect(await createBrowserStorage({ dbName }).listCheckmateProgress()).toEqual([]);
    expect(await storage.listCheckmateProgress()).toEqual([progress]);
  });

  it('releases the repository v2 connection when another tab upgrades to v3', async () => {
    const dbName = `magnum-versionchange-${crypto.randomUUID()}`;
    const storage = createBrowserStorage({ dbName });
    await storage.listCheckmateProgress();

    const upgraded = await new Promise<number>((resolve, reject) => {
      const request = indexedDB.open(dbName, 3);
      request.onblocked = () => reject(new Error('The v2 connection blocked the v3 upgrade'));
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const db = request.result;
        db.close();
        resolve(db.version);
      };
    });
    expect(upgraded).toBe(3);
  });

  const corruptProgress = {
    patternId: 'back-rank-mate',
    bookmarked: 'false',
    drilledExerciseIds: ['exercise-1', 42],
    lastStudiedAt: 42,
  };

  it.each([
    {
      name: 'memory storage',
      seed: async () =>
        createMemoryStorage({
          checkmateProgress: [corruptProgress as unknown as CheckmateProgress],
        }),
    },
    {
      name: 'browser storage',
      seed: async () => {
        const dbName = `magnum-corrupt-checkmate-${crypto.randomUUID()}`;
        const storage = createBrowserStorage({ dbName });
        await storage.getPuzzleStats();
        const db = await openDB(dbName);
        try {
          await db.put('checkmateProgress', corruptProgress);
        } finally {
          db.close();
        }
        return storage;
      },
    },
  ])('normalizes partial and corrupt Checkmate Pattern progress in $name', async ({ seed }) => {
    const storage = await seed();
    const expected = {
      patternId: 'back-rank-mate',
      bookmarked: false,
      learned: false,
      drilledExerciseIds: ['exercise-1'],
    };
    expect(await storage.getCheckmateProgress('back-rank-mate')).toStrictEqual(expected);
    expect(await storage.listCheckmateProgress()).toStrictEqual([expected]);
  });
});

describe('createBrowserStorage IndexedDB failures', () => {
  it('reads existing IndexedDB reviews after a transient open failure', async () => {
    const dbName = `magnum-retry-${crypto.randomUUID()}`;
    await createBrowserStorage({ dbName }).saveGameReview(sampleReview());
    const transientOpen = vi.spyOn(indexedDB, 'open').mockImplementationOnce(() => {
      throw new DOMException('Temporary IndexedDB open failure', 'UnknownError');
    });
    try {
      const storage = createBrowserStorage({ dbName });
      expect((await storage.listGameReviews()).map((review) => review.id)).toEqual(['review-1']);
    } finally {
      transientOpen.mockRestore();
    }
  });

  it('normalizes null accuracies and move entries when reading a saved Game Review', async () => {
    const dbName = `magnum-corrupt-review-${crypto.randomUUID()}`;
    const storage = createBrowserStorage({ dbName });
    await storage.listGameReviews();
    const db = await openDB(dbName);
    const review = sampleReview();
    try {
      await db.put('gameReviews', {
        ...review,
        whiteAccuracy: null,
        blackAccuracy: null,
        opening: { name: 'bad' },
        moves: [
          null,
          { ...review.moves[0], evalCp: 'bad' },
          { ...review.moves[0], mateIn: 1.5 },
          ...review.moves,
          { ...review.moves[0], ply: 2, bestMoveUci: {} },
        ],
      });
    } finally {
      db.close();
    }

    expect(await storage.listGameReviews()).toStrictEqual([
      { ...review, moves: [...review.moves, { ...review.moves[0], ply: 2 }] },
    ]);
  });

  it('keeps Retry Drill solves from overlapping saves on two connections', async () => {
    const dbName = `magnum-two-tabs-${crypto.randomUUID()}`;
    const storageA = createBrowserStorage({ dbName });
    const storageB = createBrowserStorage({ dbName });
    await storageA.saveGameReview(sampleReview());
    // Open the second connection up front so the two saves really overlap.
    await storageB.listGameReviews();

    await Promise.all([
      storageA.saveGameReview(sampleReview({ retryCompletedPlies: [2] }), {
        mergeRetryCompletedPlies: true,
      }),
      storageB.saveGameReview(sampleReview({ retryCompletedPlies: [4] }), {
        mergeRetryCompletedPlies: true,
      }),
    ]);

    expect((await storageA.getGameReview('review-1'))?.retryCompletedPlies).toEqual([2, 4]);
  });

  it('rejects a Puzzle attempt quota error without leaking the failed transaction promise', async () => {
    const storage = createBrowserStorage({ dbName: `magnum-quota-${crypto.randomUUID()}` });
    await storage.getPuzzleStats();
    let observeAbort!: () => void;
    const aborted = new Promise<void>((resolve) => {
      observeAbort = resolve;
    });
    const quotaFailure = vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementationOnce(function (
      this: IDBObjectStore,
    ) {
      this.transaction.addEventListener('abort', observeAbort, { once: true });
      this.transaction.abort();
      throw new DOMException('Puzzle stats quota exceeded', 'QuotaExceededError');
    });
    const onUnhandled = vi.fn();
    process.on('unhandledRejection', onUnhandled);
    try {
      await expect(
        storage.recordPuzzleAttempt({
          puzzleId: 'p-1',
          result: 'clean',
          timestamp: '2026-01-04T10:00:00.000Z',
        }),
      ).rejects.toMatchObject({ name: 'QuotaExceededError' });
      await aborted;
      // Node reports unhandled rejections after the abort event's microtasks.
      await setImmediate();
      expect(onUnhandled).not.toHaveBeenCalled();
    } finally {
      process.off('unhandledRejection', onUnhandled);
      quotaFailure.mockRestore();
    }
  });

  it('reports memory mode when IndexedDB permanently refuses to open', async () => {
    const dbName = `magnum-newer-${crypto.randomUUID()}`;
    // A database already at a newer version makes opening an older version reject with VersionError.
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
    const modeAwareStorage: StorageRepository & { getStorageMode?: () => string } = storage;
    expect(modeAwareStorage.getStorageMode?.()).toBe('memory');
  });

  it('rejects an aborted mastery write while preserving committed Opening Course progress', async () => {
    const storage = createBrowserStorage({ dbName: `magnum-abort-${crypto.randomUUID()}` });
    const courseId = 'italian-game';
    await toggleCourseBookmark(storage, courseId);
    const previous = await recordQuizMastery(storage, courseId, ['previous-question']);

    const put = IDBObjectStore.prototype.put;
    const abortWrite = vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementationOnce(function (
      this: IDBObjectStore,
      value: unknown,
    ) {
      const request = put.call(this, value);
      this.transaction.abort();
      return request;
    });
    try {
      await expect(recordQuizMastery(storage, courseId, ['new-question'])).rejects.toMatchObject({
        name: 'AbortError',
      });
      expect(await storage.getOpeningProgress(courseId)).toEqual(previous);
    } finally {
      abortWrite.mockRestore();
    }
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
