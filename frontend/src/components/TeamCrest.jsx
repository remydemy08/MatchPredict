import { useState } from "react";
import { Shield } from "lucide-react";

export default function TeamCrest({
  src,
  teamName = "Football team",
  className = "h-9 w-9",
}) {
  const [failedSrc, setFailedSrc] = useState("");

  if (!src || failedSrc === src) {
    return (
      <span
        role="img"
        aria-label={`${teamName} crest placeholder`}
        className={`inline-flex shrink-0 items-center justify-center rounded-full bg-slate-700/80 ${className}`}
      >
        <Shield className="h-1/2 w-1/2 text-slate-300" strokeWidth={1.7} />
      </span>
    );
  }

  return (
    <img
      src={src}
      alt={`${teamName} crest`}
      loading="lazy"
      onError={() => setFailedSrc(src)}
      className={`inline-block shrink-0 object-contain ${className}`}
    />
  );
}
