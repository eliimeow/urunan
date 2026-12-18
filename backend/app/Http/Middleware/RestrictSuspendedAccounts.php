<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;

/**
 * Akun yang disuspend, atau token yang hanya berlaku untuk banding, hanya boleh memakai
 * endpoint banding, login, dan logout. Tanpa ini, route yang cuma memakai auth:sanctum tetap bisa dibuka.
 */
class RestrictSuspendedAccounts
{
    public function handle(Request $request, Closure $next)
    {
        $user = $request->user('sanctum');

        if ($user) {
            $token = $user->currentAccessToken();
            $appealOnly = $token && $token->can('appeal') && !$token->can('*');

            if (($appealOnly || !$user->is_active) && !$request->is('api/auth/suspension', 'api/auth/appeals', 'api/auth/appeals/*', 'api/auth/logout', 'api/auth/login')) {
                return response()->json([
                    'message' => 'Akun Anda disuspend.',
                    'code' => 'account_suspended',
                ], 403);
            }
        }

        return $next($request);
    }
}
