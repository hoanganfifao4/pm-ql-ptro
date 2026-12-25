<?php

use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\BuildingController;
use App\Http\Controllers\Api\V1\ChatbotController;
use App\Http\Controllers\Api\V1\ContractController;
use App\Http\Controllers\Api\V1\InvoiceController;
use App\Http\Controllers\Api\V1\MaintenanceRequestController;
use App\Http\Controllers\Api\V1\MeterReadingController;
use App\Http\Controllers\Api\V1\PaymentWebhookController;
use App\Http\Controllers\Api\V1\ReportController;
use App\Http\Controllers\Api\V1\RoomController;
use App\Http\Controllers\Api\V1\RoomTypeController;
use App\Http\Controllers\Api\V1\ServiceController;
use App\Http\Controllers\Api\V1\TenantManagementController;
use App\Http\Controllers\Api\V1\TenantPortalController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function () {
    // Public Auth
    Route::post('/auth/register-landlord', [AuthController::class, 'registerLandlord']);
    Route::post('/auth/login', [AuthController::class, 'login']);

    // External Bank Webhook (SePay / PayOS)
    Route::post('/webhooks/payment', [PaymentWebhookController::class, 'handle'])
        ->middleware('webhook.signature');

    // Authenticated routes
    Route::middleware(['auth:sanctum', 'active'])->group(function () {
        Route::post('/auth/logout', [AuthController::class, 'logout']);
        Route::get('/auth/me', [AuthController::class, 'me']);
        Route::post('/auth/change-password', [AuthController::class, 'changePassword']);

        // Shared AI Chat endpoints
        Route::get('/chatbot/messages', [ChatbotController::class, 'messages']);
        Route::delete('/chatbot/messages', [ChatbotController::class, 'clear']);
        Route::post('/chatbot/tenant/ask', [ChatbotController::class, 'askTenant'])->middleware('role:tenant');
        Route::post('/chatbot/landlord/ask', [ChatbotController::class, 'askLandlord'])->middleware('role:landlord');

        // Landlord (Admin) routes
        Route::prefix('landlord')->middleware('role:landlord')->group(function () {
            // Buildings & Rules
            Route::get('/buildings', [BuildingController::class, 'index']);
            Route::post('/buildings', [BuildingController::class, 'store']);
            Route::get('/buildings/{building}', [BuildingController::class, 'show']);
            Route::put('/buildings/{building}', [BuildingController::class, 'update']);
            Route::put('/buildings/{building}/rules', [BuildingController::class, 'updateRules']);
            Route::delete('/buildings/{building}', [BuildingController::class, 'destroy']);

            // Room Types & Kiot Price Matrix
            Route::get('/buildings/{building}/room-types', [RoomTypeController::class, 'index']);
            Route::post('/buildings/{building}/room-types', [RoomTypeController::class, 'store']);
            Route::put('/room-types/{roomType}', [RoomTypeController::class, 'update']);
            Route::put('/room-types/{roomType}/service-prices', [RoomTypeController::class, 'updateServicePrices']);
            Route::delete('/room-types/{roomType}', [RoomTypeController::class, 'destroy']);

            // Rooms & Assets
            Route::get('/buildings/{building}/rooms', [RoomController::class, 'index']);
            Route::post('/buildings/{building}/rooms', [RoomController::class, 'store']);
            Route::get('/rooms/{room}', [RoomController::class, 'show']);
            Route::put('/rooms/{room}', [RoomController::class, 'update']);
            Route::patch('/rooms/{room}/status', [RoomController::class, 'updateStatus']);
            Route::delete('/rooms/{room}', [RoomController::class, 'destroy']);
            Route::post('/rooms/{room}/assets', [RoomController::class, 'storeAsset']);
            Route::put('/room-assets/{asset}', [RoomController::class, 'updateAsset']);
            Route::delete('/room-assets/{asset}', [RoomController::class, 'destroyAsset']);

            // Services & Meter Readings
            Route::get('/buildings/{building}/services', [ServiceController::class, 'index']);
            Route::post('/buildings/{building}/services', [ServiceController::class, 'store']);
            Route::put('/services/{service}', [ServiceController::class, 'update']);
            Route::delete('/services/{service}', [ServiceController::class, 'destroy']);
            Route::get('/buildings/{building}/meter-readings', [MeterReadingController::class, 'index']);
            Route::post('/meter-readings/bulk', [MeterReadingController::class, 'storeBulk']);
            Route::post('/meter-readings/{reading}/photo', [MeterReadingController::class, 'uploadPhoto']);
            Route::post('/meter-readings/import', [MeterReadingController::class, 'importExcel']);

            // Contracts & Checkout
            Route::get('/contracts', [ContractController::class, 'index']);
            Route::post('/contracts', [ContractController::class, 'store']);
            Route::get('/contracts/{contract}', [ContractController::class, 'show']);
            Route::patch('/contracts/{contract}/extend', [ContractController::class, 'extend']);
            Route::post('/contracts/{contract}/tenants', [ContractController::class, 'addRoommate']);
            Route::patch('/contract-tenants/{contractTenant}/leave', [ContractController::class, 'markTenantLeft']);
            Route::post('/contracts/{contract}/checkout-preview', [ContractController::class, 'checkoutPreview']);
            Route::post('/contracts/{contract}/checkout', [ContractController::class, 'checkout']);

            // Tenants & Accounts
            Route::get('/tenants', [TenantManagementController::class, 'index']);
            Route::patch('/tenants/{tenant}', [TenantManagementController::class, 'updateTenant']);
            Route::patch('/users/{user}/toggle-active', [TenantManagementController::class, 'toggleUserActive']);
            Route::post('/users/{user}/reset-password', [TenantManagementController::class, 'resetUserPassword']);

            // Invoices & Ledger
            Route::get('/invoices', [InvoiceController::class, 'index']);
            Route::post('/buildings/{building}/invoices/generate-monthly', [InvoiceController::class, 'generateMonthly']);
            Route::get('/invoices/{invoice}', [InvoiceController::class, 'show']);
            Route::post('/invoices/{invoice}/cancel', [InvoiceController::class, 'cancel']);
            Route::post('/invoices/{invoice}/confirm-payment', [InvoiceController::class, 'confirmPayment']);
            Route::post('/invoices/{invoice}/reject-proof', [InvoiceController::class, 'rejectProof']);
            Route::post('/invoices/{invoice}/confirm-refund', [InvoiceController::class, 'confirmRefund']);
            Route::post('/invoices/send-reminders', [InvoiceController::class, 'sendReminders']);
            Route::get('/transactions', [InvoiceController::class, 'transactions']);

            // Maintenance Requests
            Route::get('/maintenance-requests', [MaintenanceRequestController::class, 'landlordIndex']);
            Route::post('/maintenance-requests', [MaintenanceRequestController::class, 'landlordStore']);
            Route::patch('/maintenance-requests/{maintenanceRequest}/status', [MaintenanceRequestController::class, 'updateStatus']);

            // Reports & Exports
            Route::get('/reports/dashboard', [ReportController::class, 'dashboard']);
            Route::get('/exports/temporary-residence', [ReportController::class, 'exportTemporaryResidence']);
            Route::get('/exports/revenue', [ReportController::class, 'exportRevenue']);
            Route::get('/exports/meter-readings', [ReportController::class, 'exportMeterReadings']);
            Route::get('/contracts/{contract}/pdf', [ReportController::class, 'contractPdf']);
            Route::get('/invoices/{invoice}/pdf', [ReportController::class, 'invoicePdf']);
            Route::get('/buildings/{building}/invoices/pdf-batch', [ReportController::class, 'invoiceBatchPdf']);
            Route::get('/buildings/{building}/rules/pdf', [ReportController::class, 'rulesPdf']);
        });

        // Tenant Portal routes
        Route::prefix('tenant')->middleware('role:tenant')->group(function () {
            Route::get('/contract', [TenantPortalController::class, 'contract']);
            Route::get('/contract/pdf', [TenantPortalController::class, 'contractPdf']);
            Route::get('/meter-readings', [TenantPortalController::class, 'meterReadings']);
            Route::get('/invoices', [TenantPortalController::class, 'invoices']);
            Route::get('/invoices/{invoice}', [TenantPortalController::class, 'invoiceDetail']);
            Route::get('/invoices/{invoice}/payment-status', [TenantPortalController::class, 'paymentStatus']);
            Route::post('/invoices/{invoice}/submit-proof', [TenantPortalController::class, 'submitProof']);
            Route::get('/invoices/{invoice}/pdf', [TenantPortalController::class, 'invoicePdf']);

            Route::get('/maintenance-requests', [MaintenanceRequestController::class, 'tenantIndex']);
            Route::post('/maintenance-requests', [MaintenanceRequestController::class, 'tenantStore']);
        });
    });
});
