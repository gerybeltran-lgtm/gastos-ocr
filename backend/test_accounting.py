import unittest
from decimal import Decimal

from fastapi import HTTPException

from accounting import calculate_vat, is_duplicate_document, normalize_ledger


class AccountingRulesTests(unittest.TestCase):
    def test_invoice_vat_uses_chilean_gross_formula(self):
        self.assertEqual(calculate_vat(Decimal("11900"), "Factura"), Decimal("1900"))

    def test_receipt_has_no_recoverable_vat(self):
        self.assertEqual(calculate_vat(Decimal("11900"), "Boleta"), Decimal("0.00"))

    def test_mixed_funds_must_balance_exactly(self):
        origin, cash, credit, total = normalize_ledger(10000, "Fondos Mixtos", "Factura", 7500, 2500)
        self.assertEqual((origin, cash, credit, total), (
            "Fondos Mixtos", Decimal("7500.00"), Decimal("2500.00"), Decimal("10000.00")
        ))

    def test_mixed_funds_reject_imbalance(self):
        with self.assertRaises(HTTPException):
            normalize_ledger(10000, "Fondos Mixtos", "Factura", 7500, 2499)

    def test_negative_amount_is_rejected(self):
        with self.assertRaises(HTTPException):
            normalize_ledger(-1, "Caja Principal", "Boleta")

    def test_sin_respaldo_does_not_deduct_caja_principal(self):
        origin, cash, credit, total = normalize_ledger(50000, "Caja Principal", "Sin Respaldo")
        self.assertEqual((origin, cash, credit, total), (
            "Cuentas por Recuperar", Decimal("0.00"), Decimal("0.00"), Decimal("50000.00")
        ))

    def test_duplicate_document_detection_normalizes_rut_and_doc(self):
        existing = [
            {"id": "1", "rut_proveedor": "89.396.900-4", "factura_asociada": "1509270", "tipo_transaccion": "Factura", "estado": "Aprobado"},
            {"id": "2", "rut_proveedor": "76.403.207-1", "factura_asociada": "999", "tipo_transaccion": "Factura", "estado": "Rechazado"},
        ]
        # Same invoice with different RUT formatting must be flagged
        dup = is_duplicate_document(existing, "89396900-4", "01509270", "Factura")
        self.assertIsNotNone(dup)
        self.assertEqual(dup["id"], "1")
        # Rejected invoice does NOT block re-submission
        self.assertIsNone(is_duplicate_document(existing, "76.403.207-1", "999", "Factura"))
        # Editing same ID does NOT self-collide
        self.assertIsNone(is_duplicate_document(existing, "89.396.900-4", "1509270", "Factura", exclude_id="1"))


if __name__ == "__main__":
    unittest.main()
