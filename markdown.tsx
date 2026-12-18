// Markdown for notes, summaries and updates. Output goes through DOMPurify,
// links open in a new tab, and no HTML from the source survives unsanitized.
import React, { useMemo } from "react";
import { marked } from "marked";
import DOMPurify from "dompurify";

marked.use({ gfm: true, breaks: true });
DOMPurify.addHook("afterSanitizeAttributes", (node) => {
  if (node.tagName === "A") {
    node.setAttribute("target", "_blank");
    node.setAttribute("rel", "noopener noreferrer");
  }
});

export function Markdown({ text, className = "" }: { text: string; className?: string }) {
  const html = useMemo(
    () =>
      DOMPurify.sanitize(marked.parse(text || "", { async: false }) as string, {
        FORBID_TAGS: ["style", "img", "iframe", "form", "input"],
        FORBID_ATTR: ["style"],
      }),
    [text],
  );
  return <div className={"prose " + className} dangerouslySetInnerHTML={{ __html: html }} />;
}
