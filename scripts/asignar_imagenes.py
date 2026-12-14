"""
============================================
FERRETERÍA BANDERILLA — asignar_imagenes.py
============================================
Este script recorre la carpeta de imágenes,
busca cada producto por su SKU y actualiza
el productos.json con las rutas de imágenes.

INSTRUCCIONES:
1. Coloca este script en C:\\Users\\oscar\\mi-servidor\\
2. Asegúrate de que tus carpetas de imágenes estén en:
   C:\\Users\\oscar\\mi-servidor\\imagenes\\
3. Abre una terminal en esa carpeta y ejecuta:
   python asignar_imagenes.py
"""

import json
import os

# ── Rutas ──────────────────────────────────────────
CARPETA_IMAGENES = "imagenes"          # Carpeta con subcarpetas por producto
ARCHIVO_JSON     = "data/productos.json"    # Tu archivo de productos
# ───────────────────────────────────────────────────

# Extensiones de imagen válidas
EXTENSIONES = {'.jpg', '.jpeg', '.png', '.webp', '.gif'}

def es_imagen(nombre):
    _, ext = os.path.splitext(nombre)
    return ext.lower() in EXTENSIONES

# Cargar productos.json
print(f"📂 Cargando {ARCHIVO_JSON}...")
with open(ARCHIVO_JSON, 'r', encoding='utf-8') as f:
    productos = json.load(f)

# Crear índice de productos por SKU para búsqueda rápida
indice_sku = {}
for i, p in enumerate(productos):
    sku = str(p.get('sku', '')).strip()
    if sku:
        indice_sku[sku] = i

print(f"✅ {len(productos)} productos cargados")
print(f"✅ {len(indice_sku)} productos con SKU")

# Verificar que existe la carpeta de imágenes
if not os.path.isdir(CARPETA_IMAGENES):
    print(f"\n❌ No se encontró la carpeta '{CARPETA_IMAGENES}'")
    print("   Asegúrate de que existe: C:\\Users\\oscar\\mi-servidor\\imagenes\\")
    input("\nPresiona Enter para salir...")
    exit()

# Recorrer carpetas de imágenes
asignados = 0
no_encontrados = []

carpetas = [c for c in os.listdir(CARPETA_IMAGENES)
            if os.path.isdir(os.path.join(CARPETA_IMAGENES, c))]

print(f"\n🔍 Procesando {len(carpetas)} carpetas de imágenes...\n")

for carpeta in sorted(carpetas):
    ruta_carpeta = os.path.join(CARPETA_IMAGENES, carpeta)

    # Obtener todas las imágenes de la carpeta ordenadas
    archivos = sorted([
        f for f in os.listdir(ruta_carpeta)
        if es_imagen(f)
    ])

    if not archivos:
        continue

    # Buscar el producto por SKU (nombre de la carpeta)
    sku = str(carpeta).strip()
    if sku in indice_sku:
        idx = indice_sku[sku]

        # Generar rutas relativas para el JSON
        # Usa / en lugar de \ para que funcione en el navegador
        rutas = [
            f"imagenes/{carpeta}/{archivo}"
            for archivo in archivos
        ]

        # Asignar imagen principal y galería
        productos[idx]['imagen']   = rutas[0]       # Primera imagen = principal
        productos[idx]['imagenes'] = rutas           # Todas las imágenes

        asignados += 1
        print(f"  ✅ SKU {sku:10} → {len(rutas)} imagen(es)")
    else:
        no_encontrados.append(sku)

# Guardar productos.json actualizado
print(f"\n💾 Guardando {ARCHIVO_JSON}...")
with open(ARCHIVO_JSON, 'w', encoding='utf-8') as f:
    json.dump(productos, f, ensure_ascii=False, indent=2)

# Resumen final
print(f"""
============================================
✅ PROCESO COMPLETADO
============================================
  Carpetas procesadas : {len(carpetas)}
  Productos asignados : {asignados}
  SKUs no encontrados : {len(no_encontrados)}
============================================
""")

if no_encontrados:
    print("⚠️  Carpetas sin coincidencia en el JSON:")
    for sku in no_encontrados[:20]:
        print(f"   - {sku}")
    if len(no_encontrados) > 20:
        print(f"   ... y {len(no_encontrados) - 20} más")

input("\nPresiona Enter para salir...")