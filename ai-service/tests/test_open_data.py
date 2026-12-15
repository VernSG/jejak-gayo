"""Sumber data terbuka (ADR-021): AlphaEarth COG dan Sentinel-2 tanpa Service Account."""
import io

import numpy as np
import pytest
from PIL import Image

rasterio = pytest.importorskip("rasterio")
from rasterio.transform import Affine  # noqa: E402
from rasterio.warp import transform  # noqa: E402

from app import open_data  # noqa: E402

WEST, SOUTH, SIZE = 260000.0, 505000.0, 2048


def write_tile(path, west, fill):
    """Seperti berkas asli: int8, 64 band, baris 0 di selatan (e positif)."""
    with rasterio.open(
        path, "w", driver="GTiff", width=SIZE, height=SIZE, count=64, dtype="int8", crs="EPSG:32647",
        transform=Affine(10, 0, west, 0, 10, SOUTH), nodata=-128, tiled=True, compress="deflate",
    ) as dst:
        for b in range(1, 65):
            dst.write(fill(b), b)


@pytest.fixture
def tiles(tmp_path, monkeypatch):
    def north_south(b):
        a = np.full((SIZE, SIZE), b, dtype="int8")
        a[SIZE // 2 :] = -b  # paruh utara negatif
        return a

    write_tile(tmp_path / "barat.tif", WEST, north_south)
    write_tile(tmp_path / "timur.tif", WEST + SIZE * 10, lambda b: np.full((SIZE, SIZE), -128, "int8"))
    index = [
        {"year": y, "west": WEST + i * SIZE * 10, "south": SOUTH, "size": SIZE, "url": str(tmp_path / n)}
        for y in (2020, 2025)
        for i, n in enumerate(("barat.tif", "timur.tif"))
    ]
    monkeypatch.setattr(open_data, "load_tiles", lambda: index)


def point(x, y, pid="p"):
    (lon,), (lat,) = transform("EPSG:32647", "EPSG:4326", [x], [y])
    return {"plot_id": pid, "input_mode": "POINT", "buffer_m": 30.0,
            "geometry": {"type": "Point", "coordinates": [lon, lat]}}


def test_nilai_didekuantisasi_dan_arah_utara_selatan_benar(tiles):
    out = open_data.extract_features_open(
        [point(WEST + 5000, SOUTH + 2000, "selatan"), point(WEST + 5000, SOUTH + 18000, "utara")], 2020, 2025, 2024
    )
    want = (10 / 127.5) ** 2
    assert out["selatan"]["e_base_09"] == pytest.approx(want, rel=1e-5)
    assert out["utara"]["e_cur_09"] == pytest.approx(-want, rel=1e-5)
    assert out["selatan"]["coffee_p_base"] is None


def test_kebun_di_luar_petak_atau_tanpa_data_tidak_diberi_nilai(tiles):
    out = open_data.extract_features_open(
        [point(WEST - 90000, SOUTH, "luar"), point(WEST + SIZE * 10 + 5000, SOUTH + 5000, "nodata")], 2020, 2025, 2024
    )
    assert out["luar"].get("e_base_00") is None
    assert out["nodata"].get("e_base_00") is None


def test_piksel_mengikuti_radius_titik():
    n = len(open_data.plot_pixels(point(265005, 506005)))
    assert 25 <= n <= 32  # luas lingkaran 30 m sekitar 28 piksel


def test_komposit_mengabaikan_awan_dan_menghasilkan_png():
    clear = np.full((3, 4, 4), 100.0)
    cloud = np.full((3, 4, 4), np.nan)
    png = open_data.composite_png([clear, cloud, clear], 256)
    img = Image.open(io.BytesIO(png))
    assert img.size == (256, 256)
    assert len(set(img.getdata())) == 1


def test_komposit_tanpa_citra_bersih_gagal():
    with pytest.raises(ValueError):
        open_data.composite_png([np.full((3, 4, 4), np.nan)], 256)


def test_komposit_dengan_banyak_lubang_awan_ditolak():
    scene = np.full((3, 10, 10), 100.0)
    scene[:, :2, :] = np.nan  # 20% tanpa piksel bersih
    with pytest.raises(ValueError, match="NO_CLEAR_IMAGE"):
        open_data.composite_png([scene], 256)
