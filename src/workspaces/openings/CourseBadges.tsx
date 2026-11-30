import { Bookmark, BookmarkCheck } from 'lucide-react';
import type { OpeningCourse } from '../../openings';

export function CourseTags({ course }: { course: OpeningCourse }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      <span className="tag">{course.side === 'white' ? 'White' : 'Black'}</span>
      <span className="tag">{course.skillLevel}</span>
      <span className="tag">{course.eco}</span>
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
      className="icon-btn"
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
