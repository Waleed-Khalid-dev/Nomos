"""Safe deterministic condition DSL parser and evaluator for nomos.yaml rules.

Zero eval()/exec() usage. Supports:
  - always / never
  - args.<dotted_key> <op> <literal>
  - Operators: endswith, not_endswith, startswith, not_startswith,
               contains, not_contains, regex, in, not_in, ==, !=, >, <, >=, <=
  - Compound clauses joined by `and` / `or` (`and` binds tighter than `or`).
"""

from __future__ import annotations

import ast
import re
from dataclasses import dataclass
from typing import Any

SUPPORTED_OPS = (
    "not_endswith",
    "endswith",
    "not_startswith",
    "startswith",
    "not_contains",
    "contains",
    "not_in",
    "in",
    "regex",
    "==",
    "!=",
    ">=",
    "<=",
    ">",
    "<",
)

_CLAUSE_PATTERN = re.compile(
    r"^(args(?:\.[A-Za-z_][A-Za-z0-9_]*)+|tool)\s+"
    r"(not_endswith|endswith|not_startswith|startswith|not_contains|contains|not_in|in|regex|==|!=|>=|<=|>|<)\s+"
    r"(.+)$"
)

_ALLOWED_PRIMITIVES = (str, int, float, bool, type(None))


class ConditionSyntaxError(ValueError):
    """Raised when a nomos.yaml rule condition is syntactically invalid or unsafe."""


@dataclass(frozen=True)
class AtomicCondition:
    kind: str  # "always" | "never" | "comparison"
    lhs_path: tuple[str, ...] = ()
    operator: str = ""
    rhs_value: Any = None


def _split_top_level(expr: str, keyword: str) -> list[str]:
    """Split expression on whitespace-delimited keyword outside quotes/brackets."""
    parts: list[str] = []
    buf: list[str] = []
    in_quote: str | None = None
    bracket_depth = 0
    escaped = False
    n = len(expr)
    kw_len = len(keyword)
    i = 0

    while i < n:
        ch = expr[i]
        if escaped:
            buf.append(ch)
            escaped = False
            i += 1
            continue
        if in_quote:
            buf.append(ch)
            if ch == "\\":
                escaped = True
            elif ch == in_quote:
                in_quote = None
            i += 1
            continue
        if ch in ("'", '"'):
            in_quote = ch
            buf.append(ch)
            i += 1
            continue
        if ch in ("[", "("):
            bracket_depth += 1
            buf.append(ch)
            i += 1
            continue
        if ch in ("]", ")"):
            bracket_depth -= 1
            if bracket_depth < 0:
                raise ConditionSyntaxError(f"Unbalanced closing bracket in condition: {expr!r}")
            buf.append(ch)
            i += 1
            continue

        if bracket_depth == 0 and expr[i : i + kw_len] == keyword:
            prev_ok = i > 0 and expr[i - 1].isspace()
            next_idx = i + kw_len
            next_ok = next_idx < n and expr[next_idx].isspace()
            if prev_ok and next_ok:
                parts.append("".join(buf).strip())
                buf = []
                i += kw_len
                continue

        buf.append(ch)
        i += 1

    if in_quote is not None:
        raise ConditionSyntaxError(f"Unterminated string literal in condition: {expr!r}")
    if bracket_depth != 0:
        raise ConditionSyntaxError(f"Unbalanced brackets in condition: {expr!r}")

    tail = "".join(buf).strip()
    if tail or parts:
        parts.append(tail)
    return parts


def _parse_safe_literal(raw_rhs: str, operator: str) -> Any:
    try:
        value = ast.literal_eval(raw_rhs)
    except Exception as exc:
        raise ConditionSyntaxError(
            f"Unsafe or invalid literal RHS {raw_rhs!r} for operator '{operator}'"
        ) from exc

    if operator in ("in", "not_in"):
        if not isinstance(value, (list, tuple, set)):
            raise ConditionSyntaxError(
                f"Operator '{operator}' requires a list/tuple literal, got {type(value).__name__}"
            )
        for item in value:
            if not isinstance(item, _ALLOWED_PRIMITIVES):
                raise ConditionSyntaxError("List elements must be primitive literals")
        return list(value)

    if not isinstance(value, _ALLOWED_PRIMITIVES):
        raise ConditionSyntaxError(
            f"Operator '{operator}' requires a primitive literal, got {type(value).__name__}"
        )

    if operator == "regex":
        if not isinstance(value, str):
            raise ConditionSyntaxError("Operator 'regex' requires a string pattern")
        try:
            re.compile(value)
        except re.error as exc:
            raise ConditionSyntaxError(f"Invalid regex pattern {value!r}: {exc}") from exc

    if operator in (
        "endswith",
        "not_endswith",
        "startswith",
        "not_startswith",
        "contains",
        "not_contains",
    ) and not isinstance(value, str):
        raise ConditionSyntaxError(f"Operator '{operator}' requires a string literal")

    if operator in (">", "<", ">=", "<=") and not isinstance(value, (int, float)):
        raise ConditionSyntaxError(f"Numeric operator '{operator}' requires a number literal")

    return value


def _parse_atomic(clause: str) -> AtomicCondition:
    stripped = clause.strip()
    if not stripped:
        raise ConditionSyntaxError("Empty condition clause")
    lower = stripped.lower()
    if lower == "always":
        return AtomicCondition(kind="always")
    if lower == "never":
        return AtomicCondition(kind="never")

    match = _CLAUSE_PATTERN.match(stripped)
    if not match:
        raise ConditionSyntaxError(
            f"Invalid condition clause: {clause!r}. Expected 'always', 'never', or 'args.<key> <op> <literal>'."
        )
    lhs_raw, op, rhs_raw = match.group(1), match.group(2), match.group(3).strip()
    rhs_value = _parse_safe_literal(rhs_raw, op)
    lhs_path = tuple(lhs_raw.split("."))
    return AtomicCondition(kind="comparison", lhs_path=lhs_path, operator=op, rhs_value=rhs_value)


def compile_condition(expr: str) -> list[list[AtomicCondition]]:
    """Compile a condition string into Disjunctive Normal Form (list of AND-groups joined by OR)."""
    if not isinstance(expr, str) or not expr.strip():
        raise ConditionSyntaxError("Condition must be a non-empty string")

    or_groups = _split_top_level(expr.strip(), "or")
    if any(not g for g in or_groups):
        raise ConditionSyntaxError(f"Empty operand around 'or' in condition: {expr!r}")

    compiled: list[list[AtomicCondition]] = []
    for group in or_groups:
        and_clauses = _split_top_level(group, "and")
        if any(not c for c in and_clauses):
            raise ConditionSyntaxError(f"Empty operand around 'and' in condition: {expr!r}")
        compiled.append([_parse_atomic(c) for c in and_clauses])
    return compiled


def validate_condition(expr: str) -> None:
    """Validate condition syntax and safety without evaluating it."""
    compile_condition(expr)


def _resolve_lhs(path: tuple[str, ...], context: dict[str, Any]) -> Any:
    current: Any = context
    for segment in path:
        if isinstance(current, dict) and segment in current:
            current = current[segment]
        else:
            return None
    return current


def _eval_atomic(atom: AtomicCondition, context: dict[str, Any]) -> bool:
    if atom.kind == "always":
        return True
    if atom.kind == "never":
        return False

    lhs = _resolve_lhs(atom.lhs_path, context)
    op = atom.operator
    rhs = atom.rhs_value

    if op == "==":
        return lhs == rhs
    if op == "!=":
        return lhs != rhs
    if op == "in":
        return lhs in rhs
    if op == "not_in":
        return lhs not in rhs

    if op in ("endswith", "not_endswith", "startswith", "not_startswith", "contains", "not_contains", "regex"):
        lhs_str = "" if lhs is None else str(lhs)
        if op == "endswith":
            return lhs_str.lower().endswith(rhs.lower())
        if op == "not_endswith":
            return not lhs_str.lower().endswith(rhs.lower())
        if op == "startswith":
            return lhs_str.lower().startswith(rhs.lower())
        if op == "not_startswith":
            return not lhs_str.lower().startswith(rhs.lower())
        if op == "contains":
            return rhs.lower() in lhs_str.lower()
        if op == "not_contains":
            return rhs.lower() not in lhs_str.lower()
        if op == "regex":
            return re.search(rhs, lhs_str, flags=re.IGNORECASE) is not None

    if op in (">", "<", ">=", "<="):
        if lhs is None:
            return False
        try:
            lhs_num = float(lhs)
            rhs_num = float(rhs)
        except (TypeError, ValueError):
            return False
        if op == ">":
            return lhs_num > rhs_num
        if op == "<":
            return lhs_num < rhs_num
        if op == ">=":
            return lhs_num >= rhs_num
        if op == "<=":
            return lhs_num <= rhs_num

    return False


def evaluate_condition(expr: str, context: dict[str, Any]) -> bool:
    """Safely evaluate a nomos.yaml rule condition against a tool-call context."""
    compiled = compile_condition(expr)
    for and_group in compiled:
        if all(_eval_atomic(atom, context) for atom in and_group):
            return True
    return False
