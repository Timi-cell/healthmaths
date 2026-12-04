"use client";
import { useEffect, useRef, useState } from "react";
import UpdateModal from "@/components/UpdateModal";
import { track } from "@/lib/analytics";

export default function RegisterSW() {
  const [toast, setToast] = useState("");
  const [waiting, setWaiting] = useState<ServiceWorker | null>(null);
  const [updateModalOpen, setUpdateModalOpen] = useState(false);
  const toastTimeout = useRef<number | null>(null);
  const dismissedWorker = useRef<ServiceWorker | null>(null);

  useEffect(() => {
    const showUpdatedToast = () => {
      setToast("App Updated!");
      if (toastTimeout.current !== null)
        window.clearTimeout(toastTimeout.current);
      toastTimeout.current = window.setTimeout(() => {
        setToast("");
        toastTimeout.current = null;
      }, 4000);
      delete document.documentElement.dataset.updateComplete;
    };
    addEventListener("healthmaths:update-complete", showUpdatedToast);
    if (document.documentElement.dataset.updateComplete === "true")
      showUpdatedToast();
    const on = (e: Event) => {
      const detail: unknown = (e as CustomEvent<unknown>).detail;
      const message =
        typeof detail === "object" &&
        detail !== null &&
        "message" in detail &&
        typeof detail.message === "string"
          ? detail.message
          : String(detail);
      const durationMs =
        typeof detail === "object" &&
        detail !== null &&
        "durationMs" in detail &&
        typeof detail.durationMs === "number" &&
        Number.isFinite(detail.durationMs) &&
        detail.durationMs > 0
          ? detail.durationMs
          : 4000;
      setToast(message);
      if (toastTimeout.current !== null)
        window.clearTimeout(toastTimeout.current);
      toastTimeout.current = window.setTimeout(() => {
        setToast("");
        toastTimeout.current = null;
      }, durationMs);
    };
    addEventListener("healthmaths:toast", on);
    return () => {
      removeEventListener("healthmaths:update-complete", showUpdatedToast);
      removeEventListener("healthmaths:toast", on);
      if (toastTimeout.current !== null)
        window.clearTimeout(toastTimeout.current);
    };
  }, []);

  useEffect(() => {
    if (
      !("serviceWorker" in navigator) ||
      process.env.NODE_ENV !== "production"
    )
      return;
    let reloading = false;
    let wantsUpdate = false;
    let disposed = false;
    let cleanupRegistrationListeners = () => {};
    const sw = navigator.serviceWorker;
    const onControllerChange = () => {
      if (wantsUpdate && !reloading) {
        track("update_applied");
        reloading = true;
        try {
          sessionStorage.setItem("healthmaths:update-reload-pending", "true");
        } catch {
          // Reload even when storage is unavailable; the app remains usable.
        }
        location.reload();
      }
    };
    const applyUpdate = () => {
      wantsUpdate = true;
    };
    const appWindow = window as Window & { __applyUpdate?: () => void };

    const presentUpdate = (worker: ServiceWorker) => {
      if (dismissedWorker.current === worker) return;
      if (!navigator.onLine) return;
      if (!sw.controller) return;
      setWaiting(worker);
      setUpdateModalOpen(true);
    };

    sw.register("/sw.js")
      .then((reg) => {
        if (disposed) return;
        const checkForUpdate = () => {
          if (navigator.onLine) reg.update().catch(() => {});
        };

        const showWaitingUpdate = (worker: ServiceWorker) => {
          if (reg.waiting !== worker) return;
          presentUpdate(worker);
        };
        if (reg.waiting && sw.controller) showWaitingUpdate(reg.waiting);
        const onUpdateFound = () => {
          const w = reg.installing;
          w?.addEventListener("statechange", () => {
            if (w.state === "installed" && sw.controller && reg.waiting === w)
              showWaitingUpdate(w);
          });
        };
        reg.addEventListener("updatefound", onUpdateFound);
        checkForUpdate();
        const onOnline = () => {
          checkForUpdate();
          if (reg.waiting && sw.controller && dismissedWorker.current !== reg.waiting)
            presentUpdate(reg.waiting);
        };
        const onVisibility = () => {
          if (document.visibilityState === "visible") {
            checkForUpdate();
            if (reg.waiting && sw.controller && dismissedWorker.current !== reg.waiting && navigator.onLine)
              presentUpdate(reg.waiting);
          }
        };
        addEventListener("online", onOnline);
        document.addEventListener("visibilitychange", onVisibility);
        cleanupRegistrationListeners = () => {
          reg.removeEventListener("updatefound", onUpdateFound);
          removeEventListener("online", onOnline);
          document.removeEventListener("visibilitychange", onVisibility);
        };
      })
      .catch(() => {});

    sw.addEventListener("controllerchange", onControllerChange);
    appWindow.__applyUpdate = applyUpdate;

    navigator.storage?.persist?.().catch(() => {});
    sw.ready
      .then(() => {
        if (localStorage.getItem("healthmaths:offline-ready")) return;
        localStorage.setItem("healthmaths:offline-ready", "1");
        window.dispatchEvent(
          new CustomEvent("healthmaths:toast", {
            detail: "Ready to use offline.",
          }),
        );
      })
      .catch(() => {});

    return () => {
      disposed = true;
      cleanupRegistrationListeners();
      sw.removeEventListener("controllerchange", onControllerChange);
      if (appWindow.__applyUpdate === applyUpdate)
        delete appWindow.__applyUpdate;
    };
  }, []);

  const handleUpdate = () => {
    (window as Window & { __applyUpdate?: () => void }).__applyUpdate?.();
    document.documentElement.dataset.showIntro = "true";
    document.documentElement.dataset.introStart = String(Date.now());
    document.documentElement.dataset.updating = "true";
    window.dispatchEvent(new Event("healthmaths:updating"));
    waiting?.postMessage({ type: "SKIP_WAITING" });
    setUpdateModalOpen(false);
  };

  const handleIgnore = () => {
    if (waiting) dismissedWorker.current = waiting;
    setUpdateModalOpen(false);
    setWaiting(null);
  };

  return (
    <>
      <UpdateModal
        open={updateModalOpen}
        onUpdate={handleUpdate}
        onIgnore={handleIgnore}
      />
      {toast ? (
        <div className="toast" role="status">
          {toast}
        </div>
      ) : null}
    </>
  );
}
