"use client";

import { Button, downloadFile } from "@portfolio/ui";
import { Check, Copy, Download } from "lucide-react";
import { useState } from "react";

export function JsonView({ value, filename }: { value: unknown; filename: string }) {
  const [copied, setCopied] = useState(false);
  const json = JSON.stringify(value, null, 2);
  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <Button
          size="sm"
          variant="outline"
          onClick={async () => {
            await navigator.clipboard.writeText(json);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          }}
        >
          {copied ? <Check aria-hidden /> : <Copy aria-hidden />} {copied ? "Copied" : "Copy"}
        </Button>
        <Button size="sm" onClick={() => downloadFile(filename, json)}>
          <Download aria-hidden /> Download JSON
        </Button>
      </div>
      <pre
        className="bg-muted max-h-[520px] overflow-auto rounded-lg p-4 text-xs leading-5"
        tabIndex={0}
        aria-label="Extracted JSON"
      >
        {json}
      </pre>
    </div>
  );
}
