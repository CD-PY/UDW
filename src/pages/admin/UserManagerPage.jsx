import { useState } from 'react';
import toast from 'react-hot-toast';
import { UserPlus, Lock, Unlock, X, ShieldCheck } from 'lucide-react';
import AdminLayout from '../../components/AdminLayout';
import { ROLES } from '../../data/mockData';
import { useAuthStore } from '../../store/authStore';

const PERMISSIONS = [
  { id: 'table_manage', label: 'Sơ đồ bàn & Duyệt đơn' },
  { id: 'kitchen_kds', label: 'Bếp KDS & Báo hết món' },
  { id: 'cashier_pos', label: 'Thu ngân & VietQR' },
  { id: 'menu_edit', label: 'Sửa thực đơn' },
  { id: 'user_manage', label: 'Quản lý nhân viên' },
];

const DEFAULT_ROLE_PERMS = {
  [ROLES.ADMIN]: ['table_manage', 'kitchen_kds', 'cashier_pos', 'menu_edit', 'user_manage'],
  [ROLES.STAFF]: ['table_manage', 'cashier_pos'],
  [ROLES.KITCHEN]: ['kitchen_kds'],
};

const INITIAL_USERS = [
  {
    id: 'u2',
    name: 'Trần Nhật Tân',
    email: 'phucvu@totalecoffee.vn',
    role: ROLES.STAFF,
    active: true,
    permissions: DEFAULT_ROLE_PERMS[ROLES.STAFF],
  },
  {
    id: 'u3',
    name: 'Nguyễn Văn Hiếu',
    email: 'bep@totalecoffee.vn',
    role: ROLES.KITCHEN,
    active: true,
    permissions: DEFAULT_ROLE_PERMS[ROLES.KITCHEN],
  },
];

const ROLE_LABELS = {
  [ROLES.ADMIN]: 'Quản lý / Admin',
  [ROLES.STAFF]: 'Phục vụ / Thu ngân',
  [ROLES.KITCHEN]: 'Bếp / Quầy Bar',
};

export default function UserManagerPage() {
  const { user: currentUser } = useAuthStore();
  const [users, setUsers] = useState(INITIAL_USERS);
  const [modalOpen, setModalOpen] = useState(false);
  const [permUser, setPermUser] = useState(null);
  const [form, setForm] = useState({ name: '', email: '', password: '', role: ROLES.STAFF });

  const handleAddUser = (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim()) return;
    setUsers((prev) => [
      ...prev,
      {
        id: `u-${Date.now()}`,
        name: form.name.trim(),
        email: form.email.trim(),
        role: form.role,
        active: true,
        permissions: DEFAULT_ROLE_PERMS[form.role] || [],
      },
    ]);
    setForm({ name: '', email: '', password: '', role: ROLES.STAFF });
    setModalOpen(false);
    toast.success('Đã tạo tài khoản nhân viên');
  };

  const changeRole = (id, newRole) => {
    setUsers((prev) =>
      prev.map((u) =>
        u.id === id
          ? { ...u, role: newRole, permissions: DEFAULT_ROLE_PERMS[newRole] || [] }
          : u
      )
    );
    toast.success('Đã cập nhật vai trò & quyền mặc định');
  };

  const togglePermission = (userId, permId) => {
    setUsers((prev) =>
      prev.map((u) => {
        if (u.id !== userId) return u;
        const has = u.permissions?.includes(permId);
        const nextPerms = has
          ? u.permissions.filter((p) => p !== permId)
          : [...(u.permissions || []), permId];
        const updated = { ...u, permissions: nextPerms };
        if (permUser?.id === userId) setPermUser(updated);
        return updated;
      })
    );
  };

  const toggleActive = (id) => {
    setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, active: !u.active } : u)));
  };

  return (
    <AdminLayout
      title="Quản lý Nhân viên"
      subtitle="Tạo tài khoản, phân quyền vai trò và khóa/mở quyền truy cập"
      actions={
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#1B4332] px-4 py-2 text-sm font-semibold text-white hover:bg-[#143326]"
        >
          <UserPlus className="h-4 w-4" />
          Tạo tài khoản
        </button>
      }
    >
      <div className="space-y-3">
        {users.map((u) => {
          const isSelf =
            u.role === ROLES.ADMIN &&
            (u.id === 'u1' || u.name === currentUser?.name || u.email === currentUser?.email);
          return (
            <div
              key={u.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#1B4332]/15 bg-white p-4 shadow-xs"
            >
              <div>
                <p className="font-semibold text-slate-900">{u.name}</p>
                <p className="text-xs text-slate-500">{u.email}</p>
                <span className="mt-1 inline-block rounded-full bg-[#F9F6EE] px-2.5 py-0.5 text-xs font-medium text-[#1B4332]">
                  {ROLE_LABELS[u.role] || u.role}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={u.role}
                  onChange={(e) => changeRole(u.id, e.target.value)}
                  className="rounded-xl border border-slate-200 bg-[#F9F6EE] px-2.5 py-1.5 text-xs font-medium text-[#1B4332] outline-none focus:border-[#1B4332]"
                  title="Đổi vai trò"
                >
                  <option value={ROLES.STAFF}>Phục vụ / Thu ngân</option>
                  <option value={ROLES.KITCHEN}>Bếp / Quầy Bar</option>
                  <option value={ROLES.ADMIN}>Quản lý / Admin</option>
                </select>
                {!isSelf && (
                  <button
                    type="button"
                    onClick={() => setPermUser(u)}
                    className="inline-flex items-center gap-1 rounded-xl border border-[#1B4332]/25 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#1B4332] hover:bg-[#1B4332]/10"
                  >
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Phân quyền ({u.permissions?.length || 0})
                  </button>
                )}
                {isSelf ? (
                  <span className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-500">
                    Tài khoản của bạn
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => toggleActive(u.id)}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold ${
                      u.active
                        ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                        : 'bg-red-100 text-red-700 hover:bg-red-200'
                    }`}
                  >
                    {u.active ? <Unlock className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
                    {u.active ? 'Đang hoạt động' : 'Đã khóa'}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#1B4332]">Tạo tài khoản nhân viên</h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleAddUser} className="space-y-3 text-sm">
              <div>
                <label className="mb-1 block font-medium text-slate-700">Họ và tên</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#1B4332]"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium text-slate-700">Email đăng nhập</label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#1B4332]"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium text-slate-700">Mật khẩu tạm</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="Tối thiểu 6 ký tự"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#1B4332]"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium text-slate-700">Vai trò</label>
                <select
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#1B4332]"
                >
                  <option value={ROLES.STAFF}>Phục vụ / Thu ngân</option>
                  <option value={ROLES.KITCHEN}>Bếp / Quầy Bar</option>
                  <option value={ROLES.ADMIN}>Quản lý / Admin</option>
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 font-medium text-slate-600 hover:bg-slate-50"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#1B4332] px-4 py-2 font-semibold text-white hover:bg-[#143326]"
                >
                  Tạo tài khoản
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Modal Phân quyền chi tiết cho từng nhân viên */}
      {permUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-[#1B4332]">Phân quyền chi tiết</h3>
                <p className="text-xs text-slate-500">{permUser.name}</p>
              </div>
              <button
                type="button"
                onClick={() => setPermUser(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-2 text-sm">
              {PERMISSIONS.map((p) => {
                const checked = permUser.permissions?.includes(p.id);
                return (
                  <label
                    key={p.id}
                    className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 px-3 py-2.5 hover:bg-[#F9F6EE]/70"
                  >
                    <span className="font-medium text-slate-700">{p.label}</span>
                    <input
                      type="checkbox"
                      checked={Boolean(checked)}
                      onChange={() => togglePermission(permUser.id, p.id)}
                      className="h-4 w-4 accent-[#1B4332]"
                    />
                  </label>
                );
              })}
            </div>
            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setPermUser(null);
                  toast.success('Đã lưu phân quyền');
                }}
                className="rounded-xl bg-[#1B4332] px-4 py-2 text-sm font-semibold text-white hover:bg-[#143326]"
              >
                Xong
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
