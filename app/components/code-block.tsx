"use client";

import { useEffect, useRef, useState } from "react";
import { FiCopy, FiCheck } from "react-icons/fi";

export function CopyButton() {
  const [copied, setCopied] = useState(false);
  const resetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (resetTimer.current) clearTimeout(resetTimer.current);
  }, []);

  const handleCopy = async (e: React.MouseEvent<HTMLButtonElement>) => {
    const wrapper = (e.currentTarget as HTMLElement).closest(
      "[data-code-wrapper]"
    );
    const raw = wrapper?.querySelector("pre")?.textContent ?? "";
    try {
      let copiedViaApi = false;
      if (navigator.clipboard?.writeText) {
        try {
          await navigator.clipboard.writeText(raw);
          copiedViaApi = true;
        } catch {
          // Firefox may expose the API but reject without permission,
          // and Safari rejects outside a user gesture; fall through.
        }
      }
      if (!copiedViaApi) {
        // Safari < 13.1, older Firefox, and non-secure contexts have no
        // async Clipboard API; use the legacy selection-based copy.
        const textarea = document.createElement("textarea");
        textarea.value = raw;
        textarea.setAttribute("readonly", "");
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.select();
        const ok = document.execCommand("copy");
        textarea.remove();
        if (!ok) throw new Error("Copy failed");
      }
      setCopied(true);
      if (resetTimer.current) clearTimeout(resetTimer.current);
      resetTimer.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <button
      onClick={handleCopy}
      aria-label="Copy code to clipboard"
      title={copied ? "Copied" : "Copy code"}
      className="inline-flex h-10 items-center gap-1.5 rounded-sm border border-transparent px-2.5 text-[11px] font-medium text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-900 focus-visible:ring-2 focus-visible:ring-gray-400 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-gray-100 dark:focus-visible:ring-gray-600"
    >
      {copied ? (
        <><FiCheck size={13} className="text-emerald-600 dark:text-emerald-400" /><span>Copied</span></>
      ) : (
        <><FiCopy size={13} /><span>Copy</span></>
      )}
    </button>
  );
}
