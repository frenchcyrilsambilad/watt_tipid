import { ReferenceSource } from "../types/types";

interface ReferenceSourceDetailsProps {
  source: ReferenceSource;
  /** Admins are warned about missing citations; households get a neutral hint */
  audience?: "admin" | "household";
}

export function ReferenceSourceDetails({ source, audience = "admin" }: Readonly<ReferenceSourceDetailsProps>) {
  const publicUrl = source.source_url && /^https?:\/\//i.test(source.source_url) ? source.source_url : null;
  let citation;
  if (publicUrl && source.source_name) {
    citation = <p>Source: <a className="underline" href={publicUrl} target="_blank" rel="noopener noreferrer">{source.source_name}</a>{source.source_checked_on ? ` · Reviewed ${source.source_checked_on}` : " · Review date not recorded"}</p>;
  } else if (audience === "admin") {
    citation = <p className="text-amber-700 dark:text-amber-300">Source not verified. Confirm the actual appliance label or utility advisory.</p>;
  } else {
    citation = <p>No source recorded. Check your appliance&apos;s label or your latest bill to confirm.</p>;
  }
  return (
    <div className="space-y-1 text-xs text-muted-foreground break-words">
      {citation}
      {source.assumptions && <p>{source.assumptions}</p>}
    </div>
  );
}
