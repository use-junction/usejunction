import Image from "next/image";
import type { Author } from "@/content/types";

/**
 * The author's photo, or their initials when there is none. `size` is in px.
 * Decorative by default (empty alt), because the name is always printed next to it.
 */
export function AuthorAvatar({ author, size, square = false, priority = false, decorative = true }: { author: Author; size: number; square?: boolean; priority?: boolean; decorative?: boolean }) {
  const shape = square ? "" : "rounded-full";
  if (author.image) {
    return (
      <Image
        src={author.image}
        alt={decorative ? "" : author.name}
        width={size}
        height={size}
        priority={priority}
        className={`shrink-0 border border-border object-cover ${shape}`}
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <span
      aria-hidden
      className={`flex shrink-0 items-center justify-center border border-primary/30 bg-primary-pale font-mono font-semibold text-primary ${shape}`}
      style={{ width: size, height: size, fontSize: Math.max(10, Math.round(size / 3.6)) }}
    >
      {author.initials}
    </span>
  );
}
