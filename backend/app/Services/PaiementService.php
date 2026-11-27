<?php

namespace App\Services;

use App\Models\Facture;
use App\Models\Paiement;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class PaiementService
{
    public function lister(array $filtres, int $parPage = 10): LengthAwarePaginator
    {
        $query = Paiement::with([
            'facture:id,numero,montant_ttc,statut,fournisseur_id',
            'facture.fournisseur:id,nom',
            'user:id,name',
        ]);

        if (! empty($filtres['search'])) {
            $search = $filtres['search'];
            $query->where(function ($q) use ($search) {
                $q->where('numero', 'like', "%{$search}%")
                  ->orWhere('reference', 'like', "%{$search}%")
                  ->orWhereHas('facture', function ($f) use ($search) {
                      $f->where('numero', 'like', "%{$search}%")
                        ->orWhereHas('fournisseur', function ($fr) use ($search) {
                            $fr->where('nom', 'like', "%{$search}%");
                        });
                  });
            });
        }

        if (! empty($filtres['mode_paiement'])) {
            $query->where('mode_paiement', $filtres['mode_paiement']);
        }

        if (! empty($filtres['statut'])) {
            $query->where('statut', $filtres['statut']);
        }

        if (! empty($filtres['facture_id'])) {
            $query->where('facture_id', $filtres['facture_id']);
        }

        return $query->orderByDesc('date_paiement')->orderByDesc('id')->paginate($parPage);
    }

    public function creer(array $data, int $userId): Paiement
    {
        return DB::transaction(function () use ($data, $userId) {
            $facture = Facture::lockForUpdate()->findOrFail($data['facture_id']);
            $statut = $data['statut'] ?? 'valide';

            if ($statut === 'valide') {
                $this->verifierPlafondFacture($facture, (float) $data['montant']);
            }

            $data['user_id'] = $userId;
            $data['numero'] = $this->genererNumero();
            $data['statut'] = $statut;

            $paiement = Paiement::create($data);
            $this->synchroniserStatutFacture($facture);

            return $paiement->load([
                'facture:id,numero,montant_ttc,statut,fournisseur_id',
                'facture.fournisseur:id,nom',
                'user:id,name',
            ]);
        });
    }

    public function afficher(Paiement $paiement): Paiement
    {
        return $paiement->load(['facture.fournisseur', 'facture.commande', 'user:id,name,role']);
    }

    public function modifier(Paiement $paiement, array $data): Paiement
    {
        return DB::transaction(function () use ($paiement, $data) {
            $ancienneFactureId = $paiement->facture_id;
            $facture = Facture::lockForUpdate()->findOrFail($data['facture_id']);
            $statut = $data['statut'] ?? $paiement->statut;

            if ($statut === 'valide') {
                $this->verifierPlafondFacture($facture, (float) $data['montant'], $paiement->id);
            }

            $paiement->update($data);
            $this->synchroniserStatutFacture($facture);

            if ($ancienneFactureId !== $facture->id) {
                $ancienneFacture = Facture::find($ancienneFactureId);
                if ($ancienneFacture) {
                    $this->synchroniserStatutFacture($ancienneFacture);
                }
            }

            return $paiement->load([
                'facture:id,numero,montant_ttc,statut,fournisseur_id',
                'facture.fournisseur:id,nom',
                'user:id,name',
            ]);
        });
    }

    public function supprimer(Paiement $paiement): void
    {
        DB::transaction(function () use ($paiement) {
            $facture = Facture::lockForUpdate()->find($paiement->facture_id);
            $paiement->delete();

            if ($facture) {
                $this->synchroniserStatutFacture($facture);
            }
        });
    }

    public function annuler(Paiement $paiement): Paiement
    {
        return DB::transaction(function () use ($paiement) {
            $facture = Facture::lockForUpdate()->find($paiement->facture_id);
            $paiement->update(['statut' => 'annule']);

            if ($facture) {
                $this->synchroniserStatutFacture($facture);
            }

            return $paiement->load([
                'facture:id,numero,montant_ttc,statut,fournisseur_id',
                'facture.fournisseur:id,nom',
                'user:id,name',
            ]);
        });
    }

    private function verifierPlafondFacture(Facture $facture, float $montant, ?int $exclurePaiementId = null): void
    {
        if ($facture->statut === 'annulee') {
            throw ValidationException::withMessages([
                'facture_id' => ['Impossible d\'enregistrer un paiement pour une facture annulée.'],
            ]);
        }

        $query = $facture->paiements()->where('statut', 'valide');
        if ($exclurePaiementId !== null) {
            $query->where('id', '!=', $exclurePaiementId);
        }

        $dejaPaye = (float) $query->sum('montant');
        $reste = max(0, round((float) $facture->montant_ttc - $dejaPaye, 2));

        if ($montant > $reste + 0.01) {
            throw ValidationException::withMessages([
                'montant' => [sprintf('Le montant dépasse le reste à payer (%.2f MAD).', $reste)],
            ]);
        }
    }

    public function synchroniserStatutFacture(Facture $facture): void
    {
        if ($facture->statut === 'annulee') {
            return;
        }

        $totalPaye = (float) $facture->paiements()->where('statut', 'valide')->sum('montant');
        $montantTtc = (float) $facture->montant_ttc;

        if ($montantTtc > 0 && $totalPaye >= $montantTtc - 0.01) {
            $facture->update(['statut' => 'payee']);
        } elseif ($facture->statut === 'payee') {
            $nouveauStatut = ($facture->date_echeance && $facture->date_echeance->isPast())
                ? 'en_retard'
                : 'en_attente';
            $facture->update(['statut' => $nouveauStatut]);
        }
    }

    private function genererNumero(): string
    {
        $annee = now()->year;
        $compteur = Paiement::whereYear('created_at', $annee)->count() + 1;
        do {
            $numero = sprintf('PAY-%d-%04d', $annee, $compteur);
            $compteur++;
        } while (Paiement::where('numero', $numero)->exists());

        return $numero;
    }
}
