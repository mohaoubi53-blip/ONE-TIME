import { createElement, useEffect, useRef } from "react";
import { Html5Qrcode } from "html5-qrcode";

// Scanner QR via la caméra (html5-qrcode).
// onDecode(texte) : appelé à chaque QR lu. onNoCamera(message) : aucune caméra / accès refusé.
export default function QrScanner({ onDecode, onNoCamera }) {
  const cb = useRef({ onDecode, onNoCamera });
  cb.current = { onDecode, onNoCamera };
  const id = "ontime-qr-reader";

  useEffect(() => {
    let qr = null, started = false, dead = false;
    (async () => {
      try {
        const cams = await Html5Qrcode.getCameras();
        if (dead) return;
        if (!cams || cams.length === 0) return cb.current.onNoCamera("Aucune caméra détectée sur cet appareil.");
        qr = new Html5Qrcode(id);
        await qr.start(
          { facingMode: "environment" },
          { fps: 10, qrbox: { width: 220, height: 220 } },
          (txt) => cb.current.onDecode(txt),
          () => {}
        );
        started = true;
        if (dead) { await qr.stop(); qr.clear(); }
      } catch (e) {
        if (dead) return;
        const m = String(e && (e.name || e.message || e));
        cb.current.onNoCamera(
          /NotAllowed|Permission/i.test(m) ? "Accès à la caméra refusé : autorisez-la dans le navigateur."
          : /NotFound|Requested device/i.test(m) ? "Aucune caméra détectée sur cet appareil."
          : "Caméra indisponible (HTTPS ou localhost requis)."
        );
      }
    })();
    return () => {
      dead = true;
      if (qr && started) qr.stop().then(() => qr.clear()).catch(() => {});
    };
  }, []);

  return createElement("div", { id, style: { width: "100%", minHeight: 240 } });
}
