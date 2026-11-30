export {
  CHECKMATE_CATEGORIES,
  CHECKMATE_CATEGORY_LABELS,
  type CheckmateCategory,
  type CheckmateDrillExercise,
  type CheckmateExplanation,
  type CheckmateModelGame,
  type CheckmateMoveStep,
  type CheckmatePattern,
  type CheckmateThumbnail,
  type CheckmateWalkthrough,
  type LiveCheckmateDrillExercise,
  type ScriptedCheckmateDrillExercise,
  isLiveCheckmateDrillExercise,
} from './types';
export {
  arrows,
  defineCheckmatePattern,
  highlights,
  mateStep,
  mateThumbnail,
  modelGameMoves,
} from './authoring';
export {
  createCheckmateCatalog,
  checkmateCatalog,
  DEFAULT_CHECKMATE_FILTER,
  type CheckmateCatalog,
  type CheckmateCatalogFilter,
} from './catalog';
export {
  buildModelGameTimeline,
  buildWalkthroughTimeline,
  replayCheckmateLine,
  type CheckmateLinePly,
  type CheckmateTimeline,
  type CheckmateTimelinePosition,
} from './session';
export {
  applyCheckmateDrillDefenderMove,
  canTakeBackCheckmateDrillMove,
  createCheckmateDrillSession,
  getCheckmateDrillExercise,
  getCheckmateDrillHint,
  nextCheckmateDrillExercise,
  requestCheckmateDrillHint,
  restartCheckmateDrillExercise,
  setCheckmateDrillLiveHint,
  submitCheckmateDrillMove,
  takeBackCheckmateDrillMove,
  type CheckmateDrillFailureReason,
  type CheckmateDrillLiveHint,
  type CheckmateDrillSnapshot,
  type CheckmateDrillHint,
  type CheckmateDrillMove,
  type CheckmateDrillMoveResult,
  type CheckmateDrillOutcome,
  type CheckmateDrillPlayedMove,
  type CheckmateDrillSession,
  type CheckmateDrillStatus,
  type CheckmateHintTier,
} from './drillSession';
export {
  chooseFallbackDefenderMove,
  chooseFallbackHintMove,
  queryLiveDrillBestMove,
  resolveLiveDrillHintFromUci,
  type LiveDrillQueryOptions,
  type LiveDrillQueryRole,
} from './liveDrill';
export {
  emptyCheckmateProgress,
  markPatternLearned,
  recordPatternDrillCompletion,
  togglePatternBookmark,
} from './progress';
export { STARTER_CHECKMATE_PATTERNS } from './patterns/starter';
