from fastapi import FastAPI, HTTPException, Query, UploadFile, File, Form, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional, Literal, Dict
from datetime import datetime
import uuid
from pathlib import Path
import os
import re
import hashlib
import urllib.request
import urllib.parse

Category = Literal["hombre", "mujer", "accesorios"]
SubCategory = Literal["zapatos", "ropa", "accesorios", "video"]
Status = Literal["pending", "confirmed", "completed", "cancelled"]

class Variant(BaseModel):
    size: str
    color: str
    stock: int = 0

class Product(BaseModel):
    id: str = Field(default_factory=lambda: uuid.uuid4().hex)
    name: str
    description: str
    price: float
    images: List[str] = []
    category: Category
    subcategory: Optional[SubCategory] = None
    variants: List[Variant] = []
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)
    hidden: bool = False

class OrderItem(BaseModel):
    product_id: str
    variant: Optional[Variant] = None
    quantity: int = 1
    price: float

class Order(BaseModel):
    id: str = Field(default_factory=lambda: uuid.uuid4().hex)
    customer_name: str
    customer_phone: str
    customer_email: Optional[EmailStr] = None
    items: List[OrderItem]
    total: float
    status: Status = "pending"
    payment_method: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)

class Wishlist(BaseModel):
    id: str = Field(default_factory=lambda: uuid.uuid4().hex)
    session_id: Optional[str] = None
    user_id: Optional[str] = None
    products: List[str] = []

app = FastAPI(title="Ecommerce Ropa Deportiva")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

DB: Dict[str, Dict[str, dict]] = {
    "products": {},
    "orders": {},
    "wishlists": {},
}

def resolve_images_base() -> Path:
    root = Path(__file__).resolve().parent.parent
    cand1 = root / "frontend-new" / "public" / "images"
    cand2 = root / "frontend" / "public" / "images"
    base = cand1 if cand1.exists() or not cand2.exists() else cand2
    base.mkdir(parents=True, exist_ok=True)
    return base

def ensure_images_dirs():
    base = resolve_images_base()
    for g in ["hombre", "mujer", "accesorios"]:
        for sub in ["ropa", "zapatos", "accesorios", "video"]:
            (base / g / sub).mkdir(parents=True, exist_ok=True)

def humanize_filename(name: str) -> str:
    base = name
    if "." in base:
        base = base.rsplit(".", 1)[0]
    base = base.replace("-", " ").replace("_", " ").strip()
    base = re.sub(r"\s+", " ", base)
    return base.title() or "Producto"

def bootstrap_products_from_images():
    base = resolve_images_base()
    candidates = [base]
    existing_paths = set()
    for data in DB["products"].values():
        p = Product(**data)
        for img in p.images:
            if isinstance(img, str):
                existing_paths.add(img)
    created = 0
    for cand in candidates:
        for g in ["hombre", "mujer", "accesorios"]:
            for sub in ["ropa", "zapatos", "accesorios"]:
                sdir = cand / g / sub
                if not sdir.exists():
                    continue
                for f in sdir.glob("*"):
                    if not f.is_file():
                        continue
                    rel = "/" + str(f.relative_to(base).as_posix())
                    path = f"/images{rel}"
                    if path in existing_paths:
                        continue
                    name = humanize_filename(f.name)
                    price = 48.0
                    variants = []
                    if sub == "ropa":
                        variants = [Variant(size=s, color="Genérico", stock=0) for s in ["S","M","L","XL"]]
                    elif sub == "zapatos":
                        sizes = [str(x).rstrip('0').rstrip('.') for x in [6,6.5,7,7.5,8,8.5,9,9.5,10,10.5,11,11.5,12,12.5,13]]
                        variants = [Variant(size=s, color="Genérico", stock=0) for s in sizes]
                    p = Product(
                        name=name,
                        description="",
                        price=price,
                        images=[path],
                        category=g, subcategory=sub,
                        variants=variants
                    )
                    DB["products"][p.id] = p.model_dump()
                    created += 1
    return created

def slugify(text: str) -> str:
    s = text.lower()
    s = re.sub(r"[^a-z0-9]+", "-", s).strip("-")
    return s or "producto"

def ext_from_content_type(ct: str) -> str:
    mapping = {
        "image/jpeg": ".jpg",
        "image/png": ".png",
        "image/webp": ".webp",
    }
    return mapping.get(ct.split(";")[0].strip(), ".jpg")

def download_image_to_category(url: str, category: Category, subcategory: SubCategory, name_hint: str) -> str:
    base = resolve_images_base()
    dest_dir = base / category / subcategory
    dest_dir.mkdir(parents=True, exist_ok=True)
    rid = uuid.uuid4().hex[:8]
    # try to get ext from url
    ext = ""
    filename_part = url.split("/")[-1]
    if "." in filename_part:
        ext = "." + filename_part.split(".")[-1].split("?")[0]
        if len(ext) > 5:  # defensive for invalid query pieces
            ext = ""
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
        with urllib.request.urlopen(req, timeout=6) as resp:
            ct = resp.headers.get("Content-Type", "image/jpeg")
            if not ext:
                ext = ext_from_content_type(ct)
            fname = f"{slugify(name_hint)}-{rid}{ext}"
            dest_path = dest_dir / fname
            data = resp.read()
            with open(dest_path, "wb") as f:
                f.write(data)
        rel = "/" + str(dest_path.relative_to(base).as_posix())
        return f"/images{rel}"
    except Exception as e:
        return url

def _bg_download_and_update(product_id: str, url: str, category: Category, subcategory: SubCategory, name_hint: str):
    saved = download_image_to_category(url, category, subcategory, name_hint)
    data = DB["products"].get(product_id)
    if not data:
        return
    p = Product(**data)
    imgs = []
    for i in p.images:
        if isinstance(i, str) and i == url:
            imgs.append(saved)
        else:
            imgs.append(i)
    p.images = imgs
    p.updated_at = datetime.utcnow()
    DB["products"][product_id] = p.model_dump()

SAMPLE = [
    Product(
        name="Camiseta Running Pro",
        description="Tejido respirable y secado rápido",
        price=29.99,
        images=[
            "https://picsum.photos/seed/running-pro-1/1200/800",
            "https://picsum.photos/seed/running-pro-2/1200/800",
        ],
        category="hombre",
        subcategory="ropa",
        variants=[Variant(size="S", color="Negro", stock=10), Variant(size="M", color="Azul", stock=8)],
    ),
    Product(
        name="Buzo Beige Adidas",
        description="Conjunto tipo buzo color beige, marca Adidas",
        price=48.0,
        images=[
            "/images/hombre/ropa/hombre-ropa-adidas-beige-1.webp"
        ],
        category="hombre",
        subcategory="ropa",
        variants=[
            Variant(size="S", color="Beige", stock=6),
            Variant(size="M", color="Beige", stock=6),
            Variant(size="L", color="Beige", stock=6),
            Variant(size="XL", color="Beige", stock=6),
            Variant(size="XXL", color="Beige", stock=6),
        ],
    ),
    Product(
        name="Buzo Azul Adidas",
        description="Conjunto tipo buzo color azul, marca Adidas",
        price=48.0,
        images=[
            "/images/hombre/ropa/hombre-ropa-adidas-azul-2.webp"
        ],
        category="hombre",
        subcategory="ropa",
        variants=[
            Variant(size="S", color="Azul", stock=6),
            Variant(size="M", color="Azul", stock=6),
            Variant(size="L", color="Azul", stock=6),
            Variant(size="XL", color="Azul", stock=6),
            Variant(size="XXL", color="Azul", stock=6),
        ],
    ),
    Product(
        name="Buzo Negro Puma",
        description="Conjunto tipo buzo color negro, marca Puma",
        price=48.0,
        images=[
            "/images/hombre/ropa/hombre-ropa-puma-negro-1.png"
        ],
        category="hombre",
        subcategory="ropa",
        variants=[
            Variant(size="S", color="Negro", stock=6),
            Variant(size="M", color="Negro", stock=6),
            Variant(size="L", color="Negro", stock=6),
            Variant(size="XL", color="Negro", stock=6),
            Variant(size="XXL", color="Negro", stock=6),
        ],
    ),
    Product(
        name="Buzo Azul y Blanco Adidas",
        description="Conjunto tipo buzo color azul y blanco, marca Adidas",
        price=48.0,
        images=[
            "/images/hombre/ropa/hombre-ropa-adidas-azul-1.webp"
        ],
        category="hombre",
        subcategory="ropa",
        variants=[
            Variant(size="S", color="Azul/Blanco", stock=6),
            Variant(size="M", color="Azul/Blanco", stock=6),
            Variant(size="L", color="Azul/Blanco", stock=6),
            Variant(size="XL", color="Azul/Blanco", stock=6),
            Variant(size="XXL", color="Azul/Blanco", stock=6),
        ],
    ),
    Product(
        name="Buzo Gris Puma",
        description="Conjunto tipo buzo color gris, marca Puma",
        price=48.0,
        images=[
            "/images/hombre/ropa/hombre-ropa-puma-gris-1.jpeg"
        ],
        category="hombre",
        subcategory="ropa",
        variants=[
            Variant(size="S", color="Gris", stock=6),
            Variant(size="M", color="Gris", stock=6),
            Variant(size="L", color="Gris", stock=6),
            Variant(size="XL", color="Gris", stock=6),
        ],
    ),
    Product(
        name="Leggings Yoga Flex",
        description="Compresión suave y alta elasticidad",
        price=34.5,
        images=[
            "https://picsum.photos/seed/yoga-flex-1/1200/800",
            "https://picsum.photos/seed/yoga-flex-2/1200/800",
        ],
        category="mujer",
        subcategory="ropa",
        variants=[Variant(size="M", color="Gris", stock=12), Variant(size="L", color="Vino", stock=6)],
    ),
    Product(
        name="Gorra Sport Air",
        description="Ligera y ajustable",
        price=12.0,
        images=[
            "https://picsum.photos/seed/gorra-air-1/1200/800"
        ],
        category="accesorios",
        subcategory="accesorios",
        variants=[Variant(size="Única", color="Negro", stock=25)],
    ),
]

for p in SAMPLE:
    DB["products"][p.id] = p.model_dump()

ADMIN_WHATSAPP = "593998341061"
ensure_images_dirs()
bootstrap_products_from_images()

@app.get("/health")
def health():
    return {"ok": True, "status": "up"}

@app.get("/categories")
def list_categories():
    return ["hombre", "mujer", "accesorios"]

@app.get("/subcategories")
def list_subcategories():
    return {
        "hombre": ["zapatos", "ropa", "accesorios", "video"],
        "mujer": ["zapatos", "ropa", "accesorios", "video"],
        "accesorios": ["accesorios", "video"],
    }

@app.get("/products", response_model=List[Product])
def get_products(
    q: Optional[str] = Query(None),
    category: Optional[Category] = Query(None),
    subcategory: Optional[SubCategory] = Query(None),
    min_price: Optional[float] = Query(None),
    max_price: Optional[float] = Query(None),
    include_hidden: bool = Query(False),
):
    items = [Product(**v) for v in DB["products"].values()]
    if not include_hidden:
        items = [p for p in items if not getattr(p, "hidden", False)]
    if q:
        items = [p for p in items if q.lower() in p.name.lower() or q.lower() in p.description.lower()]
    if category:
        items = [p for p in items if p.category == category]
    if subcategory:
        items = [p for p in items if p.subcategory == subcategory]
    if min_price is not None:
        items = [p for p in items if p.price >= min_price]
    if max_price is not None:
        items = [p for p in items if p.price <= max_price]
    return items

@app.post("/products", response_model=Product)
def create_product(payload: Product, background_tasks: BackgroundTasks):
    payload.updated_at = datetime.utcnow()
    cat = payload.category
    sub = payload.subcategory or "accesorios"
    if (not payload.name) and payload.images:
        first = payload.images[0]
        base = first.split("/")[-1].split("?")[0]
        if "." in base:
            base = base.rsplit(".", 1)[0]
        base = base.replace("-", " ").replace("_", " ").strip()
        base = re.sub(r"\s+", " ", base).title() or "Producto"
        payload.name = base
    for img in payload.images:
        if isinstance(img, str) and img.startswith("http"):
            background_tasks.add_task(_bg_download_and_update, payload.id, img, cat, sub, payload.name)
    DB["products"][payload.id] = payload.model_dump()
    return payload

@app.get("/products/{pid}", response_model=Product)
def get_product(pid: str):
    data = DB["products"].get(pid)
    if not data:
        raise HTTPException(status_code=404, detail="Producto no encontrado")
    return Product(**data)

@app.put("/products/{pid}", response_model=Product)
def update_product(pid: str, payload: Product, background_tasks: BackgroundTasks):
    if pid not in DB["products"]:
        raise HTTPException(status_code=404, detail="Producto no encontrado")
    payload.id = pid
    payload.updated_at = datetime.utcnow()
    cat = payload.category
    sub = payload.subcategory or "accesorios"
    if (not payload.name) and payload.images:
        first = payload.images[0]
        base = first.split("/")[-1].split("?")[0]
        if "." in base:
            base = base.rsplit(".", 1)[0]
        base = base.replace("-", " ").replace("_", " ").strip()
        base = re.sub(r"\s+", " ", base).title() or "Producto"
        payload.name = base
    for img in payload.images:
        if isinstance(img, str) and img.startswith("http"):
            background_tasks.add_task(_bg_download_and_update, payload.id, img, cat, sub, payload.name)
    DB["products"][pid] = payload.model_dump()
    return payload

@app.post("/upload-image")
def upload_image(
    file: UploadFile = File(...),
    category: Category = Form(...),
    subcategory: SubCategory = Form(...),
    name: Optional[str] = Form(None),
):
    base_dir = resolve_images_base()
    target_dir = base_dir / category / subcategory
    target_dir.mkdir(parents=True, exist_ok=True)
    orig_name = name or file.filename or f"image-{uuid.uuid4().hex}"
    orig_name = orig_name.replace("\\", "/").split("/")[-1]
    if "." not in orig_name and file.filename and "." in file.filename:
        orig_name = orig_name + "." + file.filename.split(".")[-1]
    dest_path = target_dir / orig_name
    with open(dest_path, "wb") as f:
        f.write(file.file.read())
    rel_path = "/" + str(dest_path.relative_to(base_dir).as_posix())
    return {"path": f"/images{rel_path}", "ok": True}

@app.delete("/products/{pid}")
def delete_product(pid: str):
    if pid in DB["products"]:
        del DB["products"][pid]
        return {"ok": True}
    raise HTTPException(status_code=404, detail="Producto no encontrado")

@app.get("/orders", response_model=List[Order])
def list_orders():
    return [Order(**v) for v in DB["orders"].values()]

def calc_total(items: List[OrderItem]) -> float:
    return round(sum(i.price * i.quantity for i in items), 2)

def format_whatsapp(order: Order) -> str:
    lines = []
    lines.append("🛒 Pedido nuevo")
    lines.append(f"👤 {order.customer_name}")
    lines.append(f"📞 {order.customer_phone}")
    if order.customer_email:
        lines.append(f"✉️ {order.customer_email}")
    lines.append("")
    for i in order.items:
        v = i.variant
        label = ""
        if v:
            label = f" | {v.size} {v.color}"
        lines.append(f"• {i.quantity} x {i.product_id}{label} — ${i.price:.2f}")
    lines.append("")
    lines.append(f"Total: ${order.total:.2f}")
    if order.payment_method:
        lines.append(f"Pago: {order.payment_method}")
    if order.notes:
        lines.append(f"Notas: {order.notes}")
    return "\n".join(lines)

@app.post("/orders", response_model=Order)
def create_order(payload: Order):
    payload.total = calc_total(payload.items)
    DB["orders"][payload.id] = payload.model_dump()
    return payload

@app.post("/whatsapp/order-link")
def whatsapp_order_link(order: Order):
    msg = format_whatsapp(order)
    url = f"https://wa.me/{ADMIN_WHATSAPP}?text={msg.replace(' ', '%20')}"
    return {"url": url}

@app.get("/images-index")
def images_index(category: Optional[Category] = None, subcategory: Optional[SubCategory] = None):
    base = resolve_images_base()
    items = []
    # support nested 'images/images/...'
    candidates = [base, base / "images"]
    for cand in candidates:
        nested = (cand.name == "images" and cand.parent == base)
        for g in ["hombre", "mujer", "accesorios"]:
            gdir = cand / g
            if not gdir.exists():
                continue
            for sub in ["ropa", "zapatos", "accesorios", "video"]:
                sdir = gdir / sub
                if not sdir.exists():
                    continue
                for f in sdir.rglob("*"):
                    if f.is_file():
                        ext = f.suffix.lower()
                        if ext not in [".png", ".jpg", ".jpeg", ".webp", ".svg"]:
                            continue
                        cat_ok = (category is None or g == category)
                        sub_ok = (subcategory is None or sub == subcategory)
                        if not (cat_ok and sub_ok):
                            continue
                        rel = str(f.relative_to(cand).as_posix())
                        prefix = "/images/images/" if nested else "/images/"
                        items.append({"category": g, "subcategory": sub, "path": f"{prefix}{rel}"})
    return items

@app.get("/videos-index")
def videos_index(category: Optional[Category] = None):
    base = resolve_images_base()
    items = []
    candidates = [base, base / "images"]
    for cand in candidates:
        nested = (cand.name == "images" and cand.parent == base)
        for g in ["hombre", "mujer", "accesorios"]:
            for sub in ["ropa", "zapatos", "accesorios", "video"]:
                vdir = cand / g / sub
                if not vdir.exists():
                    continue
                for f in vdir.rglob("*"):
                    if f.is_file():
                        ext = f.suffix.lower()
                        if ext != ".mp4":
                            continue
                        cat_ok = (category is None or g == category)
                        if not cat_ok:
                            continue
                        rel = str(f.relative_to(cand).as_posix())
                        prefix = "/images/images/" if nested else "/images/"
                        items.append({"category": g, "path": f"{prefix}{rel}"})
    return items

@app.post("/images-dedupe")
def images_dedupe():
    base = resolve_images_base()
    nested_root = base / "images"
    deleted = []
    kept = []
    # Caso 1: duplicados entre nested y base con mismo path relativo y mismo hash -> borrar nested
    for g in ["hombre", "mujer", "accesorios"]:
        for sub in ["ropa", "zapatos", "accesorios"]:
            bdir = base / g / sub
            ndir = nested_root / g / sub
            if not ndir.exists():
                continue
            for nf in ndir.rglob("*"):
                if not nf.is_file():
                    continue
                rel = nf.relative_to(nested_root)
                bf = base / rel
                if bf.exists() and bf.is_file():
                    try:
                        h1 = hashlib.sha256(bf.read_bytes()).hexdigest()
                        h2 = hashlib.sha256(nf.read_bytes()).hexdigest()
                    except Exception:
                        h1 = f"{bf.stat().st_size}-{bf.name}"
                        h2 = f"{nf.stat().st_size}-{nf.name}"
                    if h1 == h2:
                        try:
                            nf.unlink()
                            deleted.append(str(nf))
                            kept.append(str(bf))
                        except Exception:
                            pass
    # Caso 2: duplicados dentro del mismo directorio exacto (mismo nombre) -> mantener el primero
    for root in [base, nested_root]:
        for g in ["hombre", "mujer", "accesorios"]:
            for sub in ["ropa", "zapatos", "accesorios"]:
                d = root / g / sub
                if not d.exists():
                    continue
                seen: Dict[str, Path] = {}
                for f in sorted(d.glob("*")):
                    if not f.is_file():
                        continue
                    name = f.name
                    if name not in seen:
                        seen[name] = f
                        kept.append(str(f))
                    else:
                        # borrar duplicado exacto por nombre si contenido coincide
                        try:
                            h1 = hashlib.sha256(seen[name].read_bytes()).hexdigest()
                            h2 = hashlib.sha256(f.read_bytes()).hexdigest()
                        except Exception:
                            h1 = f"{seen[name].stat().st_size}-{seen[name].name}"
                            h2 = f"{f.stat().st_size}-{f.name}"
                        if h1 == h2:
                            try:
                                f.unlink()
                                deleted.append(str(f))
                            except Exception:
                                pass
    return {"ok": True, "kept": len(set(kept)), "deleted": len(deleted)}

@app.post("/images-repair")
def images_repair():
    base = resolve_images_base()
    nested_root = base / "images"
    moved = []
    skipped = []
    if not nested_root.exists():
        return {"ok": True, "moved": 0, "skipped": 0}
    for g in ["hombre", "mujer", "accesorios"]:
        for sub in ["ropa", "zapatos", "accesorios"]:
            ndir = nested_root / g / sub
            if not ndir.exists():
                continue
            for nf in ndir.rglob("*"):
                if not nf.is_file():
                    continue
                rel = nf.relative_to(nested_root)
                dest = base / rel
                dest.parent.mkdir(parents=True, exist_ok=True)
                if dest.exists():
                    skipped.append(str(dest))
                    continue
                try:
                    nf.rename(dest)
                    moved.append(str(dest))
                except Exception:
                    skipped.append(str(dest))
    return {"ok": True, "moved": len(moved), "skipped": len(skipped)}

@app.post("/images-bootstrap")
def images_bootstrap():
    created = bootstrap_products_from_images()
    return {"ok": True, "created": created}

@app.get("/wishlist", response_model=List[Wishlist])
def list_wishlist(session_id: Optional[str] = None, user_id: Optional[str] = None):
    items = [Wishlist(**v) for v in DB["wishlists"].values()]
    if session_id:
        items = [w for w in items if w.session_id == session_id]
    if user_id:
        items = [w for w in items if w.user_id == user_id]
    return items

@app.post("/wishlist", response_model=Wishlist)
def create_wishlist(w: Wishlist):
    DB["wishlists"][w.id] = w.model_dump()
    return w

@app.post("/wishlist/{wid}/add/{pid}", response_model=Wishlist)
def wishlist_add(wid: str, pid: str):
    data = DB["wishlists"].get(wid)
    if not data:
        raise HTTPException(status_code=404, detail="Wishlist no encontrada")
    w = Wishlist(**data)
    if pid not in w.products:
        w.products.append(pid)
    DB["wishlists"][wid] = w.model_dump()
    return w

@app.delete("/wishlist/{wid}/remove/{pid}", response_model=Wishlist)
def wishlist_remove(wid: str, pid: str):
    data = DB["wishlists"].get(wid)
    if not data:
        raise HTTPException(status_code=404, detail="Wishlist no encontrada")
    w = Wishlist(**data)
    w.products = [x for x in w.products if x != pid]
    DB["wishlists"][wid] = w.model_dump()
    return w
