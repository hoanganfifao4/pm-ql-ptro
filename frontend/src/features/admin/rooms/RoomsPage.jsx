import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Wrench, BookmarkCheck, XCircle, Trash2, Package } from 'lucide-react';
import axiosClient from '../../../api/axiosClient';
import { useAuthStore } from '../../../stores/useAuthStore';
import { ASSET_STATUS_META, formatVnd, ROOM_STATUS_META } from '../../../utils/format';
import StatusBadge from '../../../components/common/StatusBadge';
import { toast } from '../../../components/common/ToastContainer';

export default function RoomsPage() {
  const { activeBuildingId, user } = useAuthStore();
  const buildingId = activeBuildingId || user?.buildings?.[0]?.id;
  const qc = useQueryClient();

  const [statusFilter, setStatusFilter] = useState('');
  const [floorFilter, setFloorFilter] = useState('');
  const [selectedRoomId, setSelectedRoomId] = useState(null);
  const [showAddRoom, setShowAddRoom] = useState(false);
  const [reserveModalRoom, setReserveModalRoom] = useState(null);
  const [reserveNote, setReserveNote] = useState('');

  const [newRoom, setNewRoom] = useState({
    room_type_id: '',
    room_code: '',
    floor: 1,
    area: 20,
    price: 3500000,
    note: '',
  });

  const [newAsset, setNewAsset] = useState({
    name: '',
    serial_code: '',
    quantity: 1,
    condition_status: 'good',
    note: '',
  });

  const { data: roomsRes } = useQuery({
    queryKey: ['rooms', buildingId, statusFilter, floorFilter],
    queryFn: () =>
      axiosClient.get(`/landlord/buildings/${buildingId}/rooms`, {
        params: {
          status: statusFilter || undefined,
          floor: floorFilter || undefined,
        },
      }),
    enabled: !!buildingId,
  });

  const { data: typesRes } = useQuery({
    queryKey: ['room-types', buildingId],
    queryFn: () => axiosClient.get(`/landlord/buildings/${buildingId}/room-types`),
    enabled: !!buildingId,
  });

  const rooms = roomsRes?.data || [];
  const roomTypes = typesRes?.data || [];
  const selectedRoom = rooms.find((r) => r.id === selectedRoomId) || rooms[0] || null;
  const floors = [...new Set(rooms.map((r) => r.floor))].sort((a, b) => a - b);

  const createRoomMut = useMutation({
    mutationFn: (payload) => axiosClient.post(`/landlord/buildings/${buildingId}/rooms`, payload),
    onSuccess: () => {
      toast.success('Đã thêm phòng mới!');
      setShowAddRoom(false);
      qc.invalidateQueries({ queryKey: ['rooms', buildingId] });
    },
    onError: (e) => toast.error(e.message || 'Không thể thêm phòng.'),
  });

  const statusMut = useMutation({
    mutationFn: ({ id, status, note }) => axiosClient.patch(`/landlord/rooms/${id}/status`, { status, note }),
    onSuccess: () => {
      toast.success('Đã cập nhật trạng thái phòng!');
      setReserveModalRoom(null);
      setReserveNote('');
      qc.invalidateQueries({ queryKey: ['rooms', buildingId] });
    },
    onError: (e) => toast.error(e.message),
  });

  const deleteRoomMut = useMutation({
    mutationFn: (id) => axiosClient.delete(`/landlord/rooms/${id}`),
    onSuccess: () => {
      toast.success('Đã xóa mềm phòng (BR-10).');
      setSelectedRoomId(null);
      qc.invalidateQueries({ queryKey: ['rooms', buildingId] });
    },
    onError: (e) => toast.error(e.message),
  });

  const addAssetMut = useMutation({
    mutationFn: ({ roomId, payload }) => axiosClient.post(`/landlord/rooms/${roomId}/assets`, payload),
    onSuccess: () => {
      toast.success('Đã thêm thiết bị!');
      setNewAsset({ name: '', serial_code: '', quantity: 1, condition_status: 'good', note: '' });
      qc.invalidateQueries({ queryKey: ['rooms', buildingId] });
    },
    onError: (e) => toast.error(e.message),
  });

  const deleteAssetMut = useMutation({
    mutationFn: (assetId) => axiosClient.delete(`/landlord/room-assets/${assetId}`),
    onSuccess: () => {
      toast.success('Đã xóa thiết bị.');
      qc.invalidateQueries({ queryKey: ['rooms', buildingId] });
    },
  });

  if (!buildingId) {
    return <div className="p-6 bg-white rounded-2xl border border-surface-border">Vui lòng tạo khu trọ trước.</div>;
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Sơ đồ Phòng trực quan & Thiết bị</h1>
          <p className="text-sm text-text-muted">Chọn phòng để đặt cọc giữ chỗ (BR-03) hoặc quản lý trang thiết bị</p>
        </div>
        <button
          onClick={() => {
            setNewRoom((prev) => ({
              ...prev,
              room_type_id: roomTypes[0]?.id || '',
              price: roomTypes[0]?.base_price || 3500000,
            }));
            setShowAddRoom(true);
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-brand-primary hover:bg-brand-hover text-white text-sm font-semibold"
        >
          <Plus className="w-4 h-4" /> Thêm phòng / Kiot
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          { value: '', label: 'Tất cả' },
          { value: 'available', label: 'Trống' },
          { value: 'reserved', label: 'Đã cọc' },
          { value: 'occupied', label: 'Đang thuê' },
          { value: 'maintenance', label: 'Bảo trì' },
        ].map((f) => (
          <button
            key={f.value}
            onClick={() => setStatusFilter(f.value)}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition ${
              statusFilter === f.value
                ? 'bg-brand-primary text-white border-brand-primary'
                : 'bg-white text-text-main border-surface-border hover:bg-surface-bg'
            }`}
          >
            {f.label}
          </button>
        ))}

        <select
          value={floorFilter}
          onChange={(e) => setFloorFilter(e.target.value)}
          className="ml-auto px-3 py-1.5 rounded-xl border border-surface-border bg-white text-xs font-medium"
        >
          <option value="">Tất cả tầng</option>
          {floors.map((fl) => (
            <option key={fl} value={fl}>
              Tầng {fl}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Room Grid */}
        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3 content-start">
          {rooms.map((room) => {
            const active = selectedRoom?.id === room.id;
            const rep = room.active_contract?.active_contract_tenants?.find((c) => c.is_representative)?.tenant;
            const count = room.active_contract?.active_contract_tenants?.length || 0;

            return (
              <div
                key={room.id}
                onClick={() => setSelectedRoomId(room.id)}
                className={`cursor-pointer p-4 rounded-2xl border bg-white transition ${
                  active ? 'border-brand-primary ring-2 ring-brand-primary/20' : 'border-surface-border hover:border-brand-primary/50'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-base">{room.room_code}</span>
                  <StatusBadge meta={ROOM_STATUS_META} status={room.status} />
                </div>
                <div className="text-xs text-text-muted mt-1">
                  {room.room_type?.name} • Tầng {room.floor} • {room.area} m²
                </div>
                <div className="mt-2.5 text-sm font-medium truncate">
                  {rep
                    ? `${rep.full_name} (${count}/${room.room_type?.max_occupancy})`
                    : room.status === 'reserved'
                    ? room.note || 'Đã đặt cọc giữ chỗ'
                    : room.note || 'Chưa có khách thuê'}
                </div>
                <div className="mt-3 flex items-center justify-between pt-2.5 border-t border-surface-border/70">
                  <span className="font-bold text-sm text-brand-primary">{formatVnd(room.price)}</span>
                  {(room.status === 'available' || room.status === 'reserved') && (
                    <Link
                      to={`/admin/contracts/create?room_id=${room.id}`}
                      onClick={(e) => e.stopPropagation()}
                      className="text-xs font-semibold text-brand-primary hover:underline"
                    >
                      Lập hợp đồng →
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
          {rooms.length === 0 && (
            <div className="col-span-full bg-white rounded-2xl border border-surface-border p-8 text-center text-sm text-text-muted">
              Không có phòng nào phù hợp bộ lọc.
            </div>
          )}
        </div>

        {/* Right Detail Panel */}
        <div className="lg:col-span-5">
          {selectedRoom ? (
            <div className="bg-white rounded-2xl border border-surface-border p-5 space-y-5 sticky top-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold">
                    Phòng {selectedRoom.room_code} — Tầng {selectedRoom.floor}
                  </h2>
                  <p className="text-xs text-text-muted">
                    {selectedRoom.room_type?.name} • {selectedRoom.area} m² • Niêm yết {formatVnd(selectedRoom.price)}
                  </p>
                </div>
                <StatusBadge meta={ROOM_STATUS_META} status={selectedRoom.status} />
              </div>

              {/* Status actions (BR-03) */}
              {selectedRoom.status !== 'occupied' && (
                <div className="flex flex-wrap gap-2">
                  {selectedRoom.status === 'available' && (
                    <button
                      onClick={() => setReserveModalRoom(selectedRoom)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 text-xs font-semibold"
                    >
                      <BookmarkCheck className="w-3.5 h-3.5" /> Đặt cọc giữ chỗ
                    </button>
                  )}
                  {selectedRoom.status === 'reserved' && (
                    <button
                      onClick={() => statusMut.mutate({ id: selectedRoom.id, status: 'available', note: null })}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-semibold"
                    >
                      <XCircle className="w-3.5 h-3.5" /> Hủy giữ chỗ (Trả trống)
                    </button>
                  )}
                  {selectedRoom.status !== 'maintenance' ? (
                    <button
                      onClick={() => statusMut.mutate({ id: selectedRoom.id, status: 'maintenance', note: 'Đang bảo trì phòng' })}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-semibold"
                    >
                      <Wrench className="w-3.5 h-3.5" /> Chuyển Bảo trì
                    </button>
                  ) : (
                    <button
                      onClick={() => statusMut.mutate({ id: selectedRoom.id, status: 'available', note: null })}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-semibold"
                    >
                      Hoàn tất bảo trì
                    </button>
                  )}
                  <button
                    onClick={() => deleteRoomMut.mutate(selectedRoom.id)}
                    className="ml-auto inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-red-600 hover:bg-red-50 text-xs font-medium"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Xóa mềm
                  </button>
                </div>
              )}

              {/* Room Assets */}
              <div className="border-t border-surface-border pt-4">
                <div className="flex items-center gap-2 font-bold text-sm mb-3">
                  <Package className="w-4 h-4 text-brand-primary" />
                  <span>Trang thiết bị trong phòng ({selectedRoom.assets?.length || 0})</span>
                </div>

                <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  {(selectedRoom.assets || []).map((asset) => (
                    <div key={asset.id} className="p-2.5 rounded-xl border border-surface-border flex items-center justify-between gap-2 text-xs">
                      <div>
                        <div className="font-semibold text-sm">{asset.name} (SL: {asset.quantity})</div>
                        <div className="text-text-muted">Serial: {asset.serial_code || '—'}</div>
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusBadge meta={ASSET_STATUS_META} status={asset.condition_status} />
                        <button
                          onClick={() => deleteAssetMut.mutate(asset.id)}
                          className="text-slate-400 hover:text-red-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                  {(selectedRoom.assets || []).length === 0 && (
                    <div className="text-xs text-text-muted">Chưa ghi nhận thiết bị nào.</div>
                  )}
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    addAssetMut.mutate({ roomId: selectedRoom.id, payload: newAsset });
                  }}
                  className="mt-4 pt-3 border-t border-surface-border space-y-2"
                >
                  <div className="text-xs font-semibold">Thêm thiết bị mới</div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      required
                      placeholder="Tên thiết bị"
                      value={newAsset.name}
                      onChange={(e) => setNewAsset({ ...newAsset, name: e.target.value })}
                      className="px-2.5 py-1.5 rounded-lg border border-surface-border text-xs"
                    />
                    <input
                      placeholder="Mã Serial"
                      value={newAsset.serial_code}
                      onChange={(e) => setNewAsset({ ...newAsset, serial_code: e.target.value })}
                      className="px-2.5 py-1.5 rounded-lg border border-surface-border text-xs"
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      type="number"
                      min={1}
                      value={newAsset.quantity}
                      onChange={(e) => setNewAsset({ ...newAsset, quantity: Number(e.target.value) })}
                      className="px-2.5 py-1.5 rounded-lg border border-surface-border text-xs"
                    />
                    <select
                      value={newAsset.condition_status}
                      onChange={(e) => setNewAsset({ ...newAsset, condition_status: e.target.value })}
                      className="col-span-2 px-2.5 py-1.5 rounded-lg border border-surface-border text-xs"
                    >
                      <option value="good">Tốt</option>
                      <option value="damaged">Hư hỏng</option>
                      <option value="under_repair">Đang sửa</option>
                    </select>
                  </div>
                  <button
                    type="submit"
                    className="w-full py-2 rounded-xl bg-brand-primary text-white text-xs font-semibold"
                  >
                    + Thêm thiết bị
                  </button>
                </form>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-surface-border p-6 text-sm text-text-muted">
              Chọn một phòng ở danh sách bên trái để xem chi tiết.
            </div>
          )}
        </div>
      </div>

      {/* Add Room Modal */}
      {showAddRoom && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              createRoomMut.mutate(newRoom);
            }}
            className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4"
          >
            <h3 className="text-lg font-bold">Thêm Phòng / Kiot mới</h3>
            <div>
              <label className="text-xs font-medium block mb-1">Loại phòng *</label>
              <select
                required
                value={newRoom.room_type_id}
                onChange={(e) => {
                  const rt = roomTypes.find((t) => t.id === Number(e.target.value));
                  setNewRoom({
                    ...newRoom,
                    room_type_id: Number(e.target.value),
                    price: rt?.base_price ?? newRoom.price,
                  });
                }}
                className="w-full px-3 py-2 rounded-xl border border-surface-border text-sm"
              >
                <option value="">-- Chọn loại phòng --</option>
                {roomTypes.map((rt) => (
                  <option key={rt.id} value={rt.id}>
                    {rt.name} (Tối đa {rt.max_occupancy} người)
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium block mb-1">Mã phòng / Kiot *</label>
                <input
                  required
                  placeholder="VD: P101, K01"
                  value={newRoom.room_code}
                  onChange={(e) => setNewRoom({ ...newRoom, room_code: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-surface-border text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-medium block mb-1">Tầng *</label>
                <input
                  type="number"
                  required
                  value={newRoom.floor}
                  onChange={(e) => setNewRoom({ ...newRoom, floor: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl border border-surface-border text-sm"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium block mb-1">Diện tích (m²)</label>
                <input
                  type="number"
                  step="0.5"
                  value={newRoom.area}
                  onChange={(e) => setNewRoom({ ...newRoom, area: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl border border-surface-border text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-medium block mb-1">Giá thuê niêm yết *</label>
                <input
                  type="number"
                  required
                  value={newRoom.price}
                  onChange={(e) => setNewRoom({ ...newRoom, price: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl border border-surface-border text-sm"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowAddRoom(false)} className="px-4 py-2 rounded-xl border text-sm">
                Hủy
              </button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-brand-primary text-white text-sm font-semibold">
                Lưu phòng
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Reserve Modal */}
      {reserveModalRoom && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              statusMut.mutate({ id: reserveModalRoom.id, status: 'reserved', note: reserveNote });
            }}
            className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4"
          >
            <h3 className="text-lg font-bold">Đặt cọc giữ chỗ — {reserveModalRoom.room_code}</h3>
            <div>
              <label className="text-xs font-medium block mb-1">Thông tin khách đặt cọc & ngày dọn vào *</label>
              <textarea
                required
                rows={3}
                placeholder="VD: Anh Lê Hoàng Nam cọc 1.000.000đ, hẹn dọn vào ngày 05/01"
                value={reserveNote}
                onChange={(e) => setReserveNote(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-surface-border text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setReserveModalRoom(null)} className="px-4 py-2 rounded-xl border text-sm">
                Hủy
              </button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-brand-primary text-white text-sm font-semibold">
                Xác nhận giữ chỗ
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
