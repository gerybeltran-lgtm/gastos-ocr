"""Pure accounting rules, kept separate so they can be tested without services."""

import re
from decimal import Decimal, InvalidOperation, ROUND_HALF_UP

from fastapi import HTTPException


VALID_ORIGINS = {"Caja Principal", "Casa Comercial", "Cuentas por Recuperar", "Fondos Mixtos"}
VALID_STATUSES = {"Pendiente", "Pendiente de Revisión", "Aprobado", "Rechazado", "Anulado", "Anulada"}
INACTIVE_STATUSES = {"rechazado", "rechazada", "anulado", "anulada"}
MONEY_QUANTUM = Decimal("0.01")


def normalize_rut(rut: str | None) -> str:
    if not rut:
        return ""
    return re.sub(r"[^0-9kK]", "", str(rut)).upper()


def normalize_doc_number(doc: str | None) -> str:
    if not doc:
        return ""
    return re.sub(r"\s+", "", str(doc)).lstrip("0").upper()


def is_duplicate_document(existing_rows: list[dict], rut_proveedor: str | None, doc_number: str | None,
                          tipo_transaccion: str | None, exclude_id: str | None = None) -> dict | None:
    """Return the first active matching row if (normalized RUT + normalized doc number + tipo) already exists."""
    if tipo_transaccion not in {"Factura", "Boleta", "Nota de Crédito"}:
        return None
    norm_rut = normalize_rut(rut_proveedor)
    norm_doc = normalize_doc_number(doc_number)
    if not norm_rut or not norm_doc:
        return None

    for row in existing_rows:
        if exclude_id and str(row.get("id") or "") == str(exclude_id):
            continue
        estado = str(row.get("estado") or "").strip().lower()
        if estado in INACTIVE_STATUSES:
            continue
        if (row.get("tipo_transaccion") or "") != tipo_transaccion:
            continue
        if normalize_rut(row.get("rut_proveedor")) == norm_rut and normalize_doc_number(row.get("factura_asociada")) == norm_doc:
            return row
    return None


def money(value: object, field: str = "monto") -> Decimal:
    try:
        result = Decimal(str(value)).quantize(MONEY_QUANTUM, rounding=ROUND_HALF_UP)
    except (InvalidOperation, ValueError, TypeError) as exc:
        raise HTTPException(status_code=422, detail=f"{field} inválido") from exc
    if not result.is_finite() or result < 0:
        raise HTTPException(status_code=422, detail=f"{field} debe ser un número no negativo")
    return result


def calculate_vat(total: Decimal, transaction_type: str | None) -> Decimal:
    if transaction_type not in {"Factura", "Nota de Crédito"}:
        return Decimal("0.00")
    return (total * Decimal(19) / Decimal(119)).quantize(Decimal("1"), rounding=ROUND_HALF_UP)


def normalize_ledger(total_value: object, origin: str | None, transaction_type: str | None,
                     cash_value: object = 0, credit_value: object = 0) -> tuple[str, Decimal, Decimal, Decimal]:
    total = money(total_value, "monto_total")
    final_origin = origin or "Caja Principal"
    if final_origin not in VALID_ORIGINS:
        raise HTTPException(status_code=422, detail="origen_fondos inválido")

    # Caja 3 (Por Recuperar por Liquidación) no debe descontarse de Caja Principal (evita doble conteo)
    if transaction_type in {"Sin Respaldo", "Gasto Sin Respaldo"} or final_origin == "Cuentas por Recuperar":
        return "Cuentas por Recuperar", Decimal("0.00"), Decimal("0.00"), total
    if final_origin == "Casa Comercial":
        return final_origin, Decimal("0.00"), total, total
    if final_origin == "Fondos Mixtos":
        cash = money(cash_value, "monto_caja")
        credit = money(credit_value, "monto_nc")
        if cash + credit != total:
            raise HTTPException(status_code=422, detail="Monto Caja + Monto NC debe coincidir exactamente con Monto Total")
        return final_origin, cash, credit, total
    return "Caja Principal", total, Decimal("0.00"), total


def as_db_number(value: Decimal) -> int | float:
    return int(value) if value == value.to_integral_value() else float(value)
