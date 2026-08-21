from __future__ import annotations

import argparse
import json
import re
from pathlib import Path

from PIL import Image


SOURCE_SIZE = (576, 288)
CELL_SIZE = 144
OUTPUT_SIZE = (400, 400)
CHARACTER_MIN = 3
CHARACTER_MAX = 46
SOURCE_PATTERN = re.compile(r"^(?P<character>\d{2})_(?P<outfit>\d+)\.png$")
EXPRESSIONS = (
    (0, "futuu"),
    (1, "good"),
    (2, "bad"),
    (3, "kowai"),
    (4, "sulk"),
    (5, "shy"),
    (6, "edge"),
    (7, "ecstasy"),
)


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Split legacy 4x2 RPG Maker face sheets into 400px WebP portraits."
    )
    parser.add_argument(
        "--check-only",
        action="store_true",
        help="Validate source sheets without writing portrait files.",
    )
    return parser.parse_args()


def collect_sources(source_dir: Path) -> list[tuple[Path, str, str]]:
    sources: list[tuple[Path, str, str]] = []

    for path in sorted(source_dir.glob("*.png")):
        match = SOURCE_PATTERN.fullmatch(path.name)
        if not match:
            continue

        character_number = int(match.group("character"))
        if CHARACTER_MIN <= character_number <= CHARACTER_MAX:
            sources.append(
                (path, match.group("character"), match.group("outfit"))
            )

    return sources


def validate_sources(sources: list[tuple[Path, str, str]]) -> None:
    if not sources:
        raise RuntimeError("No character face sheets were found.")

    characters = {character for _, character, _ in sources}
    expected_characters = {
        f"{character:02d}" for character in range(CHARACTER_MIN, CHARACTER_MAX + 1)
    }
    missing_characters = sorted(expected_characters - characters)
    if missing_characters:
        raise RuntimeError(
            f"Missing character face sheets: {', '.join(missing_characters)}"
        )

    invalid_sizes: list[str] = []
    for path, _, _ in sources:
        with Image.open(path) as image:
            if image.size != SOURCE_SIZE:
                invalid_sizes.append(f"{path.name}={image.size[0]}x{image.size[1]}")

    if invalid_sizes:
        raise RuntimeError(
            "Unexpected face sheet sizes: " + ", ".join(invalid_sizes)
        )


def split_sources(
    sources: list[tuple[Path, str, str]], output_root: Path
) -> dict[str, object]:
    manifest: dict[str, object] = {
        "version": 1,
        "displaySize": 200,
        "assetSize": OUTPUT_SIZE[0],
        "sourceCellSize": CELL_SIZE,
        "expressions": [
            {"id": expression_id, "name": expression_name}
            for expression_id, expression_name in EXPRESSIONS
        ],
        "characters": {},
    }
    manifest_characters: dict[str, object] = manifest["characters"]  # type: ignore[assignment]

    for source_path, character, outfit in sources:
        character_entry = manifest_characters.setdefault(character, {"outfits": {}})
        outfits: dict[str, object] = character_entry["outfits"]  # type: ignore[index,assignment]
        expression_entries: dict[str, object] = {}
        outfits[outfit] = {
            "source": source_path.name,
            "expressions": expression_entries,
        }

        output_dir = output_root / character / "portraits" / outfit
        output_dir.mkdir(parents=True, exist_ok=True)

        with Image.open(source_path) as source_image:
            source_rgba = source_image.convert("RGBA")
            for expression_id, expression_name in EXPRESSIONS:
                column = expression_id % 4
                row = expression_id // 4
                crop_box = (
                    column * CELL_SIZE,
                    row * CELL_SIZE,
                    (column + 1) * CELL_SIZE,
                    (row + 1) * CELL_SIZE,
                )
                portrait = source_rgba.crop(crop_box).resize(
                    OUTPUT_SIZE, Image.Resampling.LANCZOS
                )
                filename = f"{expression_id}_{expression_name}.webp"
                output_path = output_dir / filename
                portrait.save(
                    output_path,
                    "WEBP",
                    quality=95,
                    method=4,
                )
                expression_entries[str(expression_id)] = {
                    "name": expression_name,
                    "path": (
                        f"/assets/characters/{character}/portraits/{outfit}/{filename}"
                    ),
                }

    return manifest


def main() -> None:
    args = parse_args()
    web_game_root = Path(__file__).resolve().parent.parent
    project_root = web_game_root.parent
    source_dir = project_root / "img" / "faces"
    output_root = web_game_root / "public" / "assets" / "characters"
    manifest_path = output_root / "portrait-manifest.json"

    sources = collect_sources(source_dir)
    validate_sources(sources)
    character_count = len({character for _, character, _ in sources})

    if args.check_only:
        print(
            f"Validated {len(sources)} outfits for {character_count} characters."
        )
        return

    manifest = split_sources(sources, output_root)
    manifest_path.write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    portrait_count = len(sources) * len(EXPRESSIONS)
    print(
        f"Generated {portrait_count} portraits from {len(sources)} outfits "
        f"for {character_count} characters."
    )
    print(f"Manifest: {manifest_path}")


if __name__ == "__main__":
    main()
