<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureUserRole
{
    public function handle(Request $request, Closure $next, string ...$roles): Response
    {
        $user = $request->user();

        if (! $user) {
            return response()->json([
                'success' => false,
                'message' => 'Chưa xác thực người dùng.',
                'error_code' => 'UNAUTHENTICATED',
            ], 401);
        }

        // Treat 'admin' as having landlord capabilities as well
        $allowed = $roles;
        if (in_array('landlord', $roles, true) && ! in_array('admin', $roles, true)) {
            $allowed[] = 'admin';
        }

        if (! in_array($user->role, $allowed, true)) {
            return response()->json([
                'success' => false,
                'message' => 'Bạn không có quyền truy cập phân hệ này.',
                'error_code' => 'FORBIDDEN_ROLE',
            ], 403);
        }

        return $next($request);
    }
}
