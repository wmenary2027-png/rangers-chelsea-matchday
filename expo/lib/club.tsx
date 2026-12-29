import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useState } from "react";

import { type Club, type ClubKey, clubs } from "./football";

const STORAGE_KEY = "selected-club";

const ClubContext = createContext<{ club: Club; select: (key: ClubKey) => void }>({
  club: clubs.rangers,
  select: () => {},
});

/** Which of the two clubs the screens are showing; the choice is kept between visits. */
export function ClubProvider({ children }: { children: ReactNode }) {
  const [key, setKey] = useState<ClubKey>("rangers");

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((saved) => {
        if (saved === "rangers" || saved === "chelsea") setKey(saved);
      })
      .catch(() => {});
  }, []);

  const select = useCallback((next: ClubKey) => {
    setKey(next);
    AsyncStorage.setItem(STORAGE_KEY, next).catch(() => {});
  }, []);

  const value = useMemo(() => ({ club: clubs[key], select }), [key, select]);
  return <ClubContext.Provider value={value}>{children}</ClubContext.Provider>;
}

export function useClub() {
  return useContext(ClubContext);
}
