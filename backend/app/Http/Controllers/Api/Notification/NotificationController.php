<?php

namespace App\Http\Controllers\Api\Notification;

use App\Http\Controllers\Controller;
use App\Services\Notification\NotificationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class NotificationController extends Controller
{
    public function __construct(private NotificationService $notifications)
    {
    }

    public function index(Request $request): JsonResponse
    {
        return response()->json($this->notifications->listFor($request->user()));
    }

    public function unreadCount(Request $request): JsonResponse
    {
        return response()->json(['unread_count' => $this->notifications->unreadCount($request->user())]);
    }

    /** Tandai satu (`id`) atau semua notifikasi. */
    public function markRead(Request $request): JsonResponse
    {
        $data = $request->validate(['id' => ['nullable', 'integer']]);
        $this->notifications->markRead($request->user(), isset($data['id']) ? (int) $data['id'] : null);

        return response()->json([
            'message' => 'Notifikasi ditandai sudah dibaca.',
            'unread_count' => $this->notifications->unreadCount($request->user()),
        ]);
    }
}
