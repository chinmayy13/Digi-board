const KEY = "digiboard:name";

export const getStoredName = () => {
  if (typeof window === "undefined") return "";
  try {
    return localStorage.getItem(KEY) || "";
  } catch {
    return "";
  }
};

export const storeName = (name: string) => {
  try {
    localStorage.setItem(KEY, name.trim());
  } catch {
    // storage may be unavailable (private mode); not critical
  }
};
