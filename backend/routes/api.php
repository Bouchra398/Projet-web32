<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\CommandeController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\FactureController;
use App\Http\Controllers\FournisseurController;
use App\Http\Controllers\PaiementController;
use App\Http\Controllers\ProduitController;
use App\Http\Controllers\ReceptionController;
use App\Http\Controllers\TypeProduitController;
use Illuminate\Support\Facades\Route;

Route::post('/register', [AuthController::class, 'register']);
Route::post('/login', [AuthController::class, 'login']);

Route::middleware('auth:sanctum')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/me', [AuthController::class, 'me']);
    Route::put('/profile', [AuthController::class, 'updateProfile']);
    Route::get('/dashboard/stats', [DashboardController::class, 'stats']);

    // Fournisseurs : Acheteur (gestion) + Comptable (consultation)
    Route::middleware('role:acheteur,comptable')->group(function () {
        Route::get('/fournisseurs', [FournisseurController::class, 'index']);
        Route::get('/fournisseurs/{fournisseur}', [FournisseurController::class, 'show']);
    });
    Route::middleware('role:acheteur')->group(function () {
        Route::post('/fournisseurs', [FournisseurController::class, 'store']);
        Route::put('/fournisseurs/{fournisseur}', [FournisseurController::class, 'update']);
        Route::patch('/fournisseurs/{fournisseur}', [FournisseurController::class, 'update']);
        Route::delete('/fournisseurs/{fournisseur}', [FournisseurController::class, 'destroy']);
    });

    // Produits & Types de produits : Acheteur (gestion) + Magasinier (consultation)
    Route::middleware('role:acheteur,magasinier')->group(function () {
        Route::get('/types-produits', [TypeProduitController::class, 'index']);
        Route::get('/produits', [ProduitController::class, 'index']);
        Route::get('/produits/{produit}', [ProduitController::class, 'show']);
    });
    Route::middleware('role:acheteur')->group(function () {
        Route::post('/types-produits', [TypeProduitController::class, 'store']);
        Route::put('/types-produits/{typeProduit}', [TypeProduitController::class, 'update']);
        Route::patch('/types-produits/{typeProduit}', [TypeProduitController::class, 'update']);
        Route::delete('/types-produits/{typeProduit}', [TypeProduitController::class, 'destroy']);

        Route::post('/produits', [ProduitController::class, 'store']);
        Route::put('/produits/{produit}', [ProduitController::class, 'update']);
        Route::patch('/produits/{produit}', [ProduitController::class, 'update']);
        Route::delete('/produits/{produit}', [ProduitController::class, 'destroy']);
    });

    // Commandes : Acheteur (gestion) + Magasinier & Comptable (consultation)
    Route::middleware('role:acheteur,magasinier,comptable')->group(function () {
        Route::get('/commandes', [CommandeController::class, 'index']);
        Route::get('/commandes/{commande}', [CommandeController::class, 'show']);
    });
    Route::middleware('role:acheteur')->group(function () {
        Route::post('/commandes', [CommandeController::class, 'store']);
        Route::put('/commandes/{commande}', [CommandeController::class, 'update']);
        Route::patch('/commandes/{commande}', [CommandeController::class, 'update']);
        Route::delete('/commandes/{commande}', [CommandeController::class, 'destroy']);
    });

    // Réceptions : Magasinier (gestion) + Acheteur & Comptable (consultation)
    Route::middleware('role:acheteur,magasinier,comptable')->group(function () {
        Route::get('/receptions', [ReceptionController::class, 'index']);
        Route::get('/receptions/{reception}', [ReceptionController::class, 'show']);
    });
    Route::middleware('role:magasinier')->group(function () {
        Route::post('/receptions', [ReceptionController::class, 'store']);
        Route::put('/receptions/{reception}', [ReceptionController::class, 'update']);
        Route::patch('/receptions/{reception}', [ReceptionController::class, 'update']);
        Route::delete('/receptions/{reception}', [ReceptionController::class, 'destroy']);
    });

    // Factures & Paiements : Comptable uniquement
    Route::middleware('role:comptable')->group(function () {
        Route::apiResource('factures', FactureController::class);
        Route::apiResource('paiements', PaiementController::class);
        Route::post('/paiements/{paiement}/annuler', [PaiementController::class, 'annuler']);
    });
});
