import { ReferenceSource } from "../types/types";

export function ReferenceSourceDetails({ source }: Readonly<{ source: ReferenceSource }>) {
  const publicUrl = source.source_url && /^https?:\/\//i.test(source.source_url) ? source.source_url : null;
  return (
    <div className="space-y-1 text-xs text-muted-foreground break-words">
      {publicUrl && source.source_name ? (
        <p>Source: <a className="underline" href={publicUrl} target="_blank" rel="noopener noreferrer">{source.source_name}</a>{source.source_checked_on ? ` · Reviewed ${source.source_checked_on}` : " · Review date not recorded"}</p>
      ) : <p className="text-amber-700 dark:text-amber-300">Source not verified. Confirm the actual appliance label or utility advisory.</p>}
      {source.assumptions && <p>{source.assumptions}</p>}
    </div>
  );
}
