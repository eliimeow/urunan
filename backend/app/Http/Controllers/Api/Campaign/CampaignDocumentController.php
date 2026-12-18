<?php

namespace App\Http\Controllers\Api\Campaign;

use App\Http\Controllers\Controller;
use App\Http\Requests\Campaign\StoreCampaignDocumentRequest;
use App\Models\Campaign;
use App\Models\CampaignDocument;
use App\Services\Campaign\CampaignService;
use App\Services\Support\FileStorage;
use Illuminate\Http\JsonResponse;
use Symfony\Component\HttpFoundation\Response;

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

    public function destroy(Campaign $campaign, CampaignDocument $document): JsonResponse
    {
        $this->authorize('manage', $campaign);
        abort_unless($document->campaign_id === $campaign->id, 404);
        $this->campaigns->deleteDocument($campaign, $document);

        return response()->json(['message' => 'Bukti berhasil dihapus.']);
    }

    public function download(CampaignDocument $document): Response
    {
        $this->authorize('manage', $document->campaign);

        return $this->files->privateResponse($document->file_path);
    }
}
