import { create } from 'zustand';
import { INITIAL_ORDERS, ORDER_STATUS, TABLES } from '../data/mockData';
import { realtimeService } from '../api/client';

export const useSessionStore = create((set, get) => ({
  tableId: '1',
  cart: [],
  orders: INITIAL_ORDERS,
  tables: TABLES,

  setTableId: (tableId) => set({ tableId: String(tableId) }),

  addToCart: (item, note = '') => {
    const { cart } = get();
    const existingIndex = cart.findIndex((c) => c.id === item.id && c.note === note);
    if (existingIndex > -1) {
      const updated = [...cart];
      updated[existingIndex] = {
        ...updated[existingIndex],
        quantity: updated[existingIndex].quantity + 1,
      };
      set({ cart: updated });
    } else {
      set({ cart: [...cart, { ...item, quantity: 1, note }] });
    }
  },

  updateQuantity: (id, note, delta) => {
    const updated = get()
      .cart.map((c) =>
        c.id === id && c.note === note ? { ...c, quantity: c.quantity + delta } : c
      )
      .filter((c) => c.quantity > 0);
    set({ cart: updated });
  },

  clearCart: () => set({ cart: [] }),

  placeOrder: (itemNotes = {}) => {
    const { cart, tableId, tables, orders } = get();
    if (cart.length === 0) return null;

    const table = tables.find((t) => t.id === String(tableId));
    const newOrder = {
      id: `ORD-${Math.floor(1000 + Math.random() * 9000)}`,
      tableId: String(tableId),
      tableName: table ? table.name : `Bàn ${tableId}`,
      status: ORDER_STATUS.PENDING,
      createdAt: new Date().toISOString(),
      items: cart.map(({ id, name, price, quantity, note }) => ({
        id,
        name,
        price,
        quantity,
        note: itemNotes[id]?.trim() || note || '',
      })),
    };

    set({ orders: [newOrder, ...orders], cart: [] });
    realtimeService.emit('ORDER_CREATED', newOrder);
    return newOrder;
  },

  updateOrderStatus: (orderId, status) => {
    const updated = get().orders.map((o) => (o.id === orderId ? { ...o, status } : o));
    set({ orders: updated });
    realtimeService.emit('ORDER_UPDATED', { orderId, status });
  },
}));

