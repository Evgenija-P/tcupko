"use client";

import Script from "next/script";
import { useCallback, useRef } from "react";

type Api = {
  render: (el: HTMLElement, options: Record<string, unknown>) => string;
  remove: (id: string) => void;
};
declare global {
  interface Window {
    turnstile?: Api;
  }
}

type Props = {
  siteKey: string;
  /** Must be stable (a state setter). Called with "" when the token expires or fails. */
  onToken: (token: string) => void;
};

/**
 * Cloudflare Turnstile: normally invisible, shows a check only if it doubts the visitor.
 * The token is single-use: to get a new one, remount the component (change its `key`).
 */
export function Turnstile({ siteKey, onToken }: Props) {
  const widget = useRef<string | undefined>(undefined);
  const box = useRef<HTMLDivElement | null>(null);

  const render = useCallback(() => {
    if (widget.current || !box.current || !window.turnstile) return;
    widget.current = window.turnstile.render(box.current, {
      sitekey: siteKey,
      appearance: "interaction-only",
      language: "uk",
      callback: onToken,
      "expired-callback": () => onToken(""),
      "error-callback": () => onToken(""),
    });
  }, [siteKey, onToken]);

  // ref callback with cleanup: the widget lives exactly as long as the element
  const attach = useCallback(
    (el: HTMLDivElement | null) => {
      box.current = el;
      render();
      return () => {
        if (widget.current) window.turnstile?.remove(widget.current);
        widget.current = undefined;
      };
    },
    [render],
  );

  return (
    <>
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
        strategy="afterInteractive"
        onReady={render}
      />
      <div ref={attach} />
    </>
  );
}
