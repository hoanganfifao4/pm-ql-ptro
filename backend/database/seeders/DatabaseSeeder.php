<?php

namespace Database\Seeders;

use App\Models\Building;
use App\Models\Contract;
use App\Models\ContractService;
use App\Models\ContractTenant;
use App\Models\Invoice;
use App\Models\InvoiceItem;
use App\Models\MaintenanceRequest;
use App\Models\MeterReading;
use App\Models\PaymentTransaction;
use App\Models\Room;
use App\Models\RoomAsset;
use App\Models\RoomType;
use App\Models\RoomTypeService;
use App\Models\Service;
use App\Models\Tenant;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        if (User::where('email', 'chutro@smartstay.vn')->exists()) {
            return;
        }

        DB::transaction(function () {
            // 1. Users
            $landlord = User::create([
                'name' => 'Nguyễn Văn Chủ',
                'email' => 'chutro@smartstay.vn',
                'phone' => '0909123456',
                'password' => Hash::make('Password123!'),
                'role' => 'landlord',
                'is_active' => true,
            ]);

            $tenantUserK01 = User::create([
                'name' => 'Trần Thị Mai',
                'email' => 'mai.tran@smartstay.vn',
                'phone' => '0918765432',
                'password' => Hash::make('Password123!'),
                'role' => 'tenant',
                'is_active' => true,
            ]);

            $tenantUserP101 = User::create([
                'name' => 'Nguyễn Minh Tuấn',
                'email' => 'tuan.nguyen@smartstay.vn',
                'phone' => '0909111222',
                'password' => Hash::make('Password123!'),
                'role' => 'tenant',
                'is_active' => true,
            ]);

            // 2. Building
            $building = Building::create([
                'landlord_id' => $landlord->id,
                'name' => 'Khu trọ Bình An',
                'address' => '128 Đường số 8, P. Linh Trung, TP. Thủ Đức',
                'total_floors' => 3,
                'billing_day' => 25,
                'due_days' => 5,
                'bank_code' => 'MB',
                'bank_account_no' => '0987654321',
                'bank_account_name' => 'NGUYEN VAN CHU',
                'rules_content' => implode("\n\n", [
                    "Điều 1: Giờ giấc ra vào & An ninh trật tự\nCổng chính mở cửa từ 05:00 và khóa lúc 23:30 hằng ngày. Khách đến chơi không lưu trú qua đêm sau 22:00 nếu chưa đăng ký tạm trú với Chủ trọ.",
                    "Điều 2: Quy định dành riêng cho Kiot mặt tiền\nKiot kinh doanh được phép hoạt động từ 06:00 đến 22:30. Không bày hàng lấn chiếm lối đi chung, giữ vệ sinh khu vực mặt tiền và tuân thủ đơn giá điện nước kinh doanh.",
                    "Điều 3: Thanh toán hóa đơn & Chỉ số điện nước\nChốt chỉ số điện nước vào ngày 25 hằng tháng. Khách thuê thanh toán dứt điểm 100% hóa đơn qua mã VietQR trong vòng 5 ngày kể từ khi nhận thông báo.",
                    "Điều 4: PCCC, Bảo quản tài sản & Báo hỏng\nTuyệt đối không đun nấu bằng bếp gas mini hoặc tích trữ chất dễ cháy nổ. Khi thiết bị trong phòng hư hỏng, vui lòng gửi phiếu báo hỏng kèm ảnh trên ứng dụng.",
                ]),
            ]);

            // 3. Room Types
            $typeStandard = RoomType::create([
                'building_id' => $building->id,
                'name' => 'Phòng đơn tiêu chuẩn',
                'max_occupancy' => 2,
                'base_price' => 3500000,
                'description' => 'Phòng khép kín đầy đủ nội thất cơ bản.',
            ]);

            $typeDouble = RoomType::create([
                'building_id' => $building->id,
                'name' => 'Phòng đôi gác lửng',
                'max_occupancy' => 4,
                'base_price' => 4800000,
                'description' => 'Phòng rộng có gác lửng phù hợp nhóm bạn hoặc gia đình nhỏ.',
            ]);

            $typeKiot = RoomType::create([
                'building_id' => $building->id,
                'name' => 'Kiot mặt tiền',
                'max_occupancy' => 3,
                'base_price' => 6000000,
                'description' => 'Mặt bằng tầng trệt mặt tiền đường chính, phù hợp kinh doanh.',
            ]);

            // 4. Services & Room Type Service Prices (BR-01 & BR-05)
            $svcElectric = Service::create([
                'building_id' => $building->id,
                'name' => 'Điện',
                'unit_type' => 'metered',
                'unit_label' => 'kWh',
            ]);
            $svcWater = Service::create([
                'building_id' => $building->id,
                'name' => 'Nước',
                'unit_type' => 'metered',
                'unit_label' => 'm³',
            ]);
            $svcWifi = Service::create([
                'building_id' => $building->id,
                'name' => 'Wifi tốc độ cao',
                'unit_type' => 'per_room',
                'unit_label' => 'Phòng',
            ]);
            $svcTrash = Service::create([
                'building_id' => $building->id,
                'name' => 'Rác & Vệ sinh',
                'unit_type' => 'per_person',
                'unit_label' => 'Người',
            ]);
            $svcParking = Service::create([
                'building_id' => $building->id,
                'name' => 'Gửi xe máy',
                'unit_type' => 'fixed',
                'unit_label' => 'Xe',
            ]);

            $priceMatrix = [
                [$typeStandard->id, $svcElectric->id, 3500],
                [$typeStandard->id, $svcWater->id, 15000],
                [$typeStandard->id, $svcWifi->id, 100000],
                [$typeStandard->id, $svcTrash->id, 30000],
                [$typeStandard->id, $svcParking->id, 100000],

                [$typeDouble->id, $svcElectric->id, 3500],
                [$typeDouble->id, $svcWater->id, 15000],
                [$typeDouble->id, $svcWifi->id, 100000],
                [$typeDouble->id, $svcTrash->id, 30000],
                [$typeDouble->id, $svcParking->id, 100000],

                [$typeKiot->id, $svcElectric->id, 4500],
                [$typeKiot->id, $svcWater->id, 18000],
                [$typeKiot->id, $svcWifi->id, 150000],
                [$typeKiot->id, $svcTrash->id, 50000],
                [$typeKiot->id, $svcParking->id, 100000],
            ];

            foreach ($priceMatrix as [$rtId, $sId, $price]) {
                RoomTypeService::create([
                    'room_type_id' => $rtId,
                    'service_id' => $sId,
                    'unit_price' => $price,
                ]);
            }

            // 5. Rooms & Assets
            $k01 = Room::create([
                'building_id' => $building->id,
                'room_type_id' => $typeKiot->id,
                'room_code' => 'K01',
                'floor' => 1,
                'area' => 32.5,
                'price' => 6000000,
                'status' => 'occupied',
                'note' => 'Mặt tiền đường chính, có đồng hồ 3 pha riêng.',
            ]);
            Room::create([
                'building_id' => $building->id,
                'room_type_id' => $typeKiot->id,
                'room_code' => 'K02',
                'floor' => 1,
                'area' => 30.0,
                'price' => 6000000,
                'status' => 'available',
            ]);
            $p101 = Room::create([
                'building_id' => $building->id,
                'room_type_id' => $typeStandard->id,
                'room_code' => 'P101',
                'floor' => 1,
                'area' => 20.0,
                'price' => 3500000,
                'status' => 'occupied',
            ]);
            Room::create([
                'building_id' => $building->id,
                'room_type_id' => $typeStandard->id,
                'room_code' => 'P102',
                'floor' => 1,
                'area' => 20.0,
                'price' => 3500000,
                'status' => 'reserved',
                'note' => 'Anh Lê Hoàng Nam cọc 1.000.000đ, hẹn dọn vào 01/01',
            ]);
            Room::create([
                'building_id' => $building->id,
                'room_type_id' => $typeDouble->id,
                'room_code' => 'P201',
                'floor' => 2,
                'area' => 26.0,
                'price' => 4800000,
                'status' => 'available',
            ]);
            Room::create([
                'building_id' => $building->id,
                'room_type_id' => $typeStandard->id,
                'room_code' => 'P202',
                'floor' => 2,
                'area' => 19.5,
                'price' => 3500000,
                'status' => 'maintenance',
                'note' => 'Đang thay vòi nước & sơn lại tường.',
            ]);

            $k01Door = RoomAsset::create([
                'room_id' => $k01->id,
                'name' => 'Cửa cuốn tự động Austdoor',
                'serial_code' => 'CC-K01-01',
                'quantity' => 1,
                'condition_status' => 'good',
            ]);
            RoomAsset::create([
                'room_id' => $k01->id,
                'name' => 'Máy lạnh Daikin 1.5HP',
                'serial_code' => 'DK-2025-88',
                'quantity' => 1,
                'condition_status' => 'good',
            ]);
            $p101Ac = RoomAsset::create([
                'room_id' => $p101->id,
                'name' => 'Máy lạnh Panasonic',
                'serial_code' => 'ML-P101',
                'quantity' => 1,
                'condition_status' => 'damaged',
                'note' => 'Chảy nước dàn lạnh',
            ]);
            RoomAsset::create([
                'room_id' => $p101->id,
                'name' => 'Giường gỗ 1m6',
                'serial_code' => null,
                'quantity' => 1,
                'condition_status' => 'good',
            ]);

            // 6. Tenants & Contracts
            $tMai = Tenant::create([
                'user_id' => $tenantUserK01->id,
                'full_name' => 'Trần Thị Mai',
                'phone' => '0918765432',
                'identity_card' => '079195008823',
                'date_of_birth' => '1995-08-22',
                'hometown' => 'TP. Biên Hòa, Đồng Nai',
                'is_temp_registered' => true,
            ]);
            $tTuan = Tenant::create([
                'user_id' => $tenantUserP101->id,
                'full_name' => 'Nguyễn Minh Tuấn',
                'phone' => '0909111222',
                'identity_card' => '079095001234',
                'date_of_birth' => '1996-05-15',
                'hometown' => 'TP. Bảo Lộc, Lâm Đồng',
                'is_temp_registered' => true,
            ]);
            $tKhoa = Tenant::create([
                'user_id' => null,
                'full_name' => 'Lê Minh Khoa',
                'phone' => '0938456789',
                'identity_card' => '079097009876',
                'date_of_birth' => '1997-11-04',
                'hometown' => 'Quận Ninh Kiều, Cần Thơ',
                'is_temp_registered' => false,
            ]);

            $hdK01 = Contract::create([
                'contract_code' => 'HD2026001',
                'room_id' => $k01->id,
                'start_date' => now()->subMonths(3)->startOfMonth()->toDateString(),
                'end_date' => now()->addMonths(9)->startOfMonth()->toDateString(),
                'agreed_rent_price' => 6000000,
                'deposit_amount' => 12000000,
                'handover_note' => 'Cửa cuốn, máy lạnh, đồng hồ điện 3 pha hoạt động tốt. Giao 2 bộ chìa khóa.',
                'status' => 'active',
            ]);
            ContractTenant::create([
                'contract_id' => $hdK01->id,
                'tenant_id' => $tMai->id,
                'is_representative' => true,
                'joined_at' => $hdK01->start_date,
                'status' => 'active',
            ]);
            ContractService::create([
                'contract_id' => $hdK01->id,
                'service_id' => $svcParking->id,
                'quantity' => 2,
            ]);

            $hdP101 = Contract::create([
                'contract_code' => 'HD2026002',
                'room_id' => $p101->id,
                'start_date' => now()->subMonths(2)->startOfMonth()->toDateString(),
                'end_date' => now()->addMonths(10)->startOfMonth()->toDateString(),
                'agreed_rent_price' => 3500000,
                'deposit_amount' => 3500000,
                'handover_note' => 'Nhận đủ 2 chìa khóa cổng, máy lạnh & giường gỗ mới 100%.',
                'status' => 'active',
            ]);
            ContractTenant::create([
                'contract_id' => $hdP101->id,
                'tenant_id' => $tTuan->id,
                'is_representative' => true,
                'joined_at' => $hdP101->start_date,
                'status' => 'active',
            ]);
            ContractTenant::create([
                'contract_id' => $hdP101->id,
                'tenant_id' => $tKhoa->id,
                'is_representative' => false,
                'joined_at' => $hdP101->start_date,
                'status' => 'active',
            ]);
            ContractService::create([
                'contract_id' => $hdP101->id,
                'service_id' => $svcParking->id,
                'quantity' => 1,
            ]);

            // 7. Meter Readings & Invoices (Last month PAID + Current month UNPAID)
            $curr = now();
            $prev = now()->subMonth();

            MeterReading::create([
                'contract_id' => $hdK01->id,
                'service_id' => $svcElectric->id,
                'billing_month' => $prev->month,
                'billing_year' => $prev->year,
                'reading_date' => $prev->copy()->day(25)->toDateString(),
                'reading_type' => 'monthly',
                'old_index' => 3220,
                'new_index' => 3420,
            ]);
            MeterReading::create([
                'contract_id' => $hdK01->id,
                'service_id' => $svcWater->id,
                'billing_month' => $prev->month,
                'billing_year' => $prev->year,
                'reading_date' => $prev->copy()->day(25)->toDateString(),
                'reading_type' => 'monthly',
                'old_index' => 172,
                'new_index' => 184,
            ]);

            MeterReading::create([
                'contract_id' => $hdK01->id,
                'service_id' => $svcElectric->id,
                'billing_month' => $curr->month,
                'billing_year' => $curr->year,
                'reading_date' => $curr->copy()->day(min(25, $curr->daysInMonth))->toDateString(),
                'reading_type' => 'monthly',
                'old_index' => 3420,
                'new_index' => 3630,
            ]);
            MeterReading::create([
                'contract_id' => $hdK01->id,
                'service_id' => $svcWater->id,
                'billing_month' => $curr->month,
                'billing_year' => $curr->year,
                'reading_date' => $curr->copy()->day(min(25, $curr->daysInMonth))->toDateString(),
                'reading_type' => 'monthly',
                'old_index' => 184,
                'new_index' => 196,
            ]);

            // Paid invoice last month for K01
            $paidInv = Invoice::create([
                'invoice_code' => sprintf('HD%04d%02dK01', $prev->year, $prev->month),
                'contract_id' => $hdK01->id,
                'invoice_type' => 'monthly',
                'billing_month' => $prev->month,
                'billing_year' => $prev->year,
                'due_date' => $prev->copy()->day(25)->addDays(5)->toDateString(),
                'subtotal_amount' => 7516000,
                'deposit_applied' => 0,
                'final_amount' => 7516000,
                'status' => 'paid',
            ]);
            InvoiceItem::create(['invoice_id' => $paidInv->id, 'item_type' => 'rent', 'description' => 'Tiền thuê Kiot K01', 'unit_price' => 6000000, 'quantity' => 1, 'amount' => 6000000]);
            InvoiceItem::create(['invoice_id' => $paidInv->id, 'item_type' => 'electricity', 'description' => 'Điện (3220 - 3420 kWh)', 'unit_price' => 4500, 'quantity' => 200, 'amount' => 900000]);
            InvoiceItem::create(['invoice_id' => $paidInv->id, 'item_type' => 'water', 'description' => 'Nước (172 - 184 m³)', 'unit_price' => 18000, 'quantity' => 12, 'amount' => 216000]);
            InvoiceItem::create(['invoice_id' => $paidInv->id, 'item_type' => 'service', 'description' => 'Wifi + Rác + 2 Xe máy', 'unit_price' => 400000, 'quantity' => 1, 'amount' => 400000]);
            PaymentTransaction::create([
                'invoice_id' => $paidInv->id,
                'transaction_code' => 'SEPAY-DEMO-001',
                'amount' => 7516000,
                'payment_method' => 'auto_webhook',
                'paid_at' => $prev->copy()->day(27),
                'note' => 'Thanh toán VietQR mẫu',
            ]);

            // Current month UNPAID invoice for K01
            $unpaidInv = Invoice::create([
                'invoice_code' => sprintf('HD%04d%02dK01', $curr->year, $curr->month),
                'contract_id' => $hdK01->id,
                'invoice_type' => 'monthly',
                'billing_month' => $curr->month,
                'billing_year' => $curr->year,
                'due_date' => $curr->copy()->day(min(25, $curr->daysInMonth))->addDays(5)->toDateString(),
                'subtotal_amount' => 7561000,
                'deposit_applied' => 0,
                'final_amount' => 7561000,
                'status' => 'unpaid',
            ]);
            InvoiceItem::create(['invoice_id' => $unpaidInv->id, 'item_type' => 'rent', 'description' => "Tiền thuê Kiot K01 (Tháng {$curr->month}/{$curr->year})", 'unit_price' => 6000000, 'quantity' => 1, 'amount' => 6000000]);
            InvoiceItem::create(['invoice_id' => $unpaidInv->id, 'item_type' => 'electricity', 'description' => 'Điện (3420 - 3630 kWh)', 'unit_price' => 4500, 'quantity' => 210, 'amount' => 945000]);
            InvoiceItem::create(['invoice_id' => $unpaidInv->id, 'item_type' => 'water', 'description' => 'Nước (184 - 196 m³)', 'unit_price' => 18000, 'quantity' => 12, 'amount' => 216000]);
            InvoiceItem::create(['invoice_id' => $unpaidInv->id, 'item_type' => 'service', 'description' => 'Wifi tốc độ cao (Theo phòng)', 'unit_price' => 150000, 'quantity' => 1, 'amount' => 150000]);
            InvoiceItem::create(['invoice_id' => $unpaidInv->id, 'item_type' => 'service', 'description' => 'Rác & Vệ sinh (1 người)', 'unit_price' => 50000, 'quantity' => 1, 'amount' => 50000]);
            InvoiceItem::create(['invoice_id' => $unpaidInv->id, 'item_type' => 'service', 'description' => 'Gửi xe máy (2 Xe)', 'unit_price' => 100000, 'quantity' => 2, 'amount' => 200000]);

            // 8. Sample Maintenance Request (P101)
            MaintenanceRequest::create([
                'room_id' => $p101->id,
                'contract_id' => $hdP101->id,
                'reported_by' => $tTuan->id,
                'room_asset_id' => $p101Ac->id,
                'category' => 'appliance',
                'description' => 'Máy lạnh Panasonic bị chảy nước ở dàn lạnh và hơi kêu nhẹ khi bật.',
                'status' => 'pending',
            ]);
        });
    }
}
