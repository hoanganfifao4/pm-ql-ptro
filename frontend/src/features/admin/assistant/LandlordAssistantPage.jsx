import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Send, Sparkles, Trash2 } from 'lucide-react';
import axiosClient from '../../../api/axiosClient';
import { useAuthStore } from '../../../stores/useAuthStore';
import { toast } from '../../../components/common/ToastContainer';

const PROMPTS = [
  'Tổng hợp các phòng chưa đóng tiền hoặc quá hạn tháng này',
  'Soạn tin nhắn nhắc nợ lịch sự gửi Zalo/Email cho khách quá hạn',
  'Kiểm tra danh sách hợp đồng sắp hết hạn trong 30 ngày tới',
];

export default function LandlordAssistantPage() {
  const { activeBuildingId, user } = useAuthStore();
  const buildingId = activeBuildingId || user?.buildings?.[0]?.id;
  const qc = useQueryClient();
  const [input, setInput] = useState('');

  const { data: msgRes } = useQuery({
    queryKey: ['chatbot-messages'],
    queryFn: () => axiosClient.get('/chatbot/messages'),
  });
  const messages = msgRes?.data || [];

  const askMut = useMutation({
    mutationFn: (question) =>
      axiosClient.post('/chatbot/landlord/ask', { building_id: buildingId, question }),
    onSuccess: () => {
      setInput('');
      qc.invalidateQueries({ queryKey: ['chatbot-messages'] });
    },
    onError: (e) => toast.error(e.message),
  });

  const clearMut = useMutation({
    mutationFn: () => axiosClient.delete('/chatbot/messages'),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['chatbot-messages'] }),
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-brand-primary" /> Trợ lý Điều hành Gemini AI
          </h1>
          <p className="text-sm text-text-muted">Tra cứu công nợ nhanh, hợp đồng sắp hết hạn và soạn tin nhắn nhắc nợ</p>
        </div>
        <button onClick={() => clearMut.mutate()} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-surface-border bg-white text-xs font-medium">
          <Trash2 className="w-3.5 h-3.5" /> Làm mới
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-4 bg-white rounded-2xl border border-surface-border p-4 space-y-2.5 h-fit">
          <div className="text-xs font-bold uppercase text-text-muted">Gợi ý tác vụ nhanh</div>
          {PROMPTS.map((p) => (
            <button
              key={p}
              onClick={() => buildingId && askMut.mutate(p)}
              className="w-full text-left p-3 rounded-xl border border-surface-border hover:border-brand-primary hover:bg-brand-soft/40 text-xs font-medium transition"
            >
              {p}
            </button>
          ))}
        </div>

        <div className="lg:col-span-8 bg-white rounded-2xl border border-surface-border flex flex-col h-[560px]">
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {messages.length === 0 && (
              <div className="text-center text-sm text-text-muted py-16">
                Chọn một gợi ý bên trái hoặc nhập câu hỏi điều hành khu trọ bên dưới.
              </div>
            )}
            {messages.map((m) => (
              <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm whitespace-pre-wrap ${
                    m.role === 'user'
                      ? 'bg-brand-primary text-white'
                      : 'bg-surface-bg border border-surface-border text-text-main'
                  }`}
                >
                  {m.content}
                </div>
              </div>
            ))}
            {askMut.isPending && (
              <div className="text-xs text-text-muted italic">Trợ lý AI đang phân tích dữ liệu...</div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!input.trim() || !buildingId) return;
              askMut.mutate(input.trim());
            }}
            className="p-3 border-t border-surface-border flex gap-2"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Hỏi Gemini về công nợ, hợp đồng hoặc yêu cầu soạn thông báo..."
              className="flex-1 px-3.5 py-2 rounded-xl border border-surface-border text-sm"
            />
            <button
              type="submit"
              disabled={askMut.isPending || !buildingId}
              className="px-4 py-2 rounded-xl bg-brand-primary text-white text-sm font-semibold flex items-center gap-1"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
