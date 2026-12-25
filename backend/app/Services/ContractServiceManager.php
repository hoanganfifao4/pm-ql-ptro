<?php

namespace App\Services;

use App\Exceptions\BusinessException;
use App\Mail\TenantAccountMail;
use App\Models\Contract;
use App\Models\ContractService;
use App\Models\ContractTenant;
use App\Models\Room;
use App\Models\Tenant;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;

class ContractServiceManager
{
    public function createContract(int $landlordId, array $data): array
    {
        $plainPassword = null;
        $createdNewAccount = false;

        $result = DB::transaction(function () use ($landlordId, $data, &$plainPassword, &$createdNewAccount) {
            /** @var Room $room */
            $room = Room::with(['building', 'roomType'])->lockForUpdate()->findOrFail($data['room_id']);

            if ((int) $room->building->landlord_id !== $landlordId) {
                throw new BusinessException('Bạn không sở hữu khu trọ này.', 'FORBIDDEN_BUILDING', 403);
            }

            // BR-03: Only available or reserved rooms can create a contract
            if (! in_array($room->status, ['available', 'reserved'], true)) {
                throw new BusinessException(
                    "Lỗi BR-03: Phòng {$room->room_code} đang ở trạng thái {$room->status}, chỉ phòng Trống hoặc Đã cọc mới được tạo hợp đồng.",
                    'BR_03_INVALID_ROOM_STATUS'
                );
            }

            // BR-02: Only 1 active contract per room
            if (Contract::where('room_id', $room->id)->where('status', 'active')->exists()) {
                throw new BusinessException('Lỗi BR-02: Phòng này đang có hợp đồng hiệu lực.', 'BR_02_ACTIVE_CONTRACT_EXISTS');
            }

            $roommates = $data['roommates'] ?? [];
            $totalPeople = 1 + count($roommates);
            $maxOccupancy = (int) ($room->roomType?->max_occupancy ?? 1);

            if ($totalPeople > $maxOccupancy) {
                throw new BusinessException(
                    "Lỗi BR-02: Số người ở ({$totalPeople}) vượt quá giới hạn tối đa của loại phòng ({$maxOccupancy} người).",
                    'BR_02_MAX_OCCUPANCY_EXCEEDED'
                );
            }

            $repData = $data['representative'];
            $user = User::where('email', $repData['email'])
                ->orWhere('phone', $repData['phone'])
                ->first();

            if (! $user) {
                $plainPassword = Str::random(8);
                $user = User::create([
                    'name' => $repData['full_name'],
                    'email' => $repData['email'],
                    'phone' => $repData['phone'],
                    'password' => Hash::make($plainPassword),
                    'role' => 'tenant',
                    'is_active' => true,
                ]);
                $createdNewAccount = true;
            }

            $repTenant = Tenant::create([
                'user_id' => $user->id,
                'full_name' => $repData['full_name'],
                'phone' => $repData['phone'],
                'identity_card' => $repData['identity_card'],
                'date_of_birth' => $repData['date_of_birth'],
                'hometown' => $repData['hometown'],
                'is_temp_registered' => (bool) ($repData['is_temp_registered'] ?? false),
            ]);

            $contractCode = $this->generateContractCode();

            $contract = Contract::create([
                'contract_code' => $contractCode,
                'room_id' => $room->id,
                'start_date' => $data['start_date'],
                'end_date' => $data['end_date'],
                'agreed_rent_price' => $data['agreed_rent_price'],
                'deposit_amount' => $data['deposit_amount'] ?? 0,
                'handover_note' => $data['handover_note'] ?? null,
                'status' => 'active',
            ]);

            ContractTenant::create([
                'contract_id' => $contract->id,
                'tenant_id' => $repTenant->id,
                'is_representative' => true,
                'joined_at' => $data['start_date'],
                'status' => 'active',
            ]);

            foreach ($roommates as $mate) {
                $mateTenant = Tenant::create([
                    'user_id' => null,
                    'full_name' => $mate['full_name'],
                    'phone' => $mate['phone'] ?? null,
                    'identity_card' => $mate['identity_card'],
                    'date_of_birth' => $mate['date_of_birth'],
                    'hometown' => $mate['hometown'],
                    'is_temp_registered' => (bool) ($mate['is_temp_registered'] ?? false),
                ]);

                ContractTenant::create([
                    'contract_id' => $contract->id,
                    'tenant_id' => $mateTenant->id,
                    'is_representative' => false,
                    'joined_at' => $mate['joined_at'] ?? $data['start_date'],
                    'status' => 'active',
                ]);
            }

            foreach (($data['services'] ?? []) as $svc) {
                if ((int) ($svc['quantity'] ?? 0) > 0) {
                    ContractService::create([
                        'contract_id' => $contract->id,
                        'service_id' => $svc['service_id'],
                        'quantity' => (int) $svc['quantity'],
                    ]);
                }
            }

            $room->update([
                'status' => 'occupied',
                'note' => null,
            ]);

            return [
                'contract' => $contract->load(['room.building', 'room.roomType', 'contractTenants.tenant', 'contractServices.service']),
                'account_user' => $user,
            ];
        });

        $emailDispatched = false;
        if ($createdNewAccount && $plainPassword) {
            try {
                Mail::to($result['account_user']->email)
                    ->send(new TenantAccountMail($result['account_user'], $plainPassword, $result['contract']));
                $emailDispatched = true;
            } catch (\Throwable $e) {
                Log::warning('Failed to send TenantAccountMail: '.$e->getMessage());
            }
        }

        return [
            'contract' => $result['contract'],
            'credentials_preview' => [
                'email' => $result['account_user']->email,
                'phone' => $result['account_user']->phone,
                'temporary_password' => $plainPassword,
                'created_new_account' => $createdNewAccount,
                'email_sent' => $emailDispatched,
            ],
        ];
    }

    public function addRoommate(Contract $contract, array $data): ContractTenant
    {
        return DB::transaction(function () use ($contract, $data) {
            $locked = Contract::with('room.roomType')->lockForUpdate()->findOrFail($contract->id);

            if ($locked->status !== 'active') {
                throw new BusinessException('Chỉ có thể thêm người vào hợp đồng đang hiệu lực.', 'CONTRACT_NOT_ACTIVE');
            }

            $activeCount = ContractTenant::where('contract_id', $locked->id)
                ->where('status', 'active')
                ->count();
            $max = (int) ($locked->room?->roomType?->max_occupancy ?? 1);

            if ($activeCount >= $max) {
                throw new BusinessException(
                    "Lỗi BR-02: Phòng đã đạt sức chứa tối đa ({$activeCount}/{$max} người).",
                    'BR_02_MAX_OCCUPANCY_REACHED'
                );
            }

            $tenant = Tenant::create([
                'user_id' => null,
                'full_name' => $data['full_name'],
                'phone' => $data['phone'] ?? null,
                'identity_card' => $data['identity_card'],
                'date_of_birth' => $data['date_of_birth'],
                'hometown' => $data['hometown'],
                'is_temp_registered' => (bool) ($data['is_temp_registered'] ?? false),
            ]);

            return ContractTenant::create([
                'contract_id' => $locked->id,
                'tenant_id' => $tenant->id,
                'is_representative' => false,
                'joined_at' => $data['joined_at'] ?? now()->toDateString(),
                'status' => 'active',
            ])->load('tenant');
        });
    }

    public function markTenantLeft(ContractTenant $contractTenant, string $leftAt): ContractTenant
    {
        if ($contractTenant->is_representative) {
            throw new BusinessException(
                'Người đại diện ký hợp đồng không thể rời lẻ; vui lòng thực hiện Thanh lý hợp đồng.',
                'REPRESENTATIVE_CANNOT_LEAVE'
            );
        }

        if ($contractTenant->status === 'left') {
            throw new BusinessException('Cư dân này đã được ghi nhận rời đi trước đó.', 'ALREADY_LEFT');
        }

        $contractTenant->update([
            'status' => 'left',
            'left_at' => $leftAt,
        ]);

        return $contractTenant->fresh('tenant');
    }

    private function generateContractCode(): string
    {
        $prefix = 'HD'.now()->format('Y');
        $latest = Contract::withTrashed()
            ->where('contract_code', 'like', "{$prefix}%")
            ->orderByDesc('id')
            ->value('contract_code');

        $seq = 1;
        if ($latest && preg_match('/(\d{3,})$/', $latest, $m)) {
            $seq = ((int) $m[1]) + 1;
        }

        return sprintf('%s%03d', $prefix, $seq);
    }
}
