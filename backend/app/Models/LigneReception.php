<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class LigneReception extends Model
{
    use HasFactory;

    protected $table = 'ligne_receptions';

    protected $fillable = [
        'reception_id',
        'ligne_commande_id',
        'quantite_recue',
        'etat',
    ];

    protected $casts = [
        'quantite_recue' => 'integer',
    ];

    public function reception(): BelongsTo
    {
        return $this->belongsTo(Reception::class);
    }

    public function ligneCommande(): BelongsTo
    {
        return $this->belongsTo(CommandeProduit::class, 'ligne_commande_id');
    }

    public function calculerEcart(): int
    {
        $commandee = $this->ligneCommande?->quantite ?? 0;

        return $commandee - $this->quantite_recue;
    }
}
