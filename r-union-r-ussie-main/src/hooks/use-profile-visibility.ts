/**
 * Hook to determine field visibility based on the active user profile (RH vs Employee).
 * Reads from localStorage key 'user_profile_preference'.
 */
import { useSyncExternalStore } from "react";

function getActiveProfile(): "rh" | "employee" {
  try {
    const val = localStorage.getItem("user_profile_preference");
    if (val === "emp" || val === "employee") return "employee";
  } catch {}
  return "rh";
}

// Subscribe to storage events for cross-tab sync
function subscribe(cb: () => void) {
  window.addEventListener("storage", cb);
  return () => window.removeEventListener("storage", cb);
}

export function useProfileVisibility() {
  const profile = useSyncExternalStore(subscribe, getActiveProfile, () => "rh" as const);
  const isRH = profile === "rh";

  return {
    activeProfile: profile,
    isRH,
    isEmployee: !isRH,
    showCompanyProfile: isRH,
    showLegalThresholds: isRH,
  };
}
