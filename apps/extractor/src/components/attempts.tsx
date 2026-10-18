import { Badge } from "@portfolio/ui";

export interface Attempt {
  attempt: number;
  ok: boolean;
  errors: string[];
}

/** Shows each validation round, which makes the retry loop visible to reviewers. */
export function Attempts({ attempts }: { attempts: Attempt[] }) {
  return (
    <ol className="space-y-2" aria-label="Validation attempts">
      {attempts.map((a) => (
        <li key={a.attempt} className="rounded-md border p-2 text-sm">
          <div className="flex items-center gap-2">
            <span className="font-medium">Attempt {a.attempt}</span>
            <Badge variant={a.ok ? "success" : "destructive"}>{a.ok ? "Valid" : "Invalid"}</Badge>
          </div>
          {a.errors.length > 0 && (
            <ul className="text-muted-foreground mt-1 list-disc pl-5 text-xs">
              {a.errors.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          )}
        </li>
      ))}
    </ol>
  );
}
