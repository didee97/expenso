"use client";

import { useEffect, useState } from "react";

type PromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

export function InstallApp() {
  const [mounted, setMounted] = useState(false);
  const [standalone, setStandalone] = useState(false);
  const [ios, setIos] = useState(false);
  const [prompt, setPrompt] = useState<PromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    setMounted(true);

    const displayStandalone = window.matchMedia("(display-mode: standalone)").matches;
    const iosStandalone =
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
    setStandalone(displayStandalone || iosStandalone);

    setIos(
      /iPad|iPhone|iPod/.test(navigator.userAgent) ||
        (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1),
    );

    const onPrompt = (event: Event) => {
      event.preventDefault();
      setPrompt(event as PromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setPrompt(null);
    };

    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  async function install() {
    if (!prompt) return;
    try {
      await prompt.prompt();
      const choice = await prompt.userChoice;
      if (choice.outcome === "accepted") setInstalled(true);
    } catch {
      /* The browser may refuse a second prompt; instructions remain below. */
    }
    setPrompt(null);
  }

  if (!mounted || standalone || installed) return null;

  return (
    <>
      <div className="section-head"><h2>Install</h2></div>
      <div className="panel">
        <div className="h">
          <svg width="14" height="16" viewBox="0 0 14 16" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true">
            <rect x="2" y="1" width="10" height="14" rx="2" />
            <path d="M5.5 13.2h3" />
          </svg>
          Get the Expenso app
        </div>
        <p>
          Add Expenso to your home screen. It opens full screen and behaves like an app — no app store required.
        </p>

        {prompt ? (
          <button type="button" className="btn btn-primary" style={{ marginTop: 12 }} onClick={install}>
            Install Expenso
          </button>
        ) : ios ? (
          <div className="install-steps">
            <div><b>1.</b> Tap the <b>Share</b> button in Safari.</div>
            <div><b>2.</b> Choose <b>Add to Home Screen</b>.</div>
            <div><b>3.</b> Tap <b>Add</b>.</div>
          </div>
        ) : (
          <div className="install-steps">
            <div>
              Open this site in Chrome or Safari on your phone, then choose <b>Install app</b> or{" "}
              <b>Add to Home Screen</b> from the browser menu.
            </div>
          </div>
        )}
      </div>
    </>
  );
}
