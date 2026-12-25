import { create } from 'zustand';

const TOKEN_KEY = 'smartstay_token';
const USER_KEY = 'smartstay_user';
const BUILDING_KEY = 'smartstay_building_id';

function readStoredUser() {
  try {
    const raw = localStorage.getItem(USER_KEY) || sessionStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeStoredUser(user, remember = true) {
  const json = JSON.stringify(user);
  if (remember) {
    localStorage.setItem(USER_KEY, json);
    sessionStorage.removeItem(USER_KEY);
  } else {
    sessionStorage.setItem(USER_KEY, json);
    localStorage.removeItem(USER_KEY);
  }
}

export const useAuthStore = create((set) => ({
  token: localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY) || null,
  user: readStoredUser(),
  activeBuildingId: Number(localStorage.getItem(BUILDING_KEY)) || null,

  setAuth: (token, user, remember = true) => {
    if (remember) {
      localStorage.setItem(TOKEN_KEY, token);
      sessionStorage.removeItem(TOKEN_KEY);
    } else {
      sessionStorage.setItem(TOKEN_KEY, token);
      localStorage.removeItem(TOKEN_KEY);
    }
    writeStoredUser(user, remember);

    const firstBuildingId = user?.buildings?.[0]?.id || null;
    if (firstBuildingId) {
      localStorage.setItem(BUILDING_KEY, String(firstBuildingId));
    }
    set({
      token,
      user,
      activeBuildingId: firstBuildingId || Number(localStorage.getItem(BUILDING_KEY)) || null,
    });
  },

  setUser: (user) =>
    set((state) => {
      const remember = Boolean(localStorage.getItem(TOKEN_KEY));
      writeStoredUser(user, remember);
      const buildings = user?.buildings || [];
      const currentValid = buildings.some((b) => b.id === state.activeBuildingId);
      const nextBuildingId = currentValid ? state.activeBuildingId : buildings[0]?.id || null;
      if (nextBuildingId) {
        localStorage.setItem(BUILDING_KEY, String(nextBuildingId));
      }
      return { user, activeBuildingId: nextBuildingId };
    }),

  setActiveBuildingId: (id) => {
    if (id) {
      localStorage.setItem(BUILDING_KEY, String(id));
    }
    set({ activeBuildingId: id });
  },

  logout: () => {
    localStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    sessionStorage.removeItem(USER_KEY);
    set({ token: null, user: null });
  },
}));
