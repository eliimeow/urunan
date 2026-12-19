<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Donation;
use App\Services\WebConfig\DonationMessageService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;

class DonationMessageController extends Controller
{
    public function __construct(private DonationMessageService $messages)
    {
    }

    public function index(Request $request): JsonResponse
    {
        return $this->paginated('messages', $this->messages->list($this->hiddenFilter($request), $this->searchFilter($request)));
    }

    public function export(Request $request): StreamedResponse
    {
        return $this->messages->export($this->hiddenFilter($request), $this->searchFilter($request));
    }

    public function setHidden(Request $request, Donation $donation): JsonResponse
    {
        $request->validate(['hidden' => ['required', 'boolean']]);
        $this->messages->setHidden($request->user(), $donation, $request->boolean('hidden'));

        return response()->json(['message' => 'Pesan donasi diperbarui.']);
    }

    private function hiddenFilter(Request $request): ?bool
    {
        $request->validate(['status' => ['nullable', 'in:visible,hidden']]);
        $status = $this->filter($request, 'status');

        return $status === null ? null : $status === 'hidden';
    }
}
