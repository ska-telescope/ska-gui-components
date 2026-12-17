# /// script
# requires-python = ">=3.11"
# dependencies = []  # ska-db-oda comes from scripts/pdm/pdm-requirement.txt
#
# [[tool.uv.index]]
# name = "ska-nexus"
# url = "https://artefact.skao.int/repository/pypi-all/simple/"
# ///
"""Write a models-only OpenAPI document for the PDM entities the oso/ components use.

Run via `make models`, which installs the ska-db-oda in pdm-requirement.txt (the PDM
ships in it). That version must match the deployed services; change it there and
regenerate.

Usage: uv run --with-requirements scripts/pdm/pdm-requirement.txt --script scripts/pdm/dump_pdm_schema.py OUTPUT_JSON
"""

import json
import sys
import warnings
from importlib.metadata import distribution
from typing import Any

from pydantic.json_schema import models_json_schema
from ska_oso_pdm import OSOExecutionBlock, SBDefinition, SBInstance

MODELS = (SBDefinition, SBInstance, OSOExecutionBlock)


def _is_plain_string(member: Any) -> bool:
    return isinstance(member, dict) and member.get("type") == "string" and set(member) <= {"type", "format"}


def _tidy(node: Any) -> Any:
    """Adjust the schema where the generator's types would otherwise be wrong.

    - TimedeltaMs fields are described as numbers, as they are on the wire. The
      PDM serialises them as numbers of milliseconds, but their schema is
      pydantic's timedelta schema (an ISO 8601 duration string). Same fix as
      odt-ui's generate_api_client.sh; drop it once the PDM gives TimedeltaMs a
      matching JSON schema.
    - An anyOf of plain strings (the skuid IDs and refs: short or long format) is
      collapsed to one string. The generator renders such unions as empty interfaces.
    """
    if isinstance(node, list):
        return [_tidy(item) for item in node]
    if not isinstance(node, dict):
        return node
    node = {key: _tidy(value) for key, value in node.items()}
    if node.get("type") == "string" and node.get("format") == "duration":
        node = {k: v for k, v in node.items() if k not in ("format", "gt")}
        node.update(type="number", exclusiveMinimum=0)
    members = node.get("anyOf")
    if isinstance(members, list):
        strings = [m for m in members if _is_plain_string(m)]
        others = [m for m in members if not _is_plain_string(m)]
        if len(strings) > 1 and all(m == {"type": "null"} for m in others):
            node["anyOf"] = [{"type": "string"}, *others]
            if len(node["anyOf"]) == 1:
                del node["anyOf"]
                node["type"] = "string"
    return node


def pdm_version() -> str:
    """The installed ska-db-oda version, plus the commit when installed from git (unreleased)."""
    dist = distribution("ska-db-oda")
    direct_url = json.loads(dist.read_text("direct_url.json") or "{}")
    commit = direct_url.get("vcs_info", {}).get("commit_id")
    return f"{dist.version}+{commit[:8]}" if commit else dist.version


def main(output_path: str) -> None:
    # Validation mode, not serialization: PdmObject has a wrap model_serializer,
    # so pydantic can't infer a serialization schema and gives a bare object.
    # Validation mode matches the serialised JSON closely enough: fields with
    # defaults are optional, as the serialiser drops default empties.
    with warnings.catch_warnings():
        # Quantity defaults (e.g. "0.0 s") aren't JSON serialisable; pydantic
        # leaves them out of the schema, which is fine for types
        warnings.simplefilter("ignore")
        _, schema = models_json_schema(
            [(model, "validation") for model in MODELS],
            ref_template="#/components/schemas/{model}",
        )
    spec = {
        "openapi": "3.1.0",
        "info": {"title": "ska-oso-pdm", "version": pdm_version()},
        "paths": {},
        "components": {"schemas": _tidy(schema["$defs"])},
    }
    with open(output_path, "w", encoding="utf-8") as f:
        json.dump(spec, f, indent=2)
        f.write("\n")


if __name__ == "__main__":
    main(sys.argv[1])
