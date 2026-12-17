# /// script
# requires-python = ">=3.11"
# dependencies = ["ska-db-oda==30.0.0"]
#
# [[tool.uv.index]]
# name = "ska-nexus"
# url = "https://artefact.skao.int/repository/pypi-all/simple/"
# ///
"""Make the SBD test fixtures for the oso/ components.

Three SBDs, written here so they're easy to review, then loaded through the
pinned PDM and dumped as the services return them (FastAPI: model_dump(mode="json")),
so the tests see real service JSON. Keep the PDM version the same as in
dump_pdm_schema.py.

- mid_multiscan: 3 scans, each with its own target, CSP setup and duration (1 and 2 spws, mixed units)
- low_single_beam: 1 subarray beam, 3 scans, each with its own target, CSP setup and duration
- low_multi_beam: 2 subarray beams x 2 scans

Frequencies follow the design canvas where they're realistic. Expected summary
values are in the comments; the tests check them.

Usage: uv run --script scripts/pdm/make_sbd_fixtures.py OUTPUT_DIR
"""

import json
import sys
from pathlib import Path

from ska_oso_pdm import SBDefinition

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


def base(sbd_id: str, name: str, telescope: str) -> dict:
    return {
        "sbd_id": sbd_id,
        "name": name,
        "telescope": telescope,
        # Fixed, so the fixtures don't change on every run
        "metadata": {
            "version": 3,
            "created_by": "Alex Mock",
            "created_on": "2026-12-07T14:03:16Z",
            "last_modified_by": "Alex Mock",
            "last_modified_on": "2026-12-07T15:53:59Z",
            "pdm_version": "30.0.0",
        },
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

FIXTURES = {
    "mid_multiscan": MID_MULTISCAN,
    "low_single_beam": LOW_SINGLE_BEAM,
    "low_multi_beam": LOW_MULTI_BEAM,
}


def main(output_dir: str) -> None:
    out = Path(output_dir)
    out.mkdir(parents=True, exist_ok=True)
    for name, raw in FIXTURES.items():
        sbd = SBDefinition.model_validate(raw)
        (out / f"{name}.json").write_text(json.dumps(sbd.model_dump(mode="json"), indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {len(FIXTURES)} fixtures to {out}")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(sys.argv[1])
