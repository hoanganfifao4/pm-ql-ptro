<?php

namespace App\Http\Controllers\Api\V1;

use App\Exceptions\BusinessException;
use App\Http\Controllers\Controller;
use App\Models\Building;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class AuthController extends Controller
{
    public function registerLandlord(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'email' => ['required', 'email', 'max:150', 'unique:users,email'],
            'phone' => ['required', 'string', 'max:20', 'unique:users,phone'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
            'first_building_name' => ['nullable', 'string', 'max:150'],
        ]);

        $user = DB::transaction(function () use ($data) {
            $user = User::create([
                'name' => $data['name'],
                'email' => $data['email'],
                'phone' => $data['phone'],
                'password' => Hash::make($data['password']),
                'role' => 'landlord',
                'is_active' => true,
            ]);

            if (! empty($data['first_building_name'])) {
                Building::create([
                    'landlord_id' => $user->id,
                    'name' => $data['first_building_name'],
                    'address' => 'Chưa cập nhật địa chỉ',
                    'total_floors' => 3,
                    'billing_day' => 25,
                    'due_days' => 5,
                ]);
            }

            return $user;
        });

        $token = $user->createToken('auth-token')->plainTextToken;

        return response()->json([
            'success' => true,
            'message' => 'Đăng ký tài khoản Chủ trọ thành công.',
            'data' => [
                'token' => $token,
                'user' => $user->load('buildings'),
            ],
        ], 201);
    }

    public function login(Request $request): JsonResponse
    {
        $data = $request->validate([
            'login' => ['required', 'string'],
            'password' => ['required', 'string'],
        ]);

        $login = trim($data['login']);
        $user = str_contains($login, '@')
            ? User::where('email', $login)->first()
            : User::where('phone', $login)->first();

        if (! $user || ! Hash::check($data['password'], $user->password)) {
            throw new BusinessException('Email/Số điện thoại hoặc mật khẩu không đúng.', 'INVALID_CREDENTIALS', 401);
        }

        if (! $user->is_active) {
            throw new BusinessException('Tài khoản hiện đang bị khóa. Vui lòng liên hệ Chủ trọ.', 'ACCOUNT_DISABLED', 403);
        }

        $token = $user->createToken('auth-token')->plainTextToken;

        return response()->json([
            'success' => true,
            'message' => 'Đăng nhập thành công.',
            'data' => [
                'token' => $token,
                'user' => $this->loadProfile($user),
            ],
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()?->currentAccessToken()?->delete();

        return response()->json([
            'success' => true,
            'message' => 'Đã đăng xuất.',
        ]);
    }

    public function me(Request $request): JsonResponse
    {
        return response()->json([
            'success' => true,
            'data' => $this->loadProfile($request->user()),
        ]);
    }

    public function changePassword(Request $request): JsonResponse
    {
        $data = $request->validate([
            'current_password' => ['required', 'string'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
        ]);

        $user = $request->user();
        if (! Hash::check($data['current_password'], $user->password)) {
            throw new BusinessException('Mật khẩu hiện tại không chính xác.', 'INVALID_CURRENT_PASSWORD');
        }

        $user->update(['password' => Hash::make($data['password'])]);

        return response()->json([
            'success' => true,
            'message' => 'Đổi mật khẩu thành công.',
        ]);
    }

    private function loadProfile(User $user): User
    {
        if ($user->isLandlord()) {
            return $user->load('buildings:id,landlord_id,name,address,total_floors,billing_day,due_days,bank_code,bank_account_no,bank_account_name');
        }

        return $user->load([
            'tenant:id,user_id,full_name,phone,identity_card,is_temp_registered',
            'tenant.contractTenants' => fn ($q) => $q->where('status', 'active')
                ->select('id', 'contract_id', 'tenant_id', 'is_representative', 'status')
                ->with('contract:id,contract_code,room_id,status', 'contract.room:id,building_id,room_code', 'contract.room.building:id,name'),
        ]);
    }
}
