<?php

namespace App\Http\Controllers;

use App\Models\Paiement;
use App\Services\PaiementService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PaiementController extends Controller
{
    public function __construct(private PaiementService $service)
    {
    }

    public function index(Request $request): JsonResponse
    {
        $paiements = $this->service->lister(
            $request->only(['search', 'mode_paiement', 'statut', 'facture_id']),
            (int) $request->get('per_page', 10)
        );

        return response()->json($paiements);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'facture_id' => 'required|exists:factures,id',
            'date_paiement' => 'required|date',
            'montant' => 'required|numeric|min:0.01',
            'mode_paiement' => 'required|in:virement,cheque,especes,carte',
            'reference' => 'nullable|string|max:255',
            'statut' => 'nullable|in:valide,en_attente,annule',
            'remarques' => 'nullable|string',
        ]);

        $paiement = $this->service->creer($data, $request->user()->id);

        return response()->json($paiement, 201);
    }

    public function show(Paiement $paiement): JsonResponse
    {
        return response()->json($this->service->afficher($paiement));
    }

    public function update(Request $request, Paiement $paiement): JsonResponse
    {
        $data = $request->validate([
            'facture_id' => 'required|exists:factures,id',
            'date_paiement' => 'required|date',
            'montant' => 'required|numeric|min:0.01',
            'mode_paiement' => 'required|in:virement,cheque,especes,carte',
            'reference' => 'nullable|string|max:255',
            'statut' => 'nullable|in:valide,en_attente,annule',
            'remarques' => 'nullable|string',
        ]);

        return response()->json($this->service->modifier($paiement, $data));
    }

    public function destroy(Paiement $paiement): JsonResponse
    {
        $this->service->supprimer($paiement);

        return response()->json(['message' => 'Paiement supprimé.']);
    }

    public function annuler(Paiement $paiement): JsonResponse
    {
        return response()->json($this->service->annuler($paiement));
    }
}
