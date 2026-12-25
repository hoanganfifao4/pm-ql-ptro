import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Plus, Building2, AlertTriangle, Users, Wallet, CalendarClock } from 'lucide-react';
import axiosClient from '../../../api/axiosClient';
import { useAuthStore } from '../../../stores/useAuthStore';
import { formatDate, formatVnd, ROOM_STATUS_META } from '../../../utils/format';
import StatusBadge from '../../../components/common/StatusBadge';

export default function DashboardPage() {
  const { activeBuildingId, user } = useAuthStore();
  const buildingId = activeBuildingId || user?.buildings?.[0]?.id;

  const { data: dashRes, isLoading } = useQuery({
    queryKey: ['dashboard', buildingId],
    queryFn: () => axiosClient.get('/landlord/reports/dashboard', { params: { building_id: buildingId } }),
    enabled: !!buildingId,
  });

  const { data: roomsRes } = useQuery({
    queryKey: ['rooms-lite', buildingId],
    queryFn: () => axiosClient.get(`/landlord/buildings/${buildingId}/rooms`, { params: { lite: 1 } }),
    enabled: !!buildingId,
  });

  const kpis = dashRes?.data?.kpis || {};
  const expiring = dashRes?.data?.expiring_contracts || [];
  const rooms = roomsRes?.data || [];

  if (!buildingId) {
    return (
      <div className="bg-white rounded-2xl border border-surface-border p-8 text-center">
        <Building2 className="w-12 h-12 text-brand-primary mx-auto mb-3" />
        <h2 className="text-lg font-bold">Bạn chưa có khu trọ nào</h2>
        <p className="text-sm text-text-muted mt-1">Hãy tạo khu trọ đầu tiên để bắt đầu quản lý phòng, hợp đồng và điện nước.</p>
        <Link
          to="/admin/buildings"
          className="inline-flex items-center gap-2 mt-4 px-4 py-2.5 rounded-xl bg-brand-primary text-white text-sm font-semibold"
        >
          <Plus className="w-4 h-4" /> Tạo khu trọ ngay
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Tổng quan vận hành</h1>
          <p className="text-sm text-text-muted">Theo dõi công suất phòng trọ, Kiot mặt tiền và tình trạng thu phí</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/admin/rooms"
            className="px-3.5 py-2 rounded-xl border border-surface-border bg-white text-sm font-medium hover:bg-surface-bg"
          >
            Sơ đồ phòng
          </Link>
          <Link
            to="/admin/contracts/create"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-primary hover:bg-brand-hover text-white text-sm font-semibold"
          >
            <Plus className="w-4 h-4" /> Lập hợp đồng mới
          </Link>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-surface-border p-4">
          <div className="flex items-center justify-between text-text-muted text-xs font-medium">
            <span>Doanh thu tháng này</span>
            <Wallet className="w-4 h-4 text-brand-primary" />
          </div>
          <div className="mt-2 text-2xl font-bold">{isLoading ? '...' : formatVnd(kpis.month_revenue)}</div>
          <div className="mt-1 text-xs text-text-muted">Thực thu trừ hoàn cọc</div>
        </div>

        <div className="bg-white rounded-2xl border border-surface-border p-4">
          <div className="flex items-center justify-between text-text-muted text-xs font-medium">
            <span>Tỷ lệ lấp đầy</span>
            <Users className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-2xl font-bold">{kpis.occupancy_rate ?? 0}%</div>
          <div className="mt-1 text-xs text-text-muted">
            {kpis.occupied_rooms ?? 0}/{kpis.total_rooms ?? 0} phòng đang thuê
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-surface-border p-4">
          <div className="flex items-center justify-between text-text-muted text-xs font-medium">
            <span>Hóa đơn chưa thu</span>
            <AlertTriangle className="w-4 h-4 text-amber-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-brand-primary">{formatVnd(kpis.unpaid_amount)}</div>
          <div className="mt-1 text-xs text-text-muted">{kpis.unpaid_count ?? 0} hóa đơn chờ thanh toán</div>
        </div>

        <div className="bg-white rounded-2xl border border-surface-border p-4">
          <div className="flex items-center justify-between text-text-muted text-xs font-medium">
            <span>Hợp đồng sắp hết hạn</span>
            <CalendarClock className="w-4 h-4 text-sky-600" />
          </div>
          <div className="mt-2 text-2xl font-bold">{kpis.expiring_contracts_count ?? 0} hợp đồng</div>
          <div className="mt-1 text-xs text-text-muted">Trong 30 ngày tới</div>
        </div>
      </div>

      {/* Quick Room Map */}
      <div className="bg-white rounded-2xl border border-surface-border p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="font-bold text-base">Sơ đồ phòng trực quan</h2>
            <p className="text-xs text-text-muted">Nhấp vào từng phòng tại trang Sơ đồ phòng để cọc giữ chỗ hoặc xem thiết bị</p>
          </div>
          <Link to="/admin/rooms" className="text-sm font-medium text-brand-primary hover:underline">
            Xem tất cả →
          </Link>
        </div>

        {rooms.length === 0 ? (
          <div className="text-sm text-text-muted py-6 text-center">Chưa có phòng nào trong khu trọ này.</div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {rooms.slice(0, 8).map((room) => {
              const rep = room.active_contract?.active_contract_tenants?.find((ct) => ct.is_representative)?.tenant;
              const occupancy = room.active_contract?.active_contract_tenants?.length || 0;
              return (
                <Link
                  key={room.id}
                  to="/admin/rooms"
                  className="p-3.5 rounded-xl border border-surface-border hover:border-brand-primary transition bg-surface-bg/50"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-sm">{room.room_code}</span>
                    <StatusBadge meta={ROOM_STATUS_META} status={room.status} />
                  </div>
                  <div className="text-xs text-text-muted mt-1">{room.room_type?.name} • Tầng {room.floor}</div>
                  <div className="mt-2.5 text-sm font-medium truncate">
                    {rep ? rep.full_name : room.status === 'reserved' ? room.note || 'Đã đặt cọc giữ chỗ' : 'Sẵn sàng cho thuê'}
                  </div>
                  <div className="mt-2 flex items-center justify-between text-xs text-text-muted">
                    <span>{occupancy}/{room.room_type?.max_occupancy || 1} người</span>
                    <span className="font-semibold text-text-main">{formatVnd(room.price)}</span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>

      {/* Expiring Contracts */}
      {expiring.length > 0 && (
        <div className="bg-white rounded-2xl border border-surface-border p-5">
          <h2 className="font-bold text-base mb-3">Hợp đồng sắp hết hạn (30 ngày tới)</h2>
          <div className="divide-y divide-surface-border">
            {expiring.map((c) => {
              const rep = c.active_contract_tenants?.find((t) => t.is_representative)?.tenant;
              return (
                <div key={c.id} className="py-2.5 flex items-center justify-between gap-3 text-sm">
                  <div>
                    <span className="font-semibold">{c.room?.room_code}</span> • {c.contract_code} — {rep?.full_name}
                  </div>
                  <div className="text-xs font-medium text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full">
                    Hết hạn: {formatDate(c.end_date)}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
