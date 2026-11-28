import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

const formatDate = (val) =>
  val ? new Date(val).toLocaleDateString('fr-FR') : '-';

const formatMontant = (val) =>
  Number(val || 0).toLocaleString('fr-FR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }) + ' MAD';

/**
 * Exporte une facture en PDF.
 */
export function exporterFacturePDF(facture) {
  const doc = new jsPDF();

  // En-tête
  doc.setFillColor(99, 102, 241);
  doc.rect(0, 0, 210, 30, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.text('GestAchats — Facture', 14, 20);

  // Numéro + dates
  doc.setTextColor(0, 0, 0);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'normal');
  doc.text(`Numéro : ${facture.numero || '-'}`, 14, 42);
  doc.text(`Date facture : ${formatDate(facture.date_facture)}`, 14, 50);
  doc.text(`Date échéance : ${formatDate(facture.date_echeance)}`, 14, 58);
  doc.text(`Fournisseur : ${facture.fournisseur?.nom || '-'}`, 14, 66);
  doc.text(`Statut : ${facture.statut || '-'}`, 14, 74);

  // Montants
  autoTable(doc, {
    startY: 84,
    head: [['Montant HT', 'TVA (%)', 'Montant TTC', 'Statut paiement']],
    body: [[
      formatMontant(facture.montant_ht),
      `${facture.tva ?? 0} %`,
      formatMontant(facture.montant_ttc),
      facture.statut_paiement || facture.statut || '-',
    ]],
    headStyles: { fillColor: [99, 102, 241] },
    styles: { fontSize: 11 },
  });

  // Paiements liés
  if (facture.paiements?.length) {
    const y = doc.lastAutoTable.finalY + 10;
    doc.setFontSize(13);
    doc.setFont('helvetica', 'bold');
    doc.text('Paiements effectués', 14, y);

    autoTable(doc, {
      startY: y + 4,
      head: [['Numéro', 'Date', 'Montant', 'Mode', 'Statut']],
      body: facture.paiements.map((p) => [
        p.numero || '-',
        formatDate(p.date_paiement),
        formatMontant(p.montant),
        p.mode_paiement || '-',
        p.statut || '-',
      ]),
      headStyles: { fillColor: [16, 185, 129] },
      styles: { fontSize: 10 },
    });
  }

  // Pied de page
  const pageHeight = doc.internal.pageSize.height;
  doc.setFontSize(9);
  doc.setTextColor(150);
  doc.text(
    `Généré le ${new Date().toLocaleDateString('fr-FR')} par GestAchats`,
    14,
    pageHeight - 10
  );

  doc.save(`Facture_${facture.numero || 'export'}.pdf`);
}

/**
 * Exporte une liste de factures en PDF.
 */
export function exporterListeFacturesPDF(factures) {
  const doc = new jsPDF();

  doc.setFillColor(99, 102, 241);
  doc.rect(0, 0, 210, 28, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text('GestAchats — Liste des Factures', 14, 18);

  doc.setTextColor(0, 0, 0);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(`Exporté le : ${new Date().toLocaleDateString('fr-FR')}`, 14, 36);

  autoTable(doc, {
    startY: 42,
    head: [['Numéro', 'Fournisseur', 'Date', 'Échéance', 'Montant HT', 'TTC', 'Statut']],
    body: factures.map((f) => [
      f.numero || '-',
      f.fournisseur?.nom || '-',
      formatDate(f.date_facture),
      formatDate(f.date_echeance),
      formatMontant(f.montant_ht),
      formatMontant(f.montant_ttc),
      f.statut || '-',
    ]),
    headStyles: { fillColor: [99, 102, 241] },
    styles: { fontSize: 9 },
    alternateRowStyles: { fillColor: [245, 247, 250] },
  });

  const pageHeight = doc.internal.pageSize.height;
  doc.setFontSize(9);
  doc.setTextColor(150);
  doc.text(
    `Total : ${factures.length} facture(s) — GestAchats`,
    14,
    pageHeight - 10
  );

  doc.save(`Factures_${new Date().toISOString().slice(0, 10)}.pdf`);
}

/**
 * Exporte une commande en PDF.
 */
export function exporterCommandePDF(commande) {
  const doc = new jsPDF();

  doc.setFillColor(99, 102, 241);
  doc.rect(0, 0, 210, 30, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.text('GestAchats — Bon de Commande', 14, 20);

  doc.setTextColor(0, 0, 0);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'normal');
  doc.text(`Numéro : ${commande.numero || '-'}`, 14, 42);
  doc.text(`Date commande : ${formatDate(commande.date_commande)}`, 14, 50);
  doc.text(`Livraison prévue : ${formatDate(commande.date_livraison_prevue)}`, 14, 58);
  doc.text(`Fournisseur : ${commande.fournisseur?.nom || '-'}`, 14, 66);
  doc.text(`Statut : ${commande.statut || '-'}`, 14, 74);
  if (commande.montant_total) {
    doc.text(`Montant total : ${formatMontant(commande.montant_total)}`, 14, 82);
  }

  // Lignes produits
  if (commande.lignes?.length) {
    const y = commande.montant_total ? 92 : 84;
    doc.setFontSize(13);
    doc.setFont('helvetica', 'bold');
    doc.text('Produits commandés', 14, y);

    autoTable(doc, {
      startY: y + 4,
      head: [['Produit', 'Type', 'Qté', 'Prix unitaire', 'Total ligne']],
      body: commande.lignes.map((l) => [
        l.produit?.designation || '-',
        l.produit?.type_produit?.nom || '-',
        l.quantite,
        formatMontant(l.prix_unitaire),
        formatMontant(l.total_ligne),
      ]),
      headStyles: { fillColor: [99, 102, 241] },
      styles: { fontSize: 10 },
      alternateRowStyles: { fillColor: [245, 247, 250] },
    });
  }

  if (commande.remarques) {
    const y = doc.lastAutoTable?.finalY ?? 90;
    doc.setFontSize(10);
    doc.setFont('helvetica', 'italic');
    doc.text(`Remarques : ${commande.remarques}`, 14, y + 10);
  }

  const pageHeight = doc.internal.pageSize.height;
  doc.setFontSize(9);
  doc.setTextColor(150);
  doc.text(
    `Généré le ${new Date().toLocaleDateString('fr-FR')} par GestAchats`,
    14,
    pageHeight - 10
  );

  doc.save(`Commande_${commande.numero || 'export'}.pdf`);
}

/**
 * Exporte la liste des commandes en PDF.
 */
export function exporterListeCommandesPDF(commandes) {
  const doc = new jsPDF();

  doc.setFillColor(99, 102, 241);
  doc.rect(0, 0, 210, 28, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text('GestAchats — Liste des Commandes', 14, 18);

  doc.setTextColor(0, 0, 0);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(`Exporté le : ${new Date().toLocaleDateString('fr-FR')}`, 14, 36);

  autoTable(doc, {
    startY: 42,
    head: [['Numéro', 'Fournisseur', 'Date', 'Livraison prévue', 'Montant', 'Statut']],
    body: commandes.map((c) => [
      c.numero || '-',
      c.fournisseur?.nom || '-',
      formatDate(c.date_commande),
      formatDate(c.date_livraison_prevue),
      formatMontant(c.montant_total),
      c.statut || '-',
    ]),
    headStyles: { fillColor: [99, 102, 241] },
    styles: { fontSize: 9 },
    alternateRowStyles: { fillColor: [245, 247, 250] },
  });

  const pageHeight = doc.internal.pageSize.height;
  doc.setFontSize(9);
  doc.setTextColor(150);
  doc.text(
    `Total : ${commandes.length} commande(s) — GestAchats`,
    14,
    pageHeight - 10
  );

  doc.save(`Commandes_${new Date().toISOString().slice(0, 10)}.pdf`);
}
