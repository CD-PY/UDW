import { doc, runTransaction, serverTimestamp } from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../config/firebase';
import { COLLECTIONS } from './firestoreService';

const REVIEWS_COLLECTION = 'reviews';

/**
 * Gửi đánh giá 1-5 sao sau thanh toán (chống đánh giá trùng theo sessionId_menuItemId_uid).
 * Cập nhật điểm trung bình (ratingAvg, ratingCount) trên menu_items khi kết nối Firestore.
 */
export async function submitFirestoreReviews({ sessionId, uid, reviews }) {
  if (!isFirebaseConfigured || !db) {
    return { mode: 'mock', count: reviews.length };
  }

  let submitted = 0;

  for (const rev of reviews) {
    const rating = Math.min(5, Math.max(1, Math.round(Number(rev.rating) || 5)));
    const comment = String(rev.comment || '').trim().slice(0, 500);
    const reviewId = `${sessionId}_${rev.menuItemId}_${uid}`;
    const reviewRef = doc(db, REVIEWS_COLLECTION, reviewId);
    const menuRef = doc(db, COLLECTIONS.MENU_ITEMS, String(rev.menuItemId));

    await runTransaction(db, async (tx) => {
      const existing = await tx.get(reviewRef);
      if (existing.exists()) return;

      const menuSnap = await tx.get(menuRef);
      tx.set(reviewRef, {
        id: reviewId,
        sessionId: String(sessionId),
        menuItemId: String(rev.menuItemId),
        rating,
        comment,
        createdByUid: uid,
        createdAt: serverTimestamp(),
      });

      if (menuSnap.exists()) {
        const m = menuSnap.data();
        const prevCount = Number(m.ratingCount || 0);
        const prevSum = Number(m.ratingSum ?? prevCount * Number(m.ratingAvg || 0));
        const nextCount = prevCount + 1;
        const nextSum = prevSum + rating;
        const nextAvg = Math.round((nextSum / nextCount) * 10) / 10;

        tx.update(menuRef, {
          ratingCount: nextCount,
          ratingSum: nextSum,
          ratingAvg: nextAvg,
          lastReviewId: reviewId,
          updatedAt: serverTimestamp(),
        });
      }
      submitted += 1;
    });
  }

  return { mode: 'firestore', count: submitted };
}
