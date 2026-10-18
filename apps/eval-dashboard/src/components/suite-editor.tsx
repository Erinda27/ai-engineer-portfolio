"use client";

import { Alert, Button, Textarea } from "@portfolio/ui";
import { useState } from "react";
import { suiteSchema, type EvalSuite } from "@/lib/suite";

/** Edit the suite as JSON, validated with the same Zod schema the server uses. */
export function SuiteEditor({ suite, onChange }: { suite: EvalSuite; onChange: (s: EvalSuite) => void }) {
  const [text, setText] = useState(() => JSON.stringify(suite, null, 2));
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  function apply() {
    setSaved(false);
    try {
      const parsed = suiteSchema.safeParse(JSON.parse(text));
      if (!parsed.success) {
        setError(
          parsed.error.issues
            .slice(0, 5)
            .map((i) => `${i.path.join(".") || "suite"}: ${i.message}`)
            .join("\n"),
        );
        return;
      }
      setError(null);
      setSaved(true);
      onChange(parsed.data);
    } catch {
      setError("Not valid JSON.");
    }
  }

  return (
    <div className="space-y-2">
      <label htmlFor="suite-json" className="text-sm font-medium">
        Suite JSON
      </label>
      <Textarea
        id="suite-json"
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={14}
        className="font-mono text-xs"
        spellCheck={false}
      />
      <div className="flex items-center gap-2">
        <Button size="sm" onClick={apply}>
          Apply suite
        </Button>
        {saved && <span className="text-success text-xs">Suite updated.</span>}
      </div>
      {error && (
        <Alert variant="error" title="Invalid suite">
          <span className="whitespace-pre-wrap">{error}</span>
        </Alert>
      )}
    </div>
  );
}
