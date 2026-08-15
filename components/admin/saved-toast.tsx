"use client";

import * as React from "react";
import { toast } from "sonner";

/** Shows a one-shot toast after a redirect-based save, then cleans the URL. */
export function SavedToast({ message }: { message: string | null }) {
  const shown = React.useRef(false);

  React.useEffect(() => {
    if (!message || shown.current) return;
    shown.current = true;
    toast.success(message);
    // Drop the query param so a refresh doesn't re-fire the toast.
    const url = new URL(window.location.href);
    url.searchParams.delete("saved");
    window.history.replaceState({}, "", url.pathname + url.search);
  }, [message]);

  return null;
}
