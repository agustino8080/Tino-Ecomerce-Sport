import os
from PIL import Image

TARGET_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "frontend", "public", "images"))
WIDTHS = [400, 800]

def is_image(name: str) -> bool:
    ext = os.path.splitext(name)[1].lower()
    return ext in [".jpg", ".jpeg", ".png", ".webp"]
def is_variant(name: str) -> bool:
    base, ext = os.path.splitext(name)
    if ext.lower() != ".webp":
        return False
    return base.endswith("-thumb") or base.endswith("-detail")

def thumb_name(path: str) -> str:
    dir_, name = os.path.dirname(path), os.path.basename(path)
    base, _ = os.path.splitext(name)
    return os.path.join(dir_, f"{base}-thumb.webp")
def detail_name(path: str) -> str:
    dir_, name = os.path.dirname(path), os.path.basename(path)
    base, _ = os.path.splitext(name)
    return os.path.join(dir_, f"{base}-detail.webp")

def make_variant(src: str, dst: str, width: int) -> bool:
    try:
        with Image.open(src) as im:
            if im.width <= width:
                im = im.convert("RGB")
                im.save(dst, "WEBP", quality=75)
                return True
            ratio = width / float(im.width)
            new_h = int(im.height * ratio)
            im = im.convert("RGB").resize((width, new_h), Image.LANCZOS)
            im.save(dst, "WEBP", quality=75)
            return True
    except Exception:
        return False

def run():
    total = 0
    created = 0
    skipped = 0
    if not os.path.isdir(TARGET_ROOT):
        print("Carpeta de imágenes no encontrada:", TARGET_ROOT)
        return
    for root, _, files in os.walk(TARGET_ROOT):
        for name in files:
            if name.startswith("."):
                continue
            if not is_image(name):
                continue
            if is_variant(name):
                continue
            src = os.path.join(root, name)
            dsts = [(thumb_name(src), 400), (detail_name(src), 800)]
            for dst, w in dsts:
                total += 1
                if os.path.exists(dst):
                    skipped += 1
                    continue
                if make_variant(src, dst, w):
                    created += 1
    print("Miniaturas generadas.")
    print(f"Total variantes: {total}")
    print(f"Creadas: {created}")
    print(f"Saltadas (existían): {skipped}")

if __name__ == "__main__":
    run()
