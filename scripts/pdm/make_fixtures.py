# /// script
# requires-python = ">=3.11"
# dependencies = []  # ska-db-oda comes from scripts/pdm/pdm-requirement.txt
#
# [[tool.uv.index]]
# name = "ska-nexus"
# url = "https://artefact.skao.int/repository/pypi-all/simple/"
# ///
"""Make the test fixtures for the oso/ components.

Written here so they're easy to review, then loaded through the PDM in
pdm-requirement.txt and dumped as the services return them (FastAPI:
model_dump(mode="json")), so the tests see real service JSON.

SBDs (sbd/fixtures):
- mid_multiscan: 3 scans, each with its own target, CSP setup and duration (1 and 2 spws, mixed units)
- low_single_beam: 1 subarray beam, 3 scans, each with its own target, CSP setup and duration
- low_multi_beam: 2 subarray beams x 2 scans

Frequencies follow the design canvas where they're realistic. Expected summary
values are in the comments; the tests check them.

Execution blocks (eb/fixtures):
- eb_low_complete: a successful run of low_single_beam's first two scans, incl. an OTHER command
- eb_mid_failed: a run of mid_multiscan that fails to configure (state transition error),
  then an Abort with no response

SB instances (sbi/fixtures), the runs that made those EBs (no eb_ref: it is
never populated and is being removed; the EB's sbi_ref links them):
- sbi_mid_git: script from git (repo, commit, created environment), with runtime arguments
- sbi_low_filesystem: script from the filesystem: no repo or commit, existing environment

Usage (or `make pdm-fixtures`):
  uv run --with-requirements scripts/pdm/pdm-requirement.txt --script scripts/pdm/make_fixtures.py src/oso
"""

import json
import sys
from pathlib import Path

from ska_oso_pdm import OSOExecutionBlock, SBDefinition, SBInstance

LOW_CHANNEL_HZ = 781_250


def target(target_id: str, name: str, ra: str, dec: str, pst: int = 0, pss: int = 0) -> dict:
    """An ICRS target, with `pst` / `pss` tied-array beams at the target position."""

    def beams(prefix: str, count: int) -> list[dict]:
        return [
            {
                "beam_id": i,
                "beam_name": f"{name} {prefix}{i}",
                "beam_coordinate": {"kind": "icrs", "ra_str": ra, "dec_str": dec},
            }
            for i in range(1, count + 1)
        ]

    t = {
        "target_id": target_id,
        "name": name,
        "reference_coordinate": {"kind": "icrs", "ra_str": ra, "dec_str": dec},
    }
    if pst or pss:
        t["tied_array_beams"] = {"pst_beams": beams("PST", pst), "pss_beams": beams("PSS", pss)}
    return t


def scan(scan_id: str, target_ref: str, csp_ref: str, value: float, unit: str) -> dict:
    return {
        "scan_definition_id": scan_id,
        "target_ref": target_ref,
        "csp_configuration_ref": csp_ref,
        "scan_duration": {"value": value, "unit": unit},
    }


def mid_csp(config_id: str, band: str, spws: list[tuple[float, int]]) -> dict:
    """spws: (centre frequency Hz, number of channels); channel width 13440 Hz."""
    return {
        "config_id": config_id,
        "name": config_id,
        "midcbf": {
            "frequency_band": band,
            "subbands": [
                {
                    "correlation_spws": [
                        {
                            "spw_id": i,
                            "zoom_factor": 0,
                            "centre_frequency": centre,
                            "number_of_channels": n,
                            "channel_averaging_factor": 1,
                            "time_integration_factor": 1,
                        }
                        for i, (centre, n) in enumerate(spws, start=1)
                    ]
                }
            ],
        },
    }


def low_csp(config_id: str, spws: list[tuple[int, int]], do_pst: bool = False) -> dict:
    """spws: (start channel, number of channels), as the summary shows them."""
    return {
        "config_id": config_id,
        "name": config_id,
        "lowcbf": {
            "do_pst": do_pst,
            "correlation_spws": [
                {
                    "spw_id": i,
                    "logical_fsp_ids": [0, 1],
                    "zoom_factor": 0,
                    # Inverse of the summary's startCh = trunc(centre / 781250 - n / 2 + 0.5)
                    "centre_frequency": (start + n / 2 - 0.5) * LOW_CHANNEL_HZ,
                    "number_of_channels": n,
                    "integration_time_ms": 849,
                }
                for i, (start, n) in enumerate(spws, start=1)
            ],
        },
    }


APERTURES = [{"station_id": s, "substation_id": 1, "weighting_key": "uniform"} for s in (345, 350, 352, 431)]

HERCULES_A = ("16:51:08.147", "+04:59:33.32")
M83 = ("13:37:00.919", "-29:51:56.74")
J0437 = ("04:37:15.896", "-47:15:09.11")
TUC47 = ("00:24:05.359", "-72:04:53.20")
SGR_A = ("17:45:40.036", "-29:00:28.17")
J0408 = ("04:08:20.378", "-65:45:09.08")


def metadata(version: int, created: str, modified: str, by: str = "Alex Mock") -> dict:
    # Fixed, so the fixtures don't change on every run
    return {
        "version": version,
        "created_by": by,
        "created_on": created,
        "last_modified_by": by,
        "last_modified_on": modified,
        "pdm_version": "30.0.0",
    }


def base(sbd_id: str, name: str, telescope: str) -> dict:
    return {
        "sbd_id": sbd_id,
        "name": name,
        "telescope": telescope,
        "prj_ref": "prj-1jmh0k3vw2ds",
        "ob_ref": "ob-1jmh0k3vw2dt",
        "metadata": metadata(3, "2026-12-07T14:03:16Z", "2026-12-07T15:53:59Z"),
    }


MID_MULTISCAN = base("sbd-1qd1tmmatdep", "Mid multiscan", "ska_mid") | {
    "targets": [
        target("target-hercules-a", "Hercules A", *HERCULES_A),
        target("target-m83", "M83", *M83),
        target("target-j0437", "PSR J0437-4715", *J0437, pst=1),
    ],
    "csp_configurations": [
        # "350.0–550.0 MHz (Band 1)"
        mid_csp("csp-band1-1spw", "1", [(450_007_040.0, 14_880)]),
        # 2 SPWs: 1200.0–1400.0 MHz and 1450.0–1550.0 MHz
        mid_csp("csp-band2-2spws", "2", [(1_300_000_000.0, 14_880), (1_500_000_000.0, 7_440)]),
        # "1325.0–1525.0 MHz (Band 2)"
        mid_csp("csp-band2-1spw", "2", [(1_425_000_000.0, 14_880)]),
    ],
    "dish_allocations": {
        "dish_allocation_id": "dish-allocation-00001",
        "selected_subarray_definition": "AA0.5",
        "dish_ids": ["SKA001", "SKA036", "SKA063", "SKA100"],
        "scan_sequence": [
            scan("scan-1", "target-hercules-a", "csp-band1-1spw", 30, "s"),
            scan("scan-2", "target-m83", "csp-band2-2spws", 10, "min"),
            scan("scan-3", "target-j0437", "csp-band2-1spw", 1.5, "min"),
        ],
    },
}

LOW_SINGLE_BEAM = base("sbd-1qd1tmmatcxy", "Low single beam", "ska_low") | {
    "targets": [
        target("target-47-tuc", "47 Tuc", *TUC47, pst=2),
        target("target-sgr-a", "Sgr A*", *SGR_A),
        target("target-j0408", "PKS J0408-6545", *J0408, pst=1, pss=1),
    ],
    "csp_configurations": [
        # 2 SPWs: "162.5–236.7 MHz (75.0 MHz)", "250.0–260.2 MHz (10.9 MHz)" -> "2 SPWs, 85.9 MHz total"
        low_csp("csp-low-2spws", [(208, 96), (320, 14)], do_pst=True),
        # "112.5–186.7 MHz"
        low_csp("csp-low-1spw", [(144, 96)]),
        # "115.6–189.8 MHz"
        low_csp("csp-low-1spw-b", [(148, 96)], do_pst=True),
    ],
    "mccs_allocation": {
        "mccs_allocation_id": "mccs-allocation-00002",
        "selected_subarray_definition": "AA0.5",
        "subarray_beams": [
            {
                "subarray_beam_id": 1,
                "apertures": APERTURES,
                "scan_sequence": [
                    scan("scan-1", "target-47-tuc", "csp-low-2spws", 10, "min"),
                    scan("scan-2", "target-sgr-a", "csp-low-1spw", 300, "s"),
                    scan("scan-3", "target-j0408", "csp-low-1spw-b", 1, "h"),
                ],
            }
        ],
    },
}

LOW_MULTI_BEAM = base("sbd-1qd1tmmctdd6", "Low multi-beam", "ska_low") | {
    "targets": [
        target("target-sgr-a", "Sgr A*", *SGR_A, pst=1),
        target("target-47-tuc", "47 Tuc", *TUC47, pst=2, pss=3),
    ],
    "csp_configurations": [
        # "115.6–189.8 MHz"
        low_csp("csp-low-1spw", [(148, 96)], do_pst=True),
        # "2 SPWs, 85.9 MHz total"
        low_csp("csp-low-2spws", [(208, 96), (320, 14)], do_pst=True),
    ],
    "mccs_allocation": {
        "mccs_allocation_id": "mccs-allocation-00003",
        "selected_subarray_definition": "AA0.5",
        "subarray_beams": [
            {
                "subarray_beam_id": 1,
                "apertures": APERTURES,
                "scan_sequence": [
                    scan("beam-1-scan-1", "target-sgr-a", "csp-low-1spw", 10, "min"),
                    scan("beam-1-scan-2", "target-47-tuc", "csp-low-2spws", 30, "min"),
                ],
            },
            {
                "subarray_beam_id": 2,
                "apertures": APERTURES,
                "scan_sequence": [
                    scan("beam-2-scan-1", "target-47-tuc", "csp-low-2spws", 10, "min"),
                    scan("beam-2-scan-2", "target-sgr-a", "csp-low-1spw", 30, "min"),
                ],
            },
        ],
    },
}

def at(time: str) -> str:
    return f"2026-12-08T{time}Z"


def message(time: str, text: str, message_type: str = "INFO") -> dict:
    return {"timestamp": at(time), "message": text, "message_type": message_type}


def command(
    command_type: str,
    request: str,
    sent: str,
    received: str | None,
    status: str | None = "OK",
    result: str | None = '[0, "Command completed OK"]',
    error: dict | None = None,
) -> dict:
    return {
        "command": command_type,
        "request": request,
        "status": status,
        "request_sent_at": at(sent),
        "response_received_at": at(received) if received else None,
        "response": {"result": result} if result else None,
        "error": error,
    }


LOW_TMC = "ska_low/tm_subarray_node/1"
LOW_QA = "low-sdp/qametrics/01"
MID_TMC = "ska_mid/tm_subarray_node/1"

EB_LOW_COMPLETE = {
    "eb_id": "eb-1qda0q0mtc3j",
    "telescope": "ska_low",
    "sbd_ref": "sbd-1qd1tmmatcxy",
    "sbd_version": 3,
    "sbi_ref": "sbi-1qda0q0ptd46",
    "metadata": metadata(14, at("10:00:01"), at("10:16:12"), by="oet"),
    "labels": {"campaign": "AA0.5 commissioning"},
    "execution_messages": [
        message("10:00:01", "Created execution block eb-1qda0q0mtc3j"),
        message("10:00:02", "Assigning resources to subarray 1"),
        message("10:00:08", "Scan 1/2: configuring for 47 Tuc"),
        message("10:00:13", "Scan 1/2: observing until ~10:10"),
        message("10:10:14", "Scan 2/2: configuring for Sgr A*"),
        message("10:10:19", "Scan 2/2: observing until ~10:15"),
        message("10:15:20", "Releasing resources from subarray 1"),
        message("10:16:12", "Observation complete"),
    ],
    "request_responses": [
        command("ASSIGN_RESOURCES", f"{LOW_TMC}/AssignResources", "10:00:02", "10:00:07.800"),
        command("OTHER", f"{LOW_QA}/ConfigureMonitor", "10:00:07.900", "10:00:08.300"),
        command("CONFIGURE", f"{LOW_TMC}/Configure", "10:00:08.400", "10:00:12.300"),
        command("SCAN", f"{LOW_TMC}/Scan", "10:00:13", "10:10:13.400"),
        command("CONFIGURE", f"{LOW_TMC}/Configure", "10:10:14", "10:10:18.200"),
        command("SCAN", f"{LOW_TMC}/Scan", "10:10:19", "10:15:19.100"),
        command("END", f"{LOW_TMC}/End", "10:15:19.200", "10:15:20.400"),
        command("RELEASE_RESOURCES", f"{LOW_TMC}/ReleaseAllResources", "10:15:20.500", "10:16:12"),
    ],
}

EB_MID_FAILED = {
    "eb_id": "eb-1qda0q0ptdt9",
    "telescope": "ska_mid",
    "sbd_ref": "sbd-1qd1tmmatdep",
    "sbd_version": 3,
    "sbi_ref": "sbi-1qda0q0ptdzj",
    "metadata": metadata(6, at("11:30:00"), at("11:30:52"), by="oet"),
    "execution_messages": [
        message("11:30:00", "Created execution block eb-1qda0q0ptdt9"),
        message("11:30:01", "Assigning resources to subarray 1"),
        message("11:30:09", "Scan 1/3: configuring for Hercules A"),
        message(
            "11:30:41",
            "Scan 1/3: configure failed: obsState is FAULT, expected READY",
            "ERROR",
        ),
        message(
            "11:30:52",
            "Subarray 1 was left in FAULT and its resources were not released",
            "ERROR",
        ),
    ],
    "request_responses": [
        command("ASSIGN_RESOURCES", f"{MID_TMC}/AssignResources", "11:30:01", "11:30:08.600"),
        command(
            "CONFIGURE",
            f"{MID_TMC}/Configure",
            "11:30:09",
            "11:30:41.200",
            status="ERROR",
            result=None,
            error={
                "detail": "obsState of ska_mid/tm_subarray_node/1 is FAULT, expected READY",
                "stacktrace": (
                    "Traceback (most recent call last):\n"
                    '  File "ska_oso_scripting/core/execution.py", line 214, in execute_command_and_wait_for_transition\n'
                    "    wait_for_value(attribute, expected_state)\n"
                    "ska_oso_scripting.core.execution.ValueTransitionError: obsState is FAULT, expected READY"
                ),
                "transition": {
                    "attribute": "obsState",
                    "expected_state": "READY",
                    "final_state": "FAULT",
                    "lrc_result": '[3, "Configure failed on CSP subarray: FSP 3 unavailable"]',
                },
            },
        ),
        # Sent after the failure, but nothing came back
        command("ABORT", f"{MID_TMC}/Abort", "11:30:42", None, status=None, result=None),
    ],
}

def call(function_name: str, *args: object, **kwargs: object) -> dict:
    return {"function_name": function_name, "function_args": {"args": list(args), "kwargs": kwargs}}


SBI_MID_GIT = {
    "sbi_id": "sbi-1qda0q0ptdzj",
    "telescope": "ska_mid",
    "sbd_ref": "sbd-1qd1tmmatdep",
    "sbd_version": 3,
    "subarray_id": 1,
    "metadata": metadata(3, at("11:29:58"), at("11:30:52"), by="oet"),
    "activities": [
        {
            "activity_ref": "observe",
            "executed_at": at("11:29:58"),
            "runtime_args": [call("init", subarray_id=1), call("main", dry_run=False)],
            "execution_env": {
                "repo": "https://gitlab.com/ska-telescope/oso/ska-oso-scripting.git",
                "path": "scripts/allocate_and_observe_sb.py",
                "commit": "3f9c2a7e1b4d58c06e2f91a7d3b8c4e5f6a70912",
                "created_env": True,
                "oet_version": "10.22.0",
            },
        }
    ],
}

SBI_LOW_FILESYSTEM = {
    "sbi_id": "sbi-1qda0q0ptd46",
    "telescope": "ska_low",
    "sbd_ref": "sbd-1qd1tmmatcxy",
    "sbd_version": 3,
    "subarray_id": 1,
    "metadata": metadata(2, at("10:00:00"), at("10:16:12"), by="oet"),
    "activities": [
        {
            "activity_ref": "observe",
            "executed_at": at("10:00:00"),
            "runtime_args": [call("init", 1), call("main", "sbd-1qd1tmmatcxy", scans=[1, 2], mode=None)],
            "execution_env": {
                "path": "file:///scripts/allocate_and_observe_sb.py",
                "created_env": False,
                "oet_version": "10.22.0",
            },
        }
    ],
}

SBD_FIXTURES = {
    "mid_multiscan": MID_MULTISCAN,
    "low_single_beam": LOW_SINGLE_BEAM,
    "low_multi_beam": LOW_MULTI_BEAM,
}

EB_FIXTURES = {
    "eb_low_complete": EB_LOW_COMPLETE,
    "eb_mid_failed": EB_MID_FAILED,
}


SBI_FIXTURES = {
    "sbi_mid_git": SBI_MID_GIT,
    "sbi_low_filesystem": SBI_LOW_FILESYSTEM,
}


def write(out: Path, model: type, fixtures: dict[str, dict]) -> None:
    out.mkdir(parents=True, exist_ok=True)
    for name, raw in fixtures.items():
        entity = model.model_validate(raw)
        (out / f"{name}.json").write_text(json.dumps(entity.model_dump(mode="json"), indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {len(fixtures)} fixtures to {out}")


def main(oso_dir: str) -> None:
    write(Path(oso_dir) / "sbd" / "fixtures", SBDefinition, SBD_FIXTURES)
    write(Path(oso_dir) / "eb" / "fixtures", OSOExecutionBlock, EB_FIXTURES)
    write(Path(oso_dir) / "sbi" / "fixtures", SBInstance, SBI_FIXTURES)


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(sys.argv[1])
