<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Produit extends Model
{
    use HasFactory;

    protected $fillable = [
        'reference',
        'designation',
        'type_produit_id',
        'fournisseur_id',
        'unite',
        'prix_reference',
        'description',
        'statut',
    ];

    protected $casts = [
        'prix_reference' => 'decimal:2',
    ];

    public function typeProduit(): BelongsTo
    {
        return $this->belongsTo(TypeProduit::class, 'type_produit_id');
    }

    public function fournisseur(): BelongsTo
    {
        return $this->belongsTo(Fournisseur::class);
    }

    public function lignesCommande(): HasMany
    {
        return $this->hasMany(CommandeProduit::class);
    }
}
