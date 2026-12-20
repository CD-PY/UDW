export const ROLES = {
  ADMIN: 'admin',
  STAFF: 'staff',
  KITCHEN: 'kitchen',
};

export const ORDER_STATUS = {
  PENDING: 'pending',
  PREPARING: 'preparing',
  READY: 'ready',
  SERVED: 'served',
  PAID: 'paid',
  CANCELLED: 'cancelled',
};

export const TABLE_STATUS = {
  AVAILABLE: 'available',
  OCCUPIED: 'occupied',
  RESERVED: 'reserved',
};

export const STORE_INFO = {
  name: 'T.C.T - ToTale Coffee Tea',
  shortName: 'ToTale Coffee Tea',
  logo: '/images/logoTCT.jpg',
  phone: '0797.129.904',
  address: 'Shophouse Block A 0.01, Chung Cư Vision 1, số 96 Trần Đại Nghĩa, TP.HCM',
  website: 'totalecoffee.vn',
  tiktok: 'caituinhanvien',
  vietQr: {
    bankId: 'KLB',
    accountNo: '18112007',
    accountName: 'CHAU TUAN KIET',
  },
};

export const CATEGORIES = [
  { id: 'all', name: 'Tất cả' },
  { id: 'combo', name: 'Combo Ưu Đãi' },
  { id: 'coffee', name: 'Cà phê' },
  { id: 'milk-tea', name: 'Trà sữa' },
  { id: 'fruit-tea', name: 'Trà trái cây' },
  { id: 'blended', name: 'Đá xay' },
  { id: 'dimsum', name: 'Dimsum' },
];

export const MENU_ITEMS = [
  {
    id: 'm1',
    name: 'Bạc Xỉu',
    category: 'coffee',
    price: 26000,
    available: true,
    bestSeller: true,
    image: '/images/Bac_Xiu.jpg',
    description: 'Nhiều sữa, ít cà phê, vị ngọt dịu nhẹ.',
  },
  {
    id: 'm2',
    name: 'Cà phê đen',
    category: 'coffee',
    price: 25000,
    available: true,
    image: '/images/Bac_Xiu.jpg',
    description: 'Cà phê phin đậm đà truyền thống.',
  },
  {
    id: 'm3',
    name: 'Cà phê sữa',
    category: 'coffee',
    price: 26000,
    available: true,
    image: '/images/Bac_Xiu.jpg',
    description: 'Cà phê phin kết hợp sữa đặc thơm béo.',
  },
  {
    id: 'm4',
    name: 'Trà sữa hương lài lá dứa',
    category: 'milk-tea',
    price: 35000,
    available: true,
    bestSeller: true,
    image: '/images/La_Dua.jpg',
    description: 'Trà sữa lá dứa thơm mát kèm thủy tinh củ năng giòn sần sật.',
  },
  {
    id: 'm5',
    name: 'Trà sữa ô long',
    category: 'milk-tea',
    price: 36000,
    available: true,
    image: '/images/La_Dua.jpg',
    description: 'Trà ô long rang đậm vị hòa quyện sữa tươi.',
  },
  {
    id: 'm6',
    name: 'Trà mãng cầu',
    category: 'fruit-tea',
    price: 38000,
    available: true,
    bestSeller: true,
    image: '/images/Man_Cau.jpg',
    description: 'Trà trái cây mãng cầu tươi chua ngọt thanh mát.',
  },
  {
    id: 'm7',
    name: 'Đá xay Matcha / Socola',
    category: 'blended',
    price: 45000,
    available: true,
    image: '/images/Da_Xay.jpg',
    description: 'Đá xay mịn mát lạnh phủ kem tươi.',
  },
  {
    id: 'm8',
    name: 'Dimsum 3 viên',
    category: 'dimsum',
    price: 27000,
    available: true,
    bestSeller: true,
    image: '/images/DimSum.jpg',
    description: '2 há cảo + 1 xíu mại hấp nóng mỗi ngày.',
  },
  {
    id: 'm9',
    name: 'Combo Ăn Sáng',
    category: 'combo',
    price: 49000,
    available: true,
    image: '/images/DimSum.jpg',
    description: 'Cafe / Cafe sữa / Bạc xỉu + Dimsum 3 viên.',
  },
  {
    id: 'm10',
    name: 'Combo Ăn Trưa',
    category: 'combo',
    price: 69000,
    available: true,
    image: '/images/DimSum.jpg',
    description: 'Trà sữa lài / Trà me Totale + Dimsum 4 viên.',
  },
];

export const TABLES = [
  { id: '1', name: 'Bàn 01', capacity: 2, area: 'Tầng 1', status: TABLE_STATUS.OCCUPIED },
  { id: '2', name: 'Bàn 02', capacity: 4, area: 'Tầng 1', status: TABLE_STATUS.AVAILABLE },
  { id: '3', name: 'Bàn 03', capacity: 4, area: 'Tầng 1', status: TABLE_STATUS.OCCUPIED },
  { id: '4', name: 'Bàn 04', capacity: 6, area: 'Tầng 2', status: TABLE_STATUS.AVAILABLE },
  { id: '5', name: 'Bàn 05', capacity: 2, area: 'Ban công', status: TABLE_STATUS.RESERVED },
  { id: '6', name: 'Bàn 06', capacity: 4, area: 'Ban công', status: TABLE_STATUS.AVAILABLE },
];

export const INITIAL_ORDERS = [
  {
    id: 'ORD-1001',
    tableId: '1',
    tableName: 'Bàn 01',
    status: ORDER_STATUS.PREPARING,
    createdAt: new Date(Date.now() - 8 * 60000).toISOString(),
    items: [
      { id: 'm1', name: 'Cà phê Sữa Đá', price: 29000, quantity: 2, note: 'Ít đá' },
      { id: 'm5', name: 'Tiramisu', price: 55000, quantity: 1, note: '' },
    ],
  },
  {
    id: 'ORD-1002',
    tableId: '3',
    tableName: 'Bàn 03',
    status: ORDER_STATUS.PENDING,
    createdAt: new Date(Date.now() - 2 * 60000).toISOString(),
    items: [
      { id: 'm3', name: 'Trà Đào Cam Sả', price: 45000, quantity: 2, note: 'Ít ngọt' },
      { id: 'm4', name: 'Khoai Tây Chiên', price: 39000, quantity: 1, note: '' },
    ],
  },
];

export const MOCK_USERS = [
  { id: 'u1', username: 'admin', password: '123', name: 'Quản trị viên', role: ROLES.ADMIN },
  { id: 'u2', username: 'staff', password: '123', name: 'Nhân viên Thu ngân', role: ROLES.STAFF },
  { id: 'u3', username: 'kitchen', password: '123', name: 'Bếp trưởng', role: ROLES.KITCHEN },
];

