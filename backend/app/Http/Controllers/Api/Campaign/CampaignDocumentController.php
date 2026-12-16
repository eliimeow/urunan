<?php

namespace App\Http\Controllers\Api\Campaign;

use App\Http\Controllers\Controller;
use App\Http\Requests\Campaign\StoreCampaignDocumentRequest;
use App\Models\Campaign;
use App\Models\CampaignDocument;
use App\Services\Campaign\CampaignService;
use App\Services\Support\FileStorage;
use Illuminate\Http\JsonResponse;
use Symfony\Component\HttpFoundation\StreamedResponse;

class CampaignDocumentController extends Controller
{
    public function __construct(private CampaignService $campaigns, private FileStorage $files)
    {
    }

    public function store(StoreCampaignDocumentRequest $request, Campaign $campaign): JsonResponse
    {
        $data = $request->validated();

        return response()->json([
            'message' => 'Dokumen pendukung berhasil diunggah.',
            'document' => $this->campaigns->addDocument($campaign, $data['file'], $data['type'], $data['title'] ?? null),
        ], 201);
    }

    public function download(CampaignDocument $document): StreamedResponse
    {
        $this->authorize('manage', $document->campaign);

        return $this->files->privateResponse($document->file_path);
    }
}
