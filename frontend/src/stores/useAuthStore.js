import { create } from 'zustand';

const TOKEN_KEY = 'smartstay_token';
const BUILDING_KEY = 'smartstay_building_id';

export const useAuthStore = create((set) => ({
  token: localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY) || null,
  user: null,
  activeBuildingId: Number(localStorage.getItem(BUILDING_KEY)) || null,

  setAuth: (token, user, remember = true) => {
    if (remember) {
      localStorage.setItem(TOKEN_KEY, token);
      sessionStorage.removeItem(TOKEN_KEY);
    } else {
      sessionStorage.setItem(TOKEN_KEY, token);
      localStorage.removeItem(TOKEN_KEY);
    }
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
    set({ token: null, user: null });
  },
}));
