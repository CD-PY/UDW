import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { CATEGORIES, MENU_ITEMS } from '../data/mockData';

export const useMenuStore = create(
  persist(
    (set) => ({
      categories: CATEGORIES,
      items: MENU_ITEMS,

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

      addItem: (item) =>
        set((state) => ({
          items: [
            ...state.items,
            {
              ...item,
              id: `m-${Date.now()}`,
              price: Number(item.price) || 0,
              available: item.available ?? true,
            },
          ],
        })),

      updateItem: (id, updates) =>
        set((state) => ({
          items: state.items.map((i) =>
            i.id === id
              ? { ...i, ...updates, price: Number(updates.price ?? i.price) || 0 }
              : i
          ),
        })),

      deleteItem: (id) =>
        set((state) => ({
          items: state.items.filter((i) => i.id !== id),
        })),

      toggleAvailability: (id) =>
        set((state) => ({
          items: state.items.map((i) =>
            i.id === id
              ? {
                  ...i,
                  available: !(i.isAvailable ?? i.available ?? true),
                  isAvailable: !(i.isAvailable ?? i.available ?? true),
                }
              : i
          ),
        })),

      applyDishRatings: (reviews = []) =>
        set((state) => {
          const ratingMap = new Map(reviews.map((r) => [String(r.menuItemId), Number(r.rating || 5)]));
          return {
            items: state.items.map((item) => {
              if (!ratingMap.has(String(item.id))) return item;
              const newRating = ratingMap.get(String(item.id));
              const prevCount = Number(item.ratingCount || 0);
              const prevAvg = Number(item.ratingAvg || 0);
              const nextCount = prevCount + 1;
              const nextAvg = Math.round(((prevAvg * prevCount + newRating) / nextCount) * 10) / 10;
              return { ...item, ratingCount: nextCount, ratingAvg: nextAvg };
            }),
          };
        }),
    }),
    {
      name: 'udw-menu-storage',
    }
  )
);
