/**
 * Script đẩy dữ liệu mẫu lên Firestore (Issue #2)
 * Chạy: node scripts/seed.js
 * Yêu cầu: đã tạo file .env từ .env.example với thông tin Firebase Project.
 */
import 'dotenv/config';
import { initializeApp } from 'firebase/app';
import { getFirestore, doc, setDoc, serverTimestamp } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: process.env.VITE_FIREBASE_API_KEY,
  authDomain: process.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: process.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.VITE_FIREBASE_APP_ID,
};

if (!firebaseConfig.apiKey || !firebaseConfig.projectId) {
  console.error('❌ Thiếu cấu hình Firebase trong file .env!');
  process.exit(1);
}

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

const SEED_TABLES = [
  { id: '1', name: 'Bàn 01', area: 'Trong nhà', seats: 2, status: 'AVAILABLE' },
  { id: '2', name: 'Bàn 02', area: 'Trong nhà', seats: 4, status: 'AVAILABLE' },
  { id: '3', name: 'Bàn 03', area: 'Trong nhà', seats: 4, status: 'AVAILABLE' },
  { id: '4', name: 'Bàn 04', area: 'Gần cửa sổ', seats: 6, status: 'AVAILABLE' },
  { id: '5', name: 'Bàn 05', area: 'Ngoài sân', seats: 2, status: 'AVAILABLE' },
  { id: '6', name: 'Bàn 06', area: 'Ngoài sân', seats: 4, status: 'AVAILABLE' },
];

const SEED_MENU_ITEMS = [
  { id: 'm1', name: 'Combo Sáng', category: 'combo', price: 49000, station: 'BAR', isAvailable: true, isBestSeller: true, sortOrder: 1 },
  { id: 'm2', name: 'Combo Ăn Trưa', category: 'combo', price: 69000, station: 'KITCHEN', isAvailable: true, isBestSeller: false, sortOrder: 2 },
  { id: 'm3', name: 'Bạc Xỉu', category: 'coffee', price: 26000, station: 'BAR', isAvailable: true, isBestSeller: true, sortOrder: 3 },
  { id: 'm4', name: 'Cà phê đen', category: 'coffee', price: 25000, station: 'BAR', isAvailable: true, isBestSeller: false, sortOrder: 4 },
  { id: 'm5', name: 'Cà phê sữa đá', category: 'coffee', price: 29000, station: 'BAR', isAvailable: true, isBestSeller: true, sortOrder: 5 },
  { id: 'm6', name: 'Trà sữa hương lài', category: 'milktea', price: 35000, station: 'BAR', isAvailable: true, isBestSeller: true, sortOrder: 6 },
  { id: 'm7', name: 'Trà ô long', category: 'milktea', price: 36000, station: 'BAR', isAvailable: true, isBestSeller: false, sortOrder: 7 },
  { id: 'm8', name: 'Trà đào cam sả', category: 'tea', price: 38000, station: 'BAR', isAvailable: true, isBestSeller: true, sortOrder: 8 },
  { id: 'm9', name: 'Đá xay Matcha', category: 'iceblend', price: 45000, station: 'BAR', isAvailable: true, isBestSeller: false, sortOrder: 9 },
  { id: 'm10', name: 'Tiramisu', category: 'cake', price: 55000, station: 'KITCHEN', isAvailable: true, isBestSeller: false, sortOrder: 10 },
  { id: 'm11', name: 'Bánh Croissant', category: 'cake', price: 32000, station: 'KITCHEN', isAvailable: true, isBestSeller: false, sortOrder: 11 },
  { id: 'm12', name: 'Dimsum thập cẩm', category: 'food', price: 59000, station: 'KITCHEN', isAvailable: true, isBestSeller: true, sortOrder: 12 },
];

const SEED_CATEGORIES = [
  { id: 'combo', name: 'Combo Ưu Đãi', sortOrder: 1 },
  { id: 'coffee', name: 'Cà phê', sortOrder: 2 },
  { id: 'milktea', name: 'Trà sữa', sortOrder: 3 },
  { id: 'tea', name: 'Trà trái cây', sortOrder: 4 },
  { id: 'iceblend', name: 'Đá xay', sortOrder: 5 },
  { id: 'cake', name: 'Bánh ngọt', sortOrder: 6 },
  { id: 'food', name: 'Dimsum', sortOrder: 7 },
];

async function runSeed() {
  console.log('🚀 Bắt đầu seed dữ liệu lên Firestore...');

  for (const table of SEED_TABLES) {
    await setDoc(doc(db, 'tables', table.id), {
      ...table,
      updatedAt: serverTimestamp(),
    });
  }
  console.log(`✅ Đã seed ${SEED_TABLES.length} bàn.`);

  for (const item of SEED_MENU_ITEMS) {
    await setDoc(doc(db, 'menu_items', item.id), {
      ...item,
      updatedAt: serverTimestamp(),
    });
  }
  console.log(`✅ Đã seed ${SEED_MENU_ITEMS.length} món.`);

  await setDoc(doc(db, 'store_config', 'public'), {
    storeName: 'ToTale Coffee Tea (T.C.T)',
    openTime: '06:30',
    closeTime: '22:30',
    serviceCooldownSeconds: 60,
    idleWarningMinutes: 30,
    categories: SEED_CATEGORIES,
    kitchenConfig: {
      twoTapMode: true,
      showStationFilter: true,
      showBatching: true,
      showWaitWarning: true,
    },
    updatedAt: serverTimestamp(),
  });

  await setDoc(doc(db, 'store_config', 'private'), {
    bankId: 'KLB',
    accountNo: '0000000000',
    accountName: 'TOTALE COFFEE TEA',
    vouchers: [
      { code: 'TOTALE10', type: 'PERCENT', value: 10, active: true },
      { code: 'GIAM15K', type: 'AMOUNT', value: 15000, active: true },
    ],
    updatedAt: serverTimestamp(),
  });
  console.log('✅ Đã seed store_config/public và store_config/private.');
  console.log('🎉 Hoàn tất seed dữ liệu!');
  process.exit(0);
}

runSeed().catch((err) => {
  console.error('❌ Lỗi khi seed:', err);
  process.exit(1);
});
