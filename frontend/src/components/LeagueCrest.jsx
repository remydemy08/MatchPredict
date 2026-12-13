import { useState } from "react";
import { Trophy } from "lucide-react";

export default function LeagueCrest({
  src,
  leagueName = "Football league",
  className = "h-10 w-10",
}) {
  const [failedSrc, setFailedSrc] = useState("");

  if (!src || failedSrc === src) {
    return (
      <span
        role="img"
        aria-label={`${leagueName} logo placeholder`}
        className={`inline-flex shrink-0 items-center justify-center rounded-xl bg-emerald-50 ${className}`}
      >
        <Trophy className="h-1/2 w-1/2 text-emerald-600" strokeWidth={1.7} />
      </span>
    );
  }

  return (
    <img
      src={src}
      alt={`${leagueName} logo`}
      loading="lazy"
      onError={() => setFailedSrc(src)}
      className={`inline-block shrink-0 object-contain ${className}`}
    />
  );
}
