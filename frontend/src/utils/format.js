export function formatVnd(value) {
  const num = Number(value || 0);
  return `${num.toLocaleString('vi-VN')} đ`;
}

export function formatDate(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString('vi-VN');
}

export const ROOM_STATUS_META = {
  available: { label: 'Trống', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  reserved: { label: 'Đã cọc', className: 'bg-amber-50 text-amber-700 border-amber-200' },
  occupied: { label: 'Đang thuê', className: 'bg-orange-50 text-brand-primary border-orange-200' },
  maintenance: { label: 'Bảo trì', className: 'bg-slate-100 text-slate-700 border-slate-300' },
};

export const INVOICE_STATUS_META = {
  unpaid: { label: 'Chưa thanh toán', className: 'bg-amber-50 text-amber-700 border-amber-200' },
  overdue: { label: 'Quá hạn', className: 'bg-red-50 text-red-700 border-red-200' },
  paid: { label: 'Đã thanh toán', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  refunded: { label: 'Đã hoàn cọc', className: 'bg-sky-50 text-sky-700 border-sky-200' },
  cancelled: { label: 'Đã hủy', className: 'bg-slate-100 text-slate-500 border-slate-200 line-through' },
};

export const MAINTENANCE_STATUS_META = {
  pending: { label: 'Chờ tiếp nhận', className: 'bg-amber-50 text-amber-700 border-amber-200' },
  in_progress: { label: 'Đang sửa', className: 'bg-blue-50 text-blue-700 border-blue-200' },
  done: { label: 'Hoàn thành', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  rejected: { label: 'Từ chối', className: 'bg-red-50 text-red-700 border-red-200' },
};

export const ASSET_STATUS_META = {
  good: { label: 'Tốt', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  damaged: { label: 'Hư hỏng', className: 'bg-red-50 text-red-700 border-red-200' },
  broken: { label: 'Hỏng nặng', className: 'bg-red-100 text-red-800 border-red-300' },
  under_repair: { label: 'Đang sửa', className: 'bg-amber-50 text-amber-700 border-amber-200' },
};

export const CONTRACT_STATUS_META = {
  active: { label: 'Đang hiệu lực', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  terminated: { label: 'Đã thanh lý', className: 'bg-slate-100 text-slate-700 border-slate-200' },
  expired: { label: 'Hết hạn', className: 'bg-red-50 text-red-700 border-red-200' },
  draft: { label: 'Nháp', className: 'bg-slate-100 text-slate-600 border-slate-200' },
};

export const SERVICE_UNIT_LABELS = {
  metered: 'Theo đồng hồ (kWh / m³)',
  per_room: 'Theo phòng',
  per_person: 'Theo đầu người',
  fixed: 'Theo số lượng đăng ký',
};

export const MAINTENANCE_CATEGORIES = [
  { value: 'electric', label: 'Điện' },
  { value: 'plumbing', label: 'Nước / Ống nước' },
  { value: 'appliance', label: 'Thiết bị phòng' },
  { value: 'furniture', label: 'Nội thất' },
  { value: 'other', label: 'Khác' },
];
