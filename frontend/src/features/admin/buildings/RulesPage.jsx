import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FileDown, Save, Sparkles } from 'lucide-react';
import axiosClient, { downloadBlob } from '../../../api/axiosClient';
import { useAuthStore } from '../../../stores/useAuthStore';
import { toast } from '../../../components/common/ToastContainer';

export default function RulesPage() {
  const { activeBuildingId, user } = useAuthStore();
  const buildingId = activeBuildingId || user?.buildings?.[0]?.id;
  const qc = useQueryClient();

  const { data: buildingRes } = useQuery({
    queryKey: ['building-detail', buildingId],
    queryFn: () => axiosClient.get(`/landlord/buildings/${buildingId}`),
    enabled: !!buildingId,
  });

  const building = buildingRes?.data;
  const [content, setContent] = useState('');

  useEffect(() => {
    if (building) {
      setContent(building.rules_content || '');
    }
  }, [building]);

  const saveMut = useMutation({
    mutationFn: () => axiosClient.put(`/landlord/buildings/${buildingId}/rules`, { rules_content: content }),
    onSuccess: () => {
      toast.success('Đã lưu nội quy & đồng bộ tri thức Trợ lý AI!');
      qc.invalidateQueries({ queryKey: ['building-detail', buildingId] });
    },
    onError: (e) => toast.error(e.message),
  });

  if (!buildingId) return null;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Bảng Nội quy Khu trọ & Kiot</h1>
          <p className="text-sm text-text-muted">Nội dung này được đồng bộ trực tiếp làm tri thức cho Trợ lý ảo Gemini AI</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => downloadBlob(`/landlord/buildings/${buildingId}/rules/pdf`, `NoiQuy-${buildingId}.pdf`)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-surface-border bg-white text-sm font-medium"
          >
            <FileDown className="w-4 h-4" /> In nội quy (PDF)
          </button>
          <button
            onClick={() => saveMut.mutate()}
            disabled={saveMut.isPending}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-primary text-white text-sm font-semibold"
          >
            <Save className="w-4 h-4" /> Lưu & Cập nhật
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 bg-white rounded-2xl border border-surface-border p-5">
          <label className="text-xs font-semibold text-text-muted uppercase tracking-wider block mb-2">
            Nội dung nội quy (rules_content)
          </label>
          <textarea
            rows={16}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Điều 1: Giờ giấc ra vào & An ninh trật tự...&#10;Điều 2: Quy định dành riêng cho Kiot mặt tiền...&#10;Điều 3: Thanh toán hóa đơn & Chỉ số điện nước...&#10;Điều 4: PCCC, Bảo quản tài sản & Bảo hỏng..."
            className="w-full p-4 rounded-xl border border-surface-border text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-brand-primary/30"
          />
        </div>

        <div className="lg:col-span-4 space-y-4">
          <div className="bg-white rounded-2xl border border-surface-border p-5 space-y-3">
            <div className="flex items-center gap-2 font-bold text-sm">
              <Sparkles className="w-4 h-4 text-brand-primary" />
              <span>Trạng thái tri thức Trợ lý AI (FR-2.1)</span>
            </div>
            <div className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-2 rounded-xl">
              Đang đồng bộ trực tiếp với Gemini Chatbot khi khách thuê đặt câu hỏi.
            </div>
            <div className="text-xs text-text-muted">Độ dài hiện tại: {content.length} ký tự</div>
            <div className="p-3 rounded-xl bg-surface-bg border border-surface-border text-xs space-y-1">
              <div className="font-semibold">Thông số cấu hình khu:</div>
              <div>• Ngày chốt sổ hàng tháng: Ngày {building?.billing_day}</div>
              <div>• Hạn đóng tiền: {building?.due_days} ngày sau xuất HĐ</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
