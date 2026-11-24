import { Bookmark, BookmarkCheck } from 'lucide-react';
import type { OpeningCourse } from '../../openings';

export function CourseTags({ course }: { course: OpeningCourse }) {
  const tagClass =
    'rounded-full border border-[var(--line)] px-2 py-0.5 text-[11px] font-semibold text-[var(--muted)]';
  return (
    <div className="flex flex-wrap gap-1.5">
      <span className={tagClass}>{course.side === 'white' ? 'White' : 'Black'}</span>
      <span className={tagClass}>{course.skillLevel}</span>
      <span className={tagClass}>{course.eco}</span>
    </div>
  );
}

export function BookmarkButton({
  courseName,
  bookmarked,
  onToggle,
}: {
  courseName: string;
  bookmarked: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      className="quiet-btn"
      aria-pressed={bookmarked}
      aria-label={`Bookmark ${courseName}`}
      onClick={onToggle}
    >
      {bookmarked ? (
        <BookmarkCheck size={15} aria-hidden="true" />
      ) : (
        <Bookmark size={15} aria-hidden="true" />
      )}
    </button>
  );
}
