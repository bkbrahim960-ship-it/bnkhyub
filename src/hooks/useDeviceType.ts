/**
 * BNKhub — Detect the device type on page load.
 * Used by the download page to adapt the presented device cards.
 */
import { useEffect, useState } from "react";

export type DeviceType = "tv" | "phone" | "tablet" | "ios" | "desktop" | "unknown";

export const detectDeviceType = (): DeviceType => {
  if (typeof navigator === "undefined") return "unknown";
  const ua = navigator.userAgent;
  if (/iPad|iPhone|iPod/.test(ua)) return "ios";
  if (/Android/.test(ua)) {
    if (/Tablet|Android.*Touch/.test(ua) && !/Mobile/.test(ua)) return "tablet";
    return "phone";
  }
  if (/TV|Living Room|AppleTV|Chromecast|CrKey|Roku|SmartTV|WebTV|GoogleTV/.test(ua)) return "tv";
  return "desktop";
};

export const useDeviceType = (): DeviceType => {
  const [device, setDevice] = useState<DeviceType>(() => detectDeviceType());

  useEffect(() => {
    const update = () => setDevice(detectDeviceType());
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  return device;
};
