<?php

namespace App\Http\Controllers;

use App\Models\Reception;
use App\Services\ReceptionService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ReceptionController extends Controller
{
    public function __construct(private ReceptionService $service)
    {
    }

    public function index(Request $request): JsonResponse
    {
        $receptions = $this->service->lister(
            $request->only(['search', 'statut', 'commande_id']),
            (int) $request->get('per_page', 10)
        );

        return response()->json($receptions);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'commande_id' => 'required|exists:commandes,id',
            'date_reception' => 'required|date',
            'statut' => 'nullable|in:partielle,complete,refusee',
            'remarques' => 'nullable|string',
            'lignes' => 'nullable|array',
            'lignes.*.ligne_commande_id' => 'required|exists:commande_lignes,id',
            'lignes.*.quantite_recue' => 'required|integer|min:0',
            'lignes.*.etat' => 'nullable|in:conforme,partielle,endommagee,manquante',
        ]);

        $reception = $this->service->creer($data, $request->user()->id);

        return response()->json($reception, 201);
    }

    public function show(Reception $reception): JsonResponse
    {
        return response()->json($this->service->afficher($reception));
    }

    public function update(Request $request, Reception $reception): JsonResponse
    {
        $data = $request->validate([
            'commande_id' => 'required|exists:commandes,id',
            'date_reception' => 'required|date',
            'statut' => 'nullable|in:partielle,complete,refusee',
            'remarques' => 'nullable|string',
            'lignes' => 'nullable|array',
            'lignes.*.ligne_commande_id' => 'required|exists:commande_lignes,id',
            'lignes.*.quantite_recue' => 'required|integer|min:0',
            'lignes.*.etat' => 'nullable|in:conforme,partielle,endommagee,manquante',
        ]);

        return response()->json($this->service->modifier($reception, $data));
    }

    public function destroy(Reception $reception): JsonResponse
    {
        $this->service->supprimer($reception);

        return response()->json(['message' => 'Réception supprimée.']);
    }
}