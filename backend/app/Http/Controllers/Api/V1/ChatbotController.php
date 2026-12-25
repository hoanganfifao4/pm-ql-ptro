<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\ChatMessage;
use App\Services\GeminiChatbotService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ChatbotController extends Controller
{
    public function __construct(
        private readonly GeminiChatbotService $chatbotService,
    ) {}

    public function messages(Request $request): JsonResponse
    {
        $messages = ChatMessage::where('user_id', $request->user()->id)
            ->orderBy('id')
            ->limit(100)
            ->get();

        return response()->json(['success' => true, 'data' => $messages]);
    }

    public function clear(Request $request): JsonResponse
    {
        ChatMessage::where('user_id', $request->user()->id)->delete();

        return response()->json([
            'success' => true,
            'message' => 'Đã làm mới lịch sử trò chuyện.',
        ]);
    }

    public function askTenant(Request $request): JsonResponse
    {
        $data = $request->validate([
            'question' => ['required', 'string', 'max:2000'],
        ]);

        $res = $this->chatbotService->askAsTenant($request->user(), $data['question']);

        return response()->json([
            'success' => true,
            'data' => $res,
        ]);
    }

    public function askLandlord(Request $request): JsonResponse
    {
        $data = $request->validate([
            'building_id' => ['required', 'integer', 'exists:buildings,id'],
            'question' => ['required', 'string', 'max:2000'],
        ]);

        $res = $this->chatbotService->askAsLandlord($request->user(), $data['building_id'], $data['question']);

        return response()->json([
            'success' => true,
            'data' => $res,
        ]);
    }
}
