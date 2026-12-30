import {
  collection,
  doc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../config/firebase';
import { KITCHEN_STATION } from '../data/mockData';

export function inferStationFromCategory(categoryId) {
  const key = String(categoryId || '').toLowerCase();
  if (key.includes('dimsum') || key.includes('food') || key.includes('combo') || key.includes('banh')) {
    return KITCHEN_STATION.KITCHEN;
  }
  return KITCHEN_STATION.DRINK;
}

/**
 * Lắng nghe menu_items thời gian thực từ Firestore
 */
export function subscribeMenuItems(callback, onError) {
  if (!isFirebaseConfigured || !db) return () => {};
  return onSnapshot(
    collection(db, 'menu_items'),
    (snapshot) => {
      const items = snapshot.docs.map((d) => {
        const data = d.data();
        const isAvailable = data.isAvailable !== false && data.available !== false;
        const categoryId = data.categoryId || data.category || 'coffee';
        return {
          ...data,
          id: d.id,
          category: categoryId,
          categoryId,
          price: Number(data.price) || 0,
          available: isAvailable,
          isAvailable,
          bestSeller: Boolean(data.isBestSeller ?? data.bestSeller),
          isBestSeller: Boolean(data.isBestSeller ?? data.bestSeller),
          station: data.station || inferStationFromCategory(categoryId),
        };
      });
      callback(items);
    },
    (err) => {
      if (onError) onError(err);
    }
  );
}

/**
 * Lưu / cập nhật món ăn vào Firestore `menu_items/{id}`
 */
export async function saveMenuItemToFirestore(item) {
  if (!isFirebaseConfigured || !db || !item?.id) return;
  const categoryId = item.categoryId || item.category || 'coffee';
  const isAvailable = item.isAvailable !== false && item.available !== false;
  const isBestSeller = Boolean(item.isBestSeller ?? item.bestSeller);
  await setDoc(
    doc(db, 'menu_items', item.id),
    {
      id: item.id,
      name: item.name.trim(),
      categoryId,
      price: Number(item.price) || 0,
      image: item.image || '/images/Bac_Xiu.jpg',
      description: item.description || '',
      station: item.station || inferStationFromCategory(categoryId),
      isAvailable,
      isBestSeller,
      isNew: Boolean(item.isNew),
      isCombo: Boolean(item.isCombo),
      sizes: Array.isArray(item.sizes) ? item.sizes : [],
      toppings: Array.isArray(item.toppings) ? item.toppings : [],
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}

export async function toggleMenuItemAvailability(itemId, isAvailable) {
  if (!isFirebaseConfigured || !db || !itemId) return;
  await updateDoc(doc(db, 'menu_items', itemId), {
    isAvailable: Boolean(isAvailable),
    updatedAt: serverTimestamp(),
  });
}

/**
 * Lưu danh mục món vào `store_config/public.categories`
 */
export async function saveCategoriesToFirestore(categories) {
  if (!isFirebaseConfigured || !db) return;
  const normalized = categories
    .filter((c) => c.id !== 'all')
    .map((c, idx) => ({
      id: c.id,
      name: c.name,
      sortOrder: idx + 1,
    }));
  await setDoc(
    doc(db, 'store_config', 'public'),
    {
      categories: normalized,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}

