import os
import shutil
import re
from gen_thumbnails import run as gen_thumbnails_run

BASE = os.path.join(os.path.dirname(__file__), '..', 'frontend', 'public', 'images')
SRC_MENS = os.path.join(BASE, 'mens')
SRC_HOMBRE = os.path.join(BASE, 'hombre')
SRC_MUJER = os.path.join(BASE, 'mujer')
TARGETS = {
    'hombre': {
        'ropa': os.path.join(BASE, 'hombre', 'ropa'),
        'zapatos': os.path.join(BASE, 'hombre', 'zapatos'),
        'accesorios': os.path.join(BASE, 'hombre', 'accesorios'),
    },
    'mujer': {
        'ropa': os.path.join(BASE, 'mujer', 'ropa'),
        'zapatos': os.path.join(BASE, 'mujer', 'zapatos'),
        'accesorios': os.path.join(BASE, 'mujer', 'accesorios'),
    }
}

KEYWORDS = {
    'ropa': ['buzo', 'camiseta', 'polo', 'pantalon', 'legging', 'chaqueta', 'hoodie', 'abrigo', 'short', 'falda', 'blusa'],
    'zapatos': ['zapato', 'zapatilla', 'sneaker', 'tenis', 'botin', 'bota'],
    'accesorios': ['gorra', 'mochila', 'guante', 'bufanda', 'cinturon', 'accesorio', 'bandolera', 'bolso']
}
BRANDS = ['adidas', 'puma', 'nike', 'reebok', 'newbalance', 'asics']
COLORS = ['negro', 'azul', 'beige', 'gris', 'blanco', 'rojo', 'verde', 'amarillo', 'morado', 'celeste', 'naranja', 'vinotinto', 'azul-blanco']

def ensure_dirs():
    for cat in TARGETS.values():
        for path in cat.values():
            os.makedirs(path, exist_ok=True)

def classify_subcategory(filename: str) -> str:
    name = filename.lower()
    for subcat, words in KEYWORDS.items():
        for w in words:
            if w in name:
                return subcat
    return 'ropa'

def detect_brand(filename: str) -> str:
    name = filename.lower().replace(' ', '')
    for b in BRANDS:
        if b in name:
            return b
    return 'generic'

def detect_color(filename: str) -> str:
    name = filename.lower()
    for c in COLORS:
        if c in name:
            return c
    # try composite colors like azul y blanco
    if 'azul' in name and 'blanco' in name:
        return 'azul-blanco'
    return 'color'

def standard_name(category: str, subcategory: str, filename: str) -> str:
    brand = detect_brand(filename)
    color = detect_color(filename)
    base, ext = os.path.splitext(filename)
    ext = ext.lower()
    slug = f"{category}-{subcategory}-{brand}-{color}{ext}"
    slug = slug.replace(' ', '-')
    return slug

def move_all(src_dir: str, target_root: str) -> list:
    moved = []
    if not os.path.isdir(src_dir):
        return moved
    for root, _, files in os.walk(src_dir):
        for name in files:
            if name.startswith('.') or name == '.gitkeep':
                continue
            src = os.path.join(root, name)
            if not os.path.isfile(src):
                continue
            # skip if already standardized with extension
            pat = re.compile(r'^(hombre|mujer)-(ropa|zapatos|accesorios)-[a-z0-9-]+-[a-z0-9-]+\.[a-z0-9]+$')
            if pat.match(name):
                continue
            sub = classify_subcategory(name)
            dst_dir = TARGETS[target_root][sub]
            os.makedirs(dst_dir, exist_ok=True)
            new_name = standard_name(target_root, sub, name)
            # skip files without extension
            if os.path.splitext(new_name)[1] == '':
                continue
            dst = os.path.join(dst_dir, new_name)
            # prevent overwrite: add numeric suffix
            i = 1
            base, ext = os.path.splitext(dst)
            while os.path.exists(dst):
                dst = f"{base}-{i}{ext}"
                i += 1
            if os.path.abspath(src) == os.path.abspath(dst):
                # if only rename is needed in same dir, perform rename
                if os.path.dirname(src) == dst_dir and os.path.basename(src) != os.path.basename(dst):
                    os.rename(src, dst)
                    moved.append((src, dst))
                continue
            shutil.move(src, dst)
            moved.append((src, dst))
    return moved

def main():
    ensure_dirs()
    moved = []
    moved += move_all(SRC_MENS, 'hombre')
    moved += move_all(SRC_HOMBRE, 'hombre')
    moved += move_all(SRC_MUJER, 'mujer')
    print("Clasificación completada.")
    print(f"Total movidos: {len(moved)}")
    for s, d in moved:
        print(f" - {os.path.basename(s)} -> {d}")
    gen_thumbnails_run()
    print("Listo.")

if __name__ == "__main__":
    main()
