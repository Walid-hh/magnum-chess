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
  createCheckmateDrillSession,
  getCheckmateDrillExercise,
  getCheckmateDrillHint,
  nextCheckmateDrillExercise,
  requestCheckmateDrillHint,
  restartCheckmateDrillExercise,
  submitCheckmateDrillMove,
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
  emptyCheckmateProgress,
  markPatternLearned,
  recordPatternDrillCompletion,
  togglePatternBookmark,
} from './progress';
export { STARTER_CHECKMATE_PATTERNS } from './patterns/starter';
