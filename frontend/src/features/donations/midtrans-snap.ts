interface SnapCallbacks {
  onSuccess?: () => void;
  onPending?: () => void;
  onError?: () => void;
  onClose?: () => void;
}

declare global {
  interface Window {
    snap?: {
      pay: (token: string, callbacks?: SnapCallbacks) => void;
    };
  }
}

function loadSnapScript(snapJsUrl: string, clientKey: string): Promise<void> {
  return new Promise((resolve, reject) => {
    if (window.snap) {
      resolve();
      return;
    }
    const script = document.createElement("script");
    script.src = snapJsUrl;
    script.setAttribute("data-client-key", clientKey);
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Gagal memuat Midtrans Snap."));
    document.body.appendChild(script);
  });
}

interface SnapPayment {
  snap_token: string;
  snap_js_url: string;
  client_key: string;
}

/** Buka popup Snap. Mengembalikan false bila popup tidak bisa dibuka. */
export async function openSnapPopup(payment: SnapPayment, callbacks: SnapCallbacks): Promise<boolean> {
  if (!payment.client_key || !payment.snap_js_url || !payment.snap_token) return false;

  try {
    await loadSnapScript(payment.snap_js_url, payment.client_key);
    if (!window.snap) return false;
    window.snap.pay(payment.snap_token, callbacks);
    return true;
  } catch {
    return false;
  }
}
