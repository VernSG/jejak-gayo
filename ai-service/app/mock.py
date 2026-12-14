import json
from pathlib import Path
from .schemas import PlotItem, VerifyFeatures, VerifyResult, VerifyThumbs


def run_mock_verify(
    plots: list[PlotItem], fixtures_path: Path
) -> tuple[str, list[VerifyResult]]:
    """
    K-07 & K-08: Membaca shared/fixtures/demo_results.json berdasarkan geom_hash.
    Geometri tak dikenal -> error='NO_DATA_YEAR' (bukan hasil acak).
    """
    if not fixtures_path.exists():
        return "mock_missing", [
            VerifyResult(
                plot_id=p.plot_id,
                geom_hash=p.geom_hash,
                data_source="MOCK",
                error="NO_DATA_YEAR",
                latency_ms=2,
            )
            for p in plots
        ]

    data = json.loads(fixtures_path.read_text(encoding="utf-8"))
    model_version = data.get("model_version", "mock_simulasi_v1.1")
    by_hash = data.get("by_geom_hash", {})

    results: list[VerifyResult] = []
    for p in plots:
        entry = by_hash.get(p.geom_hash)
        if not entry:
            results.append(
                VerifyResult(
                    plot_id=p.plot_id,
                    geom_hash=p.geom_hash,
                    data_source="MOCK",
                    error="NO_DATA_YEAR",
                    latency_ms=3,
                )
            )
            continue

        feats = entry.get("features") or {}
        thumbs = entry.get("thumbs") or {}
        results.append(
            VerifyResult(
                plot_id=p.plot_id,
                geom_hash=p.geom_hash,
                data_source="MOCK",
                class_pred=entry.get("class_pred"),
                probs=entry.get("probs"),
                confidence=entry.get("confidence"),
                features=VerifyFeatures(
                    cos_sim=feats.get("cos_sim"),
                    euclid_dist=feats.get("euclid_dist"),
                    coffee_p_base=feats.get("coffee_p_base"),
                    coffee_p_cur=feats.get("coffee_p_cur"),
                ),
                thumbs=VerifyThumbs(
                    base_key=thumbs.get("base_key"),
                    cur_key=thumbs.get("cur_key"),
                    bbox=thumbs.get("bbox"),
                ),
                latency_ms=10,
                error=None,
            )
        )

    return model_version, results
