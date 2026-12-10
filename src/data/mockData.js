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

export const CATEGORIES = [
  { id: 'all', name: 'Tất cả' },
  { id: 'coffee', name: 'Cà phê' },
  { id: 'tea', name: 'Trà & Trà sữa' },
  { id: 'food', name: 'Đồ ăn nhẹ' },
  { id: 'dessert', name: 'Bánh ngọt' },
];

export const MENU_ITEMS = [
  {
    id: 'm1',
    name: 'Cà phê Sữa Đá',
    category: 'coffee',
    price: 29000,
    available: true,
    image: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=400&auto=format&fit=crop',
    description: 'Cà phê phin truyền thống kết hợp sữa đặc thơm béo.',
  },
  {
    id: 'm2',
    name: 'Bạc Xỉu',
    category: 'coffee',
    price: 35000,
    available: true,
    image: 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?w=400&auto=format&fit=crop',
    description: 'Nhiều sữa, ít cà phê, vị ngọt dịu nhẹ.',
  },
  {
    id: 'm3',
    name: 'Trà Đào Cam Sả',
    category: 'tea',
    price: 45000,
    available: true,
    image: 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=400&auto=format&fit=crop',
    description: 'Trà đen ủ lạnh cùng đào miếng giòn ngọt và hương sả.',
  },
  {
    id: 'm4',
    name: 'Khoai Tây Chiên',
    category: 'food',
    price: 39000,
    available: true,
    image: 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=400&auto=format&fit=crop',
    description: 'Khoai tây chiên giòn rụm kèm sốt tương ớt.',
  },
  {
    id: 'm5',
    name: 'Tiramisu',
    category: 'dessert',
    price: 55000,
    available: true,
    image: 'https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?w=400&auto=format&fit=crop',
    description: 'Bánh tiramisu vị cà phê cacao mềm mịn.',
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

