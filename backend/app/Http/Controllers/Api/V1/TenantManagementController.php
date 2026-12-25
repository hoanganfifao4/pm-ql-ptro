<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Tenant;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class TenantManagementController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $landlordId = $request->user()->id;

        $query = Tenant::with([
            'user',
            'contractTenants' => fn ($q) => $q->with('contract.room.roomType')->orderByDesc('id'),
        ])->whereHas('contractTenants.contract.room.building', fn ($q) => $q->where('landlord_id', $landlordId));

        if ($request->filled('building_id')) {
            $bId = (int) $request->input('building_id');
            $query->whereHas('contractTenants.contract.room', fn ($q) => $q->where('building_id', $bId));
        }

        if ($request->filled('q')) {
            $kw = $request->string('q')->toString();
            $query->where(function ($sub) use ($kw) {
                $sub->where('full_name', 'ilike', "%{$kw}%")
                    ->orWhere('phone', 'ilike', "%{$kw}%")
                    ->orWhere('identity_card', 'ilike', "%{$kw}%");
            });
        }

        return response()->json([
            'success' => true,
            'data' => $query->orderByDesc('id')->get(),
        ]);
    }

    public function updateTenant(Request $request, Tenant $tenant): JsonResponse
    {
        $owns = $tenant->contractTenants()->whereHas('contract.room.building', fn ($q) => $q->where('landlord_id', $request->user()->id))->exists();
        abort_unless($owns, 403);

        $data = $request->validate([
            'full_name' => ['sometimes', 'required', 'string', 'max:150'],
            'phone' => ['nullable', 'string', 'max:20'],
            'identity_card' => ['sometimes', 'required', 'string', 'max:30'],
            'date_of_birth' => ['sometimes', 'required', 'date'],
            'hometown' => ['sometimes', 'required', 'string', 'max:255'],
            'is_temp_registered' => ['sometimes', 'boolean'],
        ]);

        $tenant->update($data);

        return response()->json([
            'success' => true,
            'message' => 'Cập nhật hồ sơ cư dân thành công.',
            'data' => $tenant->fresh('user'),
        ]);
    }

    public function toggleUserActive(Request $request, User $user): JsonResponse
    {
        $owns = Tenant::where('user_id', $user->id)
            ->whereHas('contractTenants.contract.room.building', fn ($q) => $q->where('landlord_id', $request->user()->id))
            ->exists();
        abort_unless($owns, 403);

        $user->update(['is_active' => ! $user->is_active]);

        if (! $user->is_active) {
            $user->tokens()->delete();
        }

        return response()->json([
            'success' => true,
            'message' => $user->is_active ? 'Đã mở khóa tài khoản khách thuê.' : 'Đã khóa tài khoản khách thuê.',
            'data' => $user->fresh(),
        ]);
    }

    public function resetUserPassword(Request $request, User $user): JsonResponse
    {
        $owns = Tenant::where('user_id', $user->id)
            ->whereHas('contractTenants.contract.room.building', fn ($q) => $q->where('landlord_id', $request->user()->id))
            ->exists();
        abort_unless($owns, 403);

        $newPassword = Str::random(8);
        $user->update(['password' => Hash::make($newPassword)]);

        return response()->json([
            'success' => true,
            'message' => 'Đã cấp lại mật khẩu mới cho khách thuê.',
            'data' => [
                'email' => $user->email,
                'temporary_password' => $newPassword,
            ],
        ]);
    }
}
