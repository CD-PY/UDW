import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { CATEGORIES, KITCHEN_STATION, MENU_ITEMS } from '../data/mockData';

function inferStation(categoryId) {
  const key = String(categoryId || '').toLowerCase();
  if (key.includes('dimsum') || key.includes('food') || key.includes('combo') || key.includes('banh')) {
    return KITCHEN_STATION.KITCHEN;
  }
  return KITCHEN_STATION.DRINK;
}

export const useMenuStore = create(
  persist(
    (set) => ({
      categories: CATEGORIES,
      items: MENU_ITEMS.map((item) => ({
        ...item,
        station: item.station || inferStation(item.categoryId || item.category),
      })),

      setItems: (items) => set({ items }),

      addCategory: (name) =>
        set((state) => {
          const id =
            name
              .toLowerCase()
              .normalize('NFD')
              .replace(/[\u0300-\u036f]/g, '')
              .replace(/[^a-z0-9]+/g, '-')
              .replace(/(^-|-$)/g, '') || `cat-${Date.now()}`;
          return {
            categories: [...state.categories, { id, name: name.trim() }],
          };
        }),

      updateCategory: (id, name, orderPosition) =>
        set((state) => {
          const updated = state.categories.map((c) =>
            c.id === id ? { ...c, name: name.trim() } : c
          );
          if (!orderPosition) return { categories: updated };
          const allCat = updated.find((c) => c.id === 'all');
          const rest = updated.filter((c) => c.id !== 'all');
          const currentIdx = rest.findIndex((c) => c.id === id);
          if (currentIdx === -1) return { categories: updated };
          const [moved] = rest.splice(currentIdx, 1);
          const targetIdx = Math.max(0, Math.min(rest.length, Number(orderPosition) - 1));
          rest.splice(targetIdx, 0, moved);
          return { categories: allCat ? [allCat, ...rest] : rest };
        }),

      reorderCategory: (fromId, toId) =>
        set((state) => {
          if (fromId === toId) return state;
          const allCat = state.categories.find((c) => c.id === 'all');
          const rest = state.categories.filter((c) => c.id !== 'all');
          const fromIdx = rest.findIndex((c) => c.id === fromId);
          const toIdx = rest.findIndex((c) => c.id === toId);
          if (fromIdx === -1 || toIdx === -1) return state;
          const [moved] = rest.splice(fromIdx, 1);
          rest.splice(toIdx, 0, moved);
          return { categories: allCat ? [allCat, ...rest] : rest };
        }),

      deleteCategory: (id) =>
        set((state) => ({
          categories: state.categories.filter((c) => c.id !== id),
          items: state.items.filter((i) => i.category !== id),
        })),

      addItem: (item) => {
        const id = item.id || `m-${Date.now()}`;
        const categoryId = item.categoryId || item.category || 'coffee';
        const isAvailable = item.isAvailable ?? item.available ?? true;
        const isBestSeller = Boolean(item.isBestSeller ?? item.bestSeller);
        const created = {
          ...item,
          id,
          category: categoryId,
          categoryId,
          price: Number(item.price) || 0,
          available: isAvailable,
          isAvailable,
          bestSeller: isBestSeller,
          isBestSeller,
          station: item.station || inferStation(categoryId),
        };
        set((state) => ({ items: [...state.items, created] }));
        return created;
      },

      updateItem: (id, updates) =>
        set((state) => ({
          items: state.items.map((i) => {
            if (i.id !== id) return i;
            const categoryId = updates.categoryId || updates.category || i.categoryId || i.category;
            const isAvailable =
              updates.isAvailable ?? updates.available ?? i.isAvailable ?? i.available ?? true;
            const isBestSeller = Boolean(
              updates.isBestSeller ?? updates.bestSeller ?? i.isBestSeller ?? i.bestSeller
            );
            return {
              ...i,
              ...updates,
              category: categoryId,
              categoryId,
              price: Number(updates.price ?? i.price) || 0,
              available: isAvailable,
              isAvailable,
              bestSeller: isBestSeller,
              isBestSeller,
              station: updates.station || i.station || inferStation(categoryId),
            };
          }),
        })),

      deleteItem: (id) =>
        set((state) => ({
          items: state.items.filter((i) => i.id !== id),
        })),

      toggleAvailability: (id) =>
        set((state) => ({
          items: state.items.map((i) => {
            if (i.id !== id) return i;
            const next = !(i.isAvailable !== false && i.available !== false);
            return { ...i, available: next, isAvailable: next };
          }),
        })),
    }),
    {
      name: 'udw-menu-storage',
    }
  )
);
