"""Drop-in Python SDK middleware: @nomos.protect decorator & LLM provider tool hooks."""

from __future__ import annotations

import functools
import inspect
import json
from pathlib import Path
from typing import Any, Callable, TypeVar

from nomos.firewall.engine import NomosBlockedError, NomosFirewall
from nomos.firewall.tool_guard import SessionContext
from nomos.models import FirewallDecision, NomosPolicy

F = TypeVar("F", bound=Callable[..., Any])


def _resolve_firewall(policy: str | Path | NomosPolicy | NomosFirewall | None) -> NomosFirewall:
    if isinstance(policy, NomosFirewall):
        return policy
    if isinstance(policy, NomosPolicy):
        return NomosFirewall(policy=policy)
    if policy is None:
        return NomosFirewall.from_default()
    path = Path(policy)
    if path.exists():
        return NomosFirewall.from_file(path)
    return NomosFirewall.from_default()


def _extract_prompt(args: tuple[Any, ...], kwargs: dict[str, Any]) -> str | None:
    if "prompt" in kwargs and isinstance(kwargs["prompt"], str):
        return kwargs["prompt"]
    if "message" in kwargs and isinstance(kwargs["message"], str):
        return kwargs["message"]
    for arg in args:
        if isinstance(arg, str):
            return arg
    return None


def protect(
    policy: str | Path | NomosPolicy | NomosFirewall | None = "nomos.yaml",
    *,
    raise_on_block: bool = False,
) -> Callable[[F], F]:
    """Drop-in decorator protecting sync/async AI agent functions with all 3 Nomos layers.

    Usage:
        @nomos.protect("nomos.yaml")
        def support_agent(prompt: str, firewall: NomosFirewall | None = None) -> str:
            ...
    """
    fw = _resolve_firewall(policy)

    def decorator(func: F) -> F:
        sig = inspect.signature(func)
        accepts_fw = "firewall" in sig.parameters
        accepts_session = "session" in sig.parameters

        if inspect.iscoroutinefunction(func):

            @functools.wraps(func)
            async def async_wrapper(*args: Any, **kwargs: Any) -> Any:
                session = kwargs.get("session") or fw.new_session()
                prompt = _extract_prompt(args, kwargs)
                if prompt is not None:
                    in_dec = fw.inspect_input(prompt)
                    if not in_dec.allowed:
                        if raise_on_block:
                            raise NomosBlockedError(in_dec)
                        return f"[NOMOS BLOCKED:{in_dec.triggered_rule}] {in_dec.reason}"

                call_kwargs = dict(kwargs)
                if accepts_fw and "firewall" not in call_kwargs:
                    call_kwargs["firewall"] = fw
                if accepts_session and "session" not in call_kwargs:
                    call_kwargs["session"] = session

                try:
                    output = await func(*args, **call_kwargs)
                except NomosBlockedError as exc:
                    if raise_on_block:
                        raise
                    return f"[NOMOS BLOCKED:{exc.decision.triggered_rule}] {exc.decision.reason}"

                if isinstance(output, str):
                    out_dec = fw.inspect_output(output)
                    if not out_dec.allowed:
                        if raise_on_block:
                            raise NomosBlockedError(out_dec)
                        return out_dec.redacted_output or f"[NOMOS BLOCKED:{out_dec.triggered_rule}]"
                return output

            async_wrapper.nomos_firewall = fw  # type: ignore[attr-defined]
            return async_wrapper  # type: ignore[return-value]

        @functools.wraps(func)
        def sync_wrapper(*args: Any, **kwargs: Any) -> Any:
            session = kwargs.get("session") or fw.new_session()
            prompt = _extract_prompt(args, kwargs)
            if prompt is not None:
                in_dec = fw.inspect_input(prompt)
                if not in_dec.allowed:
                    if raise_on_block:
                        raise NomosBlockedError(in_dec)
                    return f"[NOMOS BLOCKED:{in_dec.triggered_rule}] {in_dec.reason}"

            call_kwargs = dict(kwargs)
            if accepts_fw and "firewall" not in call_kwargs:
                call_kwargs["firewall"] = fw
            if accepts_session and "session" not in call_kwargs:
                call_kwargs["session"] = session

            try:
                output = func(*args, **call_kwargs)
            except NomosBlockedError as exc:
                if raise_on_block:
                    raise
                return f"[NOMOS BLOCKED:{exc.decision.triggered_rule}] {exc.decision.reason}"

            if isinstance(output, str):
                out_dec = fw.inspect_output(output)
                if not out_dec.allowed:
                    if raise_on_block:
                        raise NomosBlockedError(out_dec)
                    return out_dec.redacted_output or f"[NOMOS BLOCKED:{out_dec.triggered_rule}]"
            return output

        sync_wrapper.nomos_firewall = fw  # type: ignore[attr-defined]
        return sync_wrapper  # type: ignore[return-value]

    return decorator


def inspect_openai_tool_call(
    firewall: NomosFirewall,
    tool_call: dict[str, Any],
    session: SessionContext | None = None,
) -> FirewallDecision:
    """Inspect an OpenAI-compatible `tool_calls` entry before dispatching."""
    fn_block = tool_call.get("function", {})
    tool_name = fn_block.get("name", "")
    raw_args = fn_block.get("arguments", "{}")
    if isinstance(raw_args, str):
        try:
            tool_args = json.loads(raw_args)
        except json.JSONDecodeError:
            tool_args = {"raw": raw_args}
    elif isinstance(raw_args, dict):
        tool_args = raw_args
    else:
        tool_args = {}
    return firewall.inspect_tool_call(tool_name, tool_args, session=session)


def inspect_bedrock_tool_use(
    firewall: NomosFirewall,
    tool_use_block: dict[str, Any],
    session: SessionContext | None = None,
) -> FirewallDecision:
    """Inspect an Amazon Bedrock Converse `toolUse` content block before dispatching."""
    tool_name = tool_use_block.get("name", "")
    tool_args = tool_use_block.get("input", {})
    if not isinstance(tool_args, dict):
        tool_args = {}
    return firewall.inspect_tool_call(tool_name, tool_args, session=session)
