"""
VitaVerse Free Real-World Map + 360° Panorama Explorer Engine
Prioritizes ACTUAL photos from the exact map location:
  1. OpenStreetMap Nominatim (geocoding + Wikipedia tag)
  2. Exact GPS 360° street imagery (Panoramax / KartaView) or matching Wikimedia 360°
  3. Actual location photo (Wikipedia lead image + Wikimedia Commons GPS geosearch within 1.5km)
     wrapped cleanly into a seamless 2:1 VR equirectangular skybox (zero pinching/distortion)
  4. Poly Haven CC0 360° / straight-horizon Pollinations fallback for imaginary/non-map prompts
"""

from datetime import datetime
import hashlib
import io
import os
import re
import tempfile
from typing import Any, Dict, List, Optional, Tuple
from urllib.parse import quote, urljoin

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
import requests
from scipy.io import wavfile

_HDR = {"User-Agent": "VitaVerse-Palliative-VR/1.0 (Academic Research)"}
_POLYHAVEN_CACHE: Optional[Dict[str, Any]] = None

_MOOD_STYLES = {
    "calm_day": "soft natural daylight, serene peaceful atmosphere, gentle warm light",
    "sunset": "golden hour warm sunset glow, tranquil amber sky, soothing evening tones",
    "cozy_indoor": "warm cozy interior lighting, soft wooden textures, calm quiet refuge",
    "night_calm": "serene twilight stars and soft warm lanterns, tranquil night sky",
}

_PREFIX_PATTERNS = (
    r"^i\s+would\s+like\s+to\s+(?:go\s+to|visit|see|watch)\s+",
    r"^i\s+want\s+to\s+(?:go\s+to|visit|see|watch)\s+",
    r"^please\s+(?:take\s+me\s+to|show\s+me|go\s+to|open|visit)\s+",
    r"^(?:take\s+me\s+to|bring\s+me\s+to|fly\s+to|travel\s+to|go\s+to|visit|explore|show\s+me|open|watch|generate|create)\s+",
)

_DOMAIN_EXPANSIONS = {
    "beach": ("beach", "coast", "ocean", "sea", "sunrise", "shore"),
    "sea": ("ocean", "coast", "beach", "sea"),
    "ocean": ("ocean", "coast", "beach", "sea"),
    "hill": ("hill", "mountain", "valley", "overlook", "dawn"),
    "hills": ("hill", "mountain", "valley", "overlook", "dawn"),
    "mountain": ("mountain", "alps", "hill", "valley", "meadow"),
    "garden": ("garden", "park", "pond", "trees", "botanical"),
    "bamboo": ("garden", "forest", "trees", "chinese", "park"),
    "forest": ("forest", "woods", "trees", "pine", "mist"),
    "park": ("park", "garden", "trees", "lawn", "pond"),
    "lake": ("lake", "pond", "water", "dock", "pier"),
}

_MOOD_TAGS = {
    "calm_day": ("clear", "daylight", "morning", "partly cloudy", "meadow", "calm"),
    "sunset": ("sunset", "sunrise", "golden", "dusk", "dawn", "warm"),
    "cozy_indoor": ("indoor", "warm", "room", "hall", "interior"),
    "night_calm": ("night", "stars", "moon", "evening", "twilight"),
}


def extract_location_query(raw_text: str) -> str:
    """Strip conversational prefixes from spoken commands like 'I want to go to Chennai library'."""
    text = re.sub(r"\s+", " ", (raw_text or "").strip())
    lowered = text.lower()
    for pat in _PREFIX_PATTERNS:
        m = re.match(pat, lowered)
        if m:
            text = text[m.end():].strip()
            lowered = text.lower()
            break
    if lowered.startswith("the "):
        text = text[4:].strip()
    return text.strip(" .,!?")


def geocode_location(query: str) -> Optional[Dict[str, Any]]:
    """Geocode a real-world location via OpenStreetMap Nominatim (free, no API key)."""
    if not query:
        return None
    try:
        resp = requests.get(
            "https://nominatim.openstreetmap.org/search",
            params={"q": query, "format": "json", "limit": 1, "addressdetails": 1, "extratags": 1},
            headers=_HDR,
            timeout=8,
        )
        if not resp.ok:
            return None
        items = resp.json()
        if not items:
            return None
        top = items[0]
        addr = top.get("address") or {}
        extra = top.get("extratags") or {}
        city = addr.get("city") or addr.get("town") or addr.get("state_district") or addr.get("state") or ""
        return {
            "lat": float(top["lat"]),
            "lon": float(top["lon"]),
            "name": top.get("name") or query,
            "display_name": top.get("display_name") or query,
            "place_type": top.get("type") or top.get("class") or "place",
            "city": city,
            "country": addr.get("country", ""),
            "wikipedia": extra.get("wikipedia"),
            "website": extra.get("website") or extra.get("contact:website") or extra.get("url"),
            "wikidata": extra.get("wikidata"),
        }
    except Exception:
        return None


def _is_equirectangular(width: Optional[int], height: Optional[int]) -> bool:
    if not width or not height or height <= 0:
        return False
    ratio = float(width) / float(height)
    return 1.75 <= ratio <= 2.25


def fetch_wikimedia_360(query: str, required_tokens: Optional[List[str]] = None) -> Optional[Tuple[bytes, str]]:
    """
    Search Wikimedia Commons Category:360° panoramas with equirectangular projection.
    When required_tokens are passed, ensures the matched panorama actually belongs to that location.
    """
    try:
        resp = requests.get(
            "https://commons.wikimedia.org/w/api.php",
            params={
                "action": "query",
                "generator": "search",
                "gsrsearch": f'incategory:"360° panoramas with equirectangular projection" {query}',
                "gsrnamespace": 6,
                "gsrlimit": 5,
                "prop": "imageinfo",
                "iiprop": "url|dimensions|mime",
                "iiurlwidth": 2048,
                "format": "json",
            },
            headers=_HDR,
            timeout=15,
        )
        if not resp.ok:
            return None
        pages = list(resp.json().get("query", {}).get("pages", {}).values())
        pages.sort(key=lambda p: p.get("index", 999))
        req_toks = [t.lower() for t in (required_tokens or []) if len(t) >= 3]

        for page in pages:
            title_raw = page.get("title", "")
            title_low = title_raw.lower()
            if req_toks and not all(tok in title_low for tok in req_toks):
                continue
            infos = page.get("imageinfo") or []
            if not infos:
                continue
            ii = infos[0]
            if ii.get("mime", "") not in ("image/jpeg", "image/png"):
                continue
            if not _is_equirectangular(ii.get("width"), ii.get("height")):
                continue
            img_url = ii.get("thumburl") or ii.get("url")
            if not img_url:
                continue
            dl = requests.get(img_url, headers=_HDR, timeout=15)
            if dl.ok and len(dl.content) > 10_000:
                clean_title = title_raw.replace("File:", "")
                return dl.content, f"Wikimedia Commons 360° ({clean_title})"
    except Exception:
        pass
    return None


def fetch_panoramax_360(lat: float, lon: float) -> Optional[Tuple[bytes, str]]:
    """Fetch a nearby true 360° panorama from Panoramax open street view (no API key)."""
    try:
        bbox = f"{lon - 0.006},{lat - 0.006},{lon + 0.006},{lat + 0.006}"
        resp = requests.get(
            "https://api.panoramax.xyz/api/search",
            params={"bbox": bbox, "limit": 6},
            headers=_HDR,
            timeout=8,
        )
        if not resp.ok:
            return None
        for feat in resp.json().get("features", []) or []:
            props = feat.get("properties", {})
            fov = float(props.get("pers:interior_orientation", {}).get("field_of_view", 0) or 0)
            ptype = str(props.get("geovisio:image_type", "")).lower()
            if fov < 350 and ptype != "equirectangular":
                continue
            hd_url = feat.get("assets", {}).get("hd", {}).get("href")
            if not hd_url:
                continue
            dl = requests.get(hd_url, headers=_HDR, timeout=15)
            if dl.ok and len(dl.content) > 10_000:
                img = Image.open(io.BytesIO(dl.content))
                if _is_equirectangular(img.width, img.height):
                    return dl.content, "Panoramax Real Street 360°"
    except Exception:
        pass
    return None


def fetch_kartaview_360(lat: float, lon: float) -> Optional[Tuple[bytes, str]]:
    """Fetch a nearby 360° equirectangular street-view panorama from KartaView (no API key)."""
    try:
        resp = requests.get(
            "https://api.kartaview.org/2.0/photo/",
            params={"lat": lat, "lng": lon, "radius": 500},
            headers=_HDR,
            timeout=8,
        )
        if not resp.ok:
            return None
        rows = resp.json().get("result", {}).get("data", []) or []
        for row in rows:
            proj = str(row.get("projection", "")).upper()
            fov = float(row.get("fieldOfView", 0) or 0)
            if proj == "EQUIRECTANGULAR" or fov >= 350 or _is_equirectangular(row.get("width"), row.get("height")):
                img_url = row.get("fileurlProc") or row.get("fileurlLTh") or row.get("fileurl")
                if not img_url:
                    continue
                if not img_url.startswith("http"):
                    img_url = f"https://api.kartaview.org/{img_url.lstrip('/')}"
                dl = requests.get(img_url, headers=_HDR, timeout=15)
                if dl.ok and len(dl.content) > 10_000:
                    return dl.content, "KartaView Real Street 360°"
    except Exception:
        pass
    return None


def fetch_wikipedia_lead_photo(wiki_tag: Optional[str], fallback_query: str) -> Optional[Tuple[bytes, str, bool]]:
    """
    Fetch the official Wikipedia lead photo for the exact landmark (e.g. 'en:Marine Drive, Mumbai').
    Returns (bytes, source_label, is_true_equirectangular).
    """
    try:
        lang = "en"
        title = None
        if wiki_tag and ":" in wiki_tag:
            lang, title = wiki_tag.split(":", 1)
        else:
            # Quick English Wikipedia search by query; require title relevance (avoid generic "List of..." pages)
            sr = requests.get(
                "https://en.wikipedia.org/w/api.php",
                params={"action": "query", "list": "search", "srsearch": fallback_query, "srlimit": 3, "format": "json"},
                headers=_HDR,
                timeout=15,
            )
            hits = sr.json().get("query", {}).get("search", []) if sr.ok else []
            q_toks = [t.lower() for t in re.findall(r"[a-z]+", fallback_query.lower()) if len(t) >= 4]
            for hit in hits:
                htitle = hit.get("title", "")
                hlow = htitle.lower()
                if hlow.startswith("list of "):
                    continue
                if not q_toks or any(tok in hlow for tok in q_toks[:2]):
                    title = htitle
                    break

        if not title:
            return None

        wr = requests.get(
            f"https://{lang}.wikipedia.org/w/api.php",
            params={"action": "query", "titles": title, "prop": "pageimages", "pithumbsize": 2048, "format": "json"},
            headers=_HDR,
            timeout=15,
        )
        if not wr.ok:
            return None
        for pg in wr.json().get("query", {}).get("pages", {}).values():
            thumb = pg.get("thumbnail") or {}
            src = thumb.get("source")
            w, h = thumb.get("width") or 0, thumb.get("height") or 0
            if not src or w < 600 or w < h:
                continue
            dl = requests.get(src, headers=_HDR, timeout=15)
            if dl.ok and len(dl.content) > 10_000:
                return dl.content, f"Wikipedia Real Photo ({title})", _is_equirectangular(w, h)
    except Exception:
        pass
    return None


def fetch_wikimedia_geosearch_photo(lat: float, lon: float, query: str) -> Optional[Tuple[bytes, str, bool]]:
    """
    Search Wikimedia Commons for real photos taken within 1.5 km of the exact GPS coordinates.
    Ranks photos whose filename matches location words (e.g. 'Marine Drive', 'Anna Centenary Library').
    """
    try:
        resp = requests.get(
            "https://commons.wikimedia.org/w/api.php",
            params={
                "action": "query",
                "generator": "geosearch",
                "ggscoord": f"{lat}|{lon}",
                "ggsradius": 600,
                "ggslimit": 20,
                "ggsnamespace": 6,
                "prop": "imageinfo",
                "iiprop": "url|dimensions|mime",
                "iiurlwidth": 2048,
                "format": "json",
            },
            headers=_HDR,
            timeout=15,
        )
        if not resp.ok:
            return None
        pages = list(resp.json().get("query", {}).get("pages", {}).values())
        q_tokens = [t.lower() for t in re.findall(r"[a-z]+", query.lower()) if len(t) >= 3]
        wants_indoor = any(k in query.lower() for k in ("indoor", "interior", "inside", "pvr", "cinema", "theatre", "room", "hall"))

        candidates: List[Tuple[float, str, str, int, int]] = []
        for p in pages:
            title = p.get("title", "")
            tlow = title.lower()
            infos = p.get("imageinfo") or []
            if not infos:
                continue
            ii = infos[0]
            if ii.get("mime") not in ("image/jpeg", "image/png"):
                continue
            w = ii.get("width") or 0
            h = ii.get("height") or 0
            if w < 640 or h <= 0 or w <= h:
                continue
            ratio = w / float(h)
            img_url = ii.get("thumburl") or ii.get("url")
            if not img_url:
                continue

            score = 0.0
            token_hits = sum(1 for tok in q_tokens if tok in tlow)
            score += token_hits * 12.0
            if not wants_indoor and any(bad in tlow for bad in ("pvr", "cinema", "screen", "auditorium", "interior", "inside", "lobby", "seating", "room", "airbus", "boeing", "logo")):
                score -= 20.0
            if any(ext in tlow for ext in ("exterior", "outside", "facade", "building", "entrance", "front", "street", "aerial", "view")):
                score += 6.0
            if "panorama" in tlow or "360" in tlow or "sunset" in tlow or "skyline" in tlow:
                score += 4.0
            if _is_equirectangular(w, h):
                score += 15.0
            elif 1.5 <= ratio <= 2.8:
                score += 3.0

            # Avoid picking completely unrelated nearby photos when query has specific tokens
            if q_tokens and token_hits == 0 and score < 6.0:
                continue
            candidates.append((score, title, img_url, w, h))

        if not candidates:
            return None
        candidates.sort(key=lambda c: c[0], reverse=True)
        if candidates[0][0] <= 0:
            return None
        _, best_title, best_url, bw, bh = candidates[0]
        dl = requests.get(best_url, headers=_HDR, timeout=15)
        if dl.ok and len(dl.content) > 10_000:
            clean_title = best_title.replace("File:", "")
            return dl.content, f"Real Location Photo ({clean_title})", _is_equirectangular(bw, bh)
    except Exception:
        pass
    return None


def fetch_website_og_image(site_url: str) -> Optional[Tuple[bytes, str, bool]]:
    """
    Fetch public Open Graph / Twitter preview photo (og:image) from an official
    place website listed on OpenStreetMap or Wikidata (100% free, zero API key).
    """
    if not site_url or not site_url.startswith(("http://", "https://")):
        return None
    try:
        page = requests.get(site_url, headers=_HDR, timeout=10)
        if not page.ok:
            return None
        html = page.text[:150_000]
        candidates: List[str] = []
        for pat in (
            r'<meta[^>]+property=["\']og:image["\'][^>]+content=["\']([^"\']+)["\']',
            r'<meta[^>]+content=["\']([^"\']+)["\'][^>]+property=["\']og:image["\']',
            r'<meta[^>]+name=["\']twitter:image["\'][^>]+content=["\']([^"\']+)["\']',
            r'<meta[^>]+content=["\']([^"\']+)["\'][^>]+name=["\']twitter:image["\']',
        ):
            for m in re.findall(pat, html, flags=re.IGNORECASE):
                candidates.append(urljoin(site_url, m.strip()))

        for img_url in candidates:
            low = img_url.lower()
            if any(bad in low for bad in ("logo", "favicon", "icon", ".svg")):
                continue
            dl = requests.get(img_url, headers=_HDR, timeout=12)
            if dl.ok and "image" in dl.headers.get("Content-Type", "") and len(dl.content) > 15_000:
                im = Image.open(io.BytesIO(dl.content))
                if im.width >= 480 and im.width >= im.height:
                    return dl.content, f"Official Website Photo ({site_url.split('/')[2]})", _is_equirectangular(im.width, im.height)
    except Exception:
        pass
    return None


def fetch_wikidata_website_or_image(wikidata_id: str) -> Optional[Tuple[bytes, str, bool]]:
    """Resolve Wikidata P18 image or P856 official website for an OSM-linked landmark."""
    if not wikidata_id:
        return None
    try:
        r = requests.get(f"https://www.wikidata.org/wiki/Special:EntityData/{wikidata_id}.json", headers=_HDR, timeout=8)
        if not r.ok:
            return None
        claims = r.json().get("entities", {}).get(wikidata_id, {}).get("claims", {})
        p856 = claims.get("P856") or []
        for stmt in p856:
            val = stmt.get("mainsnak", {}).get("datavalue", {}).get("value")
            if isinstance(val, str):
                res = fetch_website_og_image(val)
                if res:
                    return res
    except Exception:
        pass
    return None


def fetch_openverse_photo(query: str) -> Optional[Tuple[bytes, str, bool]]:
    """
    Search Openverse (free, keyless Creative Commons image API across Wikimedia + Flickr).
    Filters out logos/icons/diagrams and requires landscape resolution + query token match.
    """
    try:
        resp = requests.get(
            "https://api.openverse.org/v1/images/",
            params={"q": query, "page_size": 10},
            headers=_HDR,
            timeout=12,
        )
        if not resp.ok:
            return None
        q_tokens = [t.lower() for t in re.findall(r"[a-z]+", query.lower()) if len(t) >= 4]
        for item in resp.json().get("results", []) or []:
            title = str(item.get("title") or "")
            tlow = title.lower()
            if any(bad in tlow for bad in ("logo", "icon", "flag", "map", "seal", "emblem", "coat of arms")):
                continue
            w = item.get("width") or 0
            h = item.get("height") or 0
            if w < 640 or h <= 0 or w <= h:
                continue
            if q_tokens and not any(tok in tlow for tok in q_tokens[:2]):
                continue
            img_url = item.get("url")
            if not img_url:
                continue
            dl = requests.get(img_url, headers=_HDR, timeout=15)
            if dl.ok and "image" in dl.headers.get("Content-Type", "") and len(dl.content) > 15_000:
                return dl.content, f"Openverse Real Photo ({title[:48]})", _is_equirectangular(w, h)
    except Exception:
        pass
    return None


def wrap_photo_to_equirectangular_360(raw_bytes: bytes, target_size: Tuple[int, int] = (2048, 1024)) -> bytes:
    """
    Wrap a real landscape photo of a location cleanly onto a 2:1 (2048x1024) VR skybox:
      - Keeps the entire 360° eye-level horizon sharp and seam-free via symmetric horizontal
        mirroring [Photo | Mirrored Photo] (zero blurry rear wall in VR).
      - Places the real scene across the eye-level horizon band (y = 18%..82%) and gently
        extends sky above and ground below with smooth vertical cosine feathering.
    """
    W, H = target_size
    src = Image.open(io.BytesIO(raw_bytes)).convert("RGB")

    band_h = int(H * 0.66)  # ~676px crisp eye-level horizon band
    half_w = W // 2
    tile = src.resize((half_w, band_h), Image.Resampling.LANCZOS)
    tile_arr = np.array(tile, dtype=np.float32)
    rear_arr = np.fliplr(tile_arr)

    # Full 360° eye-level band kept sharp all around (seamless at x = half_w and x = 0/W)
    panorama_band = np.concatenate([tile_arr, rear_arr], axis=1)

    # Extend sky (top) and ground (bottom) gently above/below eye level with vertical feathering
    top_h = (H - band_h) // 2
    bot_h = H - band_h - top_h
    blend = 56

    top_strip = np.flipud(panorama_band[: min(72, band_h), :, :])
    top_ext_raw = cv2.resize(top_strip, (W, top_h + blend), interpolation=cv2.INTER_CUBIC)
    top_3x = np.concatenate([top_ext_raw, top_ext_raw, top_ext_raw], axis=1)
    top_ext = cv2.GaussianBlur(top_3x, (0, 0), sigmaX=10, sigmaY=10, borderType=cv2.BORDER_REPLICATE)[:, W : 2 * W, :]

    bot_strip = np.flipud(panorama_band[max(0, band_h - 72) :, :, :])
    bot_ext_raw = cv2.resize(bot_strip, (W, bot_h + blend), interpolation=cv2.INTER_CUBIC)
    bot_3x = np.concatenate([bot_ext_raw, bot_ext_raw, bot_ext_raw], axis=1)
    bot_ext = cv2.GaussianBlur(bot_3x, (0, 0), sigmaX=10, sigmaY=10, borderType=cv2.BORDER_REPLICATE)[:, W : 2 * W, :]

    canvas = np.zeros((H, W, 3), dtype=np.float32)
    canvas[:top_h, :, :] = top_ext[:top_h, :, :]
    canvas[top_h : top_h + band_h, :, :] = panorama_band
    canvas[top_h + band_h :, :, :] = bot_ext[blend:, :, :]

    # Cosine vertical feathering inside top and bottom band edges
    v_t = np.linspace(0.0, np.pi, blend, dtype=np.float32)[:, None, None]
    alpha_v = 0.5 * (1.0 - np.cos(v_t))

    canvas[top_h : top_h + blend, :, :] = (
        top_ext[top_h : top_h + blend, :, :] * (1.0 - alpha_v)
        + panorama_band[:blend, :, :] * alpha_v
    )

    bot_y = top_h + band_h
    canvas[bot_y - blend : bot_y, :, :] = (
        panorama_band[-blend:, :, :] * (1.0 - alpha_v)
        + bot_ext[:blend, :, :] * alpha_v
    )

    out = io.BytesIO()
    Image.fromarray(np.clip(canvas, 0, 255).astype(np.uint8)).save(out, format="JPEG", quality=92)
    return out.getvalue()


def make_seamless_equirectangular(raw_bytes: bytes, target_size: Tuple[int, int] = (2048, 1024)) -> bytes:
    """Resize a true 360° equirectangular photo to 2:1 and feather-blend the left/right seam."""
    img = Image.open(io.BytesIO(raw_bytes)).convert("RGB")
    img = img.resize(target_size, Image.Resampling.LANCZOS)
    arr = np.array(img, dtype=np.float32)

    seam = 28
    left = arr[:, :seam, :].copy()
    right = arr[:, -seam:, :].copy()
    alpha = np.linspace(0.0, 1.0, seam, dtype=np.float32).reshape(1, seam, 1)

    arr[:, :seam, :] = left * (0.5 + alpha * 0.5) + right * (0.5 - alpha * 0.5)
    arr[:, -seam:, :] = right * (1.0 - alpha * 0.5) + left * (alpha * 0.5)

    out = io.BytesIO()
    Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8)).save(out, format="JPEG", quality=90)
    return out.getvalue()


def _get_polyhaven_catalog() -> Dict[str, Any]:
    global _POLYHAVEN_CACHE
    if _POLYHAVEN_CACHE is not None:
        return _POLYHAVEN_CACHE
    resp = requests.get("https://api.polyhaven.com/assets?t=hdris", headers=_HDR, timeout=12)
    if resp.ok:
        _POLYHAVEN_CACHE = resp.json()
        return _POLYHAVEN_CACHE
    return {}


def _tonemap_hdr_bytes(hdr_bytes: bytes) -> bytes:
    fd, tmp_hdr = tempfile.mkstemp(suffix=".hdr")
    os.close(fd)
    try:
        with open(tmp_hdr, "wb") as f:
            f.write(hdr_bytes)
        img = cv2.imread(tmp_hdr, cv2.IMREAD_ANYDEPTH | cv2.IMREAD_COLOR)
        if img is None:
            raise ValueError("Unable to decode HDR image")
        img = np.nan_to_num(img.astype(np.float32), nan=0.0, posinf=10.0, neginf=0.0)
        img = np.maximum(img, 0.0)
        tonemap = cv2.createTonemapReinhard(gamma=1.8, intensity=0.2, light_adapt=0.8, color_adapt=0.0)
        ldr = tonemap.process(img)
        ldr = np.nan_to_num(ldr, nan=0.0, posinf=1.0, neginf=0.0)
        ldr_u8 = np.clip(ldr * 255.0, 0, 255).astype(np.uint8)
        rgb = cv2.cvtColor(ldr_u8, cv2.COLOR_BGR2RGB)
        out = io.BytesIO()
        Image.fromarray(rgb).save(out, format="JPEG", quality=90)
        return out.getvalue()
    finally:
        if os.path.exists(tmp_hdr):
            os.remove(tmp_hdr)


def fetch_polyhaven_360(query: str, geo: Optional[Dict[str, Any]], mood: str = "calm_day") -> Optional[Tuple[bytes, str]]:
    """Fallback CC0 true 360° panoramas for non-real/imaginary nature prompts."""
    try:
        catalog = _get_polyhaven_catalog()
        if not catalog:
            return None
        raw_words = re.findall(r"[a-z]+", query.lower())
        if geo:
            raw_words += re.findall(r"[a-z]+", str(geo.get("place_type", "")).lower())

        keywords: List[str] = []
        for w in raw_words:
            if len(w) < 3:
                continue
            keywords.append(w)
            keywords.extend(_DOMAIN_EXPANSIONS.get(w, ()))
        mood_words = set(_MOOD_TAGS.get(mood, ()))

        scored: List[Tuple[int, str, str]] = []
        for slug, meta in catalog.items():
            name = str(meta.get("name", slug))
            hay = (name + " " + " ".join(meta.get("categories", [])) + " " + " ".join(meta.get("tags", []))).lower()
            score = sum(3 if kw in name.lower() else 2 for kw in keywords if kw in hay)
            score += sum(1 for mw in mood_words if mw in hay)
            if score > 0:
                scored.append((score, slug, name))
        if not scored:
            return None

        scored.sort(key=lambda item: item[0], reverse=True)
        _, chosen_slug, chosen_name = scored[0]
        files_resp = requests.get(f"https://api.polyhaven.com/files/{chosen_slug}", headers=_HDR, timeout=10)
        if not files_resp.ok:
            return None
        finfo = files_resp.json()
        tone = finfo.get("tonemapped") or {}
        if tone.get("url") and int(tone.get("size", 99_999_999)) <= 8_500_000:
            dl = requests.get(tone["url"], headers=_HDR, timeout=20)
            if dl.ok and len(dl.content) > 10_000:
                return dl.content, f"CC0 360° Environment ({chosen_name})"
        hdr_info = finfo.get("hdri", {}).get("2k", {}).get("hdr") or finfo.get("hdri", {}).get("1k", {}).get("hdr")
        if hdr_info and hdr_info.get("url"):
            dl = requests.get(hdr_info["url"], headers=_HDR, timeout=20)
            if dl.ok and len(dl.content) > 10_000:
                return _tonemap_hdr_bytes(dl.content), f"CC0 360° Environment ({chosen_name})"
    except Exception:
        pass
    return None


def _render_offline_fallback_360(label: str) -> bytes:
    w, h = 1536, 768
    img = Image.new("RGB", (w, h))
    draw = ImageDraw.Draw(img)
    for y in range(h):
        t = y / float(h)
        if t < 0.52:
            k = t / 0.52
            rgb = (int(125 + 85 * k), int(175 + 55 * k), int(220 + 25 * k))
        else:
            k = (t - 0.52) / 0.48
            rgb = (int(180 - 95 * k), int(200 - 80 * k), int(185 - 75 * k))
        draw.line([(0, y), (w, y)], fill=rgb)
    draw.text((40, h // 2 - 20), f"VitaVerse Calm Sanctuary Preview: {label}", fill=(30, 41, 59))
    out = io.BytesIO()
    img.save(out, format="JPEG", quality=88)
    return out.getvalue()


def generate_pollinations_360(query: str, geo: Optional[Dict[str, Any]], mood: str = "calm_day") -> Optional[Tuple[bytes, str]]:
    mood_desc = _MOOD_STYLES.get(mood, _MOOD_STYLES["calm_day"])
    place_context = query
    if geo and geo.get("name"):
        city = f" in {geo['city']}" if geo.get("city") else ""
        country = f", {geo['country']}" if geo.get("country") else ""
        place_context = f"{geo['name']}{city}{country} ({geo.get('place_type', 'location')})"

    wants_indoor = any(k in query.lower() for k in ("indoor", "interior", "inside", "pvr", "cinema", "theatre", "room", "library", "hall"))
    view_kind = "interior" if wants_indoor else "wide exterior outside street-level"
    prompt = (
        f"{view_kind} panoramic landscape photograph of {place_context}, {mood_desc}, "
        f"flat straight horizontal horizon line across the middle, open sky top half, ground bottom half, "
        f"eye-level architectural camera, photorealistic, no distortion, no circle, no planet"
    )
    seed = int(hashlib.md5(f"{query}:{datetime.now().strftime('%Y%m%d%H%M')}".encode()).hexdigest()[:8], 16) % 999999
    encoded_prompt = quote(prompt)
    for url in (
        f"https://image.pollinations.ai/prompt/{encoded_prompt}?model=flux&width=1536&height=768&nologo=true&seed={seed}",
        f"https://image.pollinations.ai/prompt/{encoded_prompt}?width=1536&height=768&nologo=true&seed={seed}",
    ):
        try:
            resp = requests.get(url, headers=_HDR, timeout=30)
            if resp.ok and "image" in resp.headers.get("Content-Type", "") and len(resp.content) > 10_000:
                return wrap_photo_to_equirectangular_360(resp.content), "AI Panorama (Pollinations Flux)"
        except Exception:
            continue
    return None


def build_vr_world(
    prompt: str,
    mood: str = "calm_day",
    mode: str = "auto",
) -> Dict[str, Any]:
    """
    Resolve a location query -> geocode on OpenStreetMap -> prioritize ACTUAL photos
    taken at that exact place/coordinates -> wrap cleanly to seamless 2:1 VR skybox.
    """
    clean_query = extract_location_query(prompt) or prompt.strip()
    geo = geocode_location(clean_query)
    q_tokens = [t for t in re.findall(r"[a-z]+", clean_query.lower()) if len(t) >= 3]

    img_bytes: Optional[bytes] = None
    source_label = ""

    if mode in ("auto", "real_only"):
        # 1. GPS Street-Level 360° right at those coordinates (Panoramax / KartaView)
        if geo is not None:
            pm = fetch_panoramax_360(geo["lat"], geo["lon"])
            if pm:
                img_bytes, source_label = pm
                img_bytes = make_seamless_equirectangular(img_bytes)
            else:
                kv = fetch_kartaview_360(geo["lat"], geo["lon"])
                if kv:
                    img_bytes, source_label = kv
                    img_bytes = make_seamless_equirectangular(img_bytes)

        # 2. Exact-place Wikimedia 360° (requires key place tokens in title so Chennai != Germany)
        if img_bytes is None:
            wm_exact = fetch_wikimedia_360(clean_query, required_tokens=q_tokens[:2])
            if wm_exact:
                img_bytes, source_label = wm_exact
                img_bytes = make_seamless_equirectangular(img_bytes)

        # 3. ACTUAL location photo via Wikimedia Commons GPS Geosearch (within 1.5km of pin)
        if img_bytes is None and geo is not None:
            geo_photo = fetch_wikimedia_geosearch_photo(geo["lat"], geo["lon"], clean_query)
            # Prefer Wikipedia lead photo if GPS geosearch title didn't clearly match landmark name
            wiki_photo = fetch_wikipedia_lead_photo(geo.get("wikipedia"), clean_query)
            chosen_photo = None
            if geo_photo and any(tok in geo_photo[1].lower() for tok in q_tokens[:2]):
                chosen_photo = geo_photo
            elif wiki_photo:
                chosen_photo = wiki_photo
            elif geo_photo:
                chosen_photo = geo_photo

            if chosen_photo:
                raw_b, source_label, is_360 = chosen_photo
                img_bytes = make_seamless_equirectangular(raw_b) if is_360 else wrap_photo_to_equirectangular_360(raw_b)

        # 4. Openverse Creative Commons real photo (Flickr / Wikimedia exterior building photos)
        if img_bytes is None:
            ov_photo = fetch_openverse_photo(clean_query)
            if ov_photo:
                raw_b, source_label, is_360 = ov_photo
                img_bytes = make_seamless_equirectangular(raw_b) if is_360 else wrap_photo_to_equirectangular_360(raw_b)

        # 5. Official Website preview (og:image) from OpenStreetMap / Wikidata tags
        if img_bytes is None and geo is not None:
            site_res = None
            if geo.get("website"):
                site_res = fetch_website_og_image(geo["website"])
            if site_res is None and geo.get("wikidata"):
                site_res = fetch_wikidata_website_or_image(geo["wikidata"])
            if site_res:
                raw_b, source_label, is_360 = site_res
                img_bytes = make_seamless_equirectangular(raw_b) if is_360 else wrap_photo_to_equirectangular_360(raw_b)

        # 6. Wikipedia lead image fallback when no geocode
        if img_bytes is None and geo is None:
            wiki_photo = fetch_wikipedia_lead_photo(None, clean_query)
            if wiki_photo:
                raw_b, source_label, is_360 = wiki_photo
                img_bytes = make_seamless_equirectangular(raw_b) if is_360 else wrap_photo_to_equirectangular_360(raw_b)

        # 5. Poly Haven CC0 generic 360° ONLY for non-geocoded generic/imaginary nature prompts
        if img_bytes is None and geo is None:
            ph = fetch_polyhaven_360(clean_query, geo, mood=mood)
            if ph:
                img_bytes, source_label = ph
                img_bytes = make_seamless_equirectangular(img_bytes)

    if img_bytes is None:
        if mode == "real_only":
            raise ValueError(
                f"No real-world photo or 360° panorama found for '{clean_query}'. "
                "Try 'Auto (Real 360° + AI)' mode."
            )
        ai_res = generate_pollinations_360(clean_query, geo, mood=mood)
        if ai_res:
            img_bytes, source_label = ai_res
        else:
            ph_fb = fetch_polyhaven_360(clean_query, geo, mood=mood)
            if ph_fb:
                img_bytes, source_label = ph_fb
                img_bytes = make_seamless_equirectangular(img_bytes)
            else:
                img_bytes = make_seamless_equirectangular(_render_offline_fallback_360(clean_query))
                source_label = "Offline Calm Horizon Fallback"

    display_title = geo["name"] if geo and geo.get("name") else clean_query.title()
    return {
        "query": clean_query,
        "display_name": display_title,
        "source": source_label,
        "geo": geo,
        "image_bytes": img_bytes,
    }


def transcribe_wav_clip(wav_path: str) -> Tuple[str, int]:
    """Normalize a recorded PCM WAV clip and transcribe natural speech via SpeechRecognition."""
    if not os.path.isfile(wav_path):
        return "", 0

    sr, data = wavfile.read(wav_path)
    if data.ndim > 1:
        data = data[:, 0]
    arr = data.astype(np.float32)
    if arr.size == 0:
        return "", 0
    arr = arr - float(np.mean(arr))
    raw_peak = int(np.max(np.abs(arr)))
    if raw_peak < 200:
        return "", raw_peak

    if raw_peak < 22000:
        gain = min(40.0, 24000.0 / float(raw_peak))
        arr = np.clip(arr * gain, -32767.0, 32767.0)

    lead = np.zeros(int(sr * 0.2), dtype=np.float32)
    trail = np.zeros(int(sr * 0.35), dtype=np.float32)
    padded = np.concatenate([lead, arr, trail])

    fd, norm_path = tempfile.mkstemp(suffix=".wav", prefix="vitaverse_stt_")
    os.close(fd)
    try:
        wavfile.write(norm_path, int(sr), padded.astype(np.int16))
        import speech_recognition as speech_rec

        rec = speech_rec.Recognizer()
        with speech_rec.AudioFile(norm_path) as source:
            audio_data = rec.record(source)
        text = rec.recognize_google(audio_data, language="en-IN")
        return (text or "").strip(), raw_peak
    except Exception:
        return "", raw_peak
    finally:
        if os.path.exists(norm_path):
            os.remove(norm_path)
