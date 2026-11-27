<?php

namespace App\Services;

use App\Models\Facture;
use Illuminate\Pagination\LengthAwarePaginator;

class FactureService
{
    private const TVA_PAR_DEFAUT = 20;

    public function lister(array $filtres, int $parPage = 10): LengthAwarePaginator
    {
        $query = Facture::with('fournisseur:id,nom', 'commande:id,numero')
            ->withSum(['paiements as montant_paye' => fn ($q) => $q->where('statut', 'valide')], 'montant');

        if (! empty($filtres['search'])) {
            $search = $filtres['search'];
            $query->where(function ($q) use ($search) {
                $q->where('numero', 'like', "%{$search}%")
                  ->orWhereHas('fournisseur', function ($f) use ($search) {
                      $f->where('nom', 'like', "%{$search}%");
                  });
            });
        }

        if (! empty($filtres['statut'])) {
            $query->where('statut', $filtres['statut']);
        }

        if (! empty($filtres['fournisseur_id'])) {
            $query->where('fournisseur_id', $filtres['fournisseur_id']);
        }

        return $query->orderByDesc('date_facture')->paginate($parPage);
    }

    public function creer(array $data): Facture
    {
        $data['tva'] = $data['tva'] ?? self::TVA_PAR_DEFAUT;
        $data['montant_ttc'] = $this->calculerTtc($data['montant_ht'], $data['tva']);
        $data['numero'] = $this->genererNumero();

        $facture = Facture::create($data);

        return $facture->load('fournisseur:id,nom');
    }

    public function afficher(Facture $facture): Facture
    {
        return $facture->load(['fournisseur', 'commande', 'reception', 'paiements']);
    }

    public function modifier(Facture $facture, array $data): Facture
    {
        $data['tva'] = $data['tva'] ?? self::TVA_PAR_DEFAUT;
        $data['montant_ttc'] = $this->calculerTtc($data['montant_ht'], $data['tva']);

        $facture->update($data);

        return $facture->load('fournisseur:id,nom');
    }

    public function supprimer(Facture $facture): void
    {
        $facture->delete();
    }

    private function calculerTtc(float $ht, float $tva): float
    {
        return round($ht * (1 + $tva / 100), 2);
    }

    private function genererNumero(): string
    {
        $annee = now()->year;
        $dernier = Facture::whereYear('created_at', $annee)->count() + 1;

        return sprintf('FAC-%d-%04d', $annee, $dernier);
    }
}