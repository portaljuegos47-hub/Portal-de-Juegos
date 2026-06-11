from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import sqlite3
from pydantic import BaseModel
from passlib.context import CryptContext
import random
import uuid
app = FastAPI(title="UPPI GAMES API (Portable)", version="1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], 
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

DB_NAME = "uppi_games_portable.db"

def obtener_conexion():
    """Crea una conexión a SQLite y permite leer los datos como diccionarios"""
    conexion = sqlite3.connect(DB_NAME)
    conexion.row_factory = sqlite3.Row
    return conexion

class UsuarioRegistro(BaseModel):
    correo: str
    contrasena: str
    nickname: str

class UsuarioLogin(BaseModel):
    correo: str
    contrasena: str

class UsuarioAvatar(BaseModel):
    correo: str
    avatar: str

class NuevoPuntaje(BaseModel):
    correo: str
    puntos_ganados: int

class BannerConfig(BaseModel):
    visible: bool
    etiqueta: str
    titulo: str
    descripcion: str
    color_fondo: str

class SolicitudCompra(BaseModel):
    correo: str
    item_nombre: str
    costo: int

class Favorito(BaseModel):
    correo: str
    id_juego: int

def calcular_rango(puntos: int):
    if puntos == None: return "Novato"
    if puntos < 1000: return "Novato"
    elif puntos < 5000: return "Aficionado"
    elif puntos < 15000: return "Retador"
    elif puntos < 50000: return "Veterano"
    elif puntos < 100000: return "Experto"
    elif puntos < 250000: return "Maestro"
    elif puntos < 500000: return "Gran Maestro"
    elif puntos < 1000000: return "Campeón"
    else: return "Leyenda"


@app.get("/")
def ruta_principal():
    return {"mensaje": "¡El servidor Portable de UPPI GAMES está corriendo!"}

@app.get("/test-db")
def probar_base_datos():
    try:
        conexion = obtener_conexion()
        cursor = conexion.cursor()
        cursor.execute("select sqlite_version();")
        version_db = cursor.fetchone()
        cursor.close()
        conexion.close()
        return {"estado": "Conexión SQLite Exitosa 🚀", "version": version_db[0]}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Fallo en la conexión: {str(e)}")

@app.post("/api/registro")
def registrar_usuario(usuario: UsuarioRegistro):
    try:
        conexion = obtener_conexion()
        cursor = conexion.cursor()
        
        hash_contrasena = pwd_context.hash(usuario.contrasena)
        
        avatares = [
            "https://api.dicebear.com/7.x/bottts/svg?seed=Felix",
            "https://api.dicebear.com/7.x/bottts/svg?seed=Aneka",
            "https://api.dicebear.com/7.x/bottts/svg?seed=Jasper"
        ]
        avatar_auto = random.choice(avatares)
        
        cursor.execute(
            """
            insert into usuarios (correo_institucional, contrasena_hash, nickname, avatar) 
            values (?, ?, ?, ?) returning id_usuario;
            """,
            (usuario.correo, hash_contrasena, usuario.nickname, avatar_auto)
        )
        nuevo_id = cursor.fetchone()[0]
        conexion.commit() 
        
        cursor.close()
        conexion.close()
        
        return {"mensaje": "Usuario creado exitosamente", "id_usuario": nuevo_id}
        
    except sqlite3.IntegrityError:
        raise HTTPException(status_code=400, detail="Este correo ya está registrado.")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/login")
def iniciar_sesion(usuario: UsuarioLogin):
    try:
        conexion = obtener_conexion()
        cursor = conexion.cursor()
        
        cursor.execute("select * from usuarios where correo_institucional = ?", (usuario.correo,))
        user_db = cursor.fetchone()
        
        cursor.close()
        conexion.close()
        
        if not user_db or not pwd_context.verify(usuario.contrasena, user_db['contrasena_hash']):
            raise HTTPException(status_code=401, detail="Correo o contraseña incorrectos")
            
        return {
            "mensaje": "¡Login exitoso!", 
            "usuario": {
                "id": user_db['id_usuario'], 
                "correo": user_db['correo_institucional'], 
                "nickname": user_db['nickname'],
                "rol": user_db['rol'],
                "avatar": user_db['avatar'],
                "puntos": user_db['experiencia'],
                "monedas": user_db['monedas']
            }
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.put("/api/usuario/avatar")
def actualizar_avatar(datos: UsuarioAvatar):
    try:
        conexion = obtener_conexion()
        cursor = conexion.cursor()
        
        cursor.execute(
            "update usuarios set avatar = ? where correo_institucional = ?;",
            (datos.avatar, datos.correo)
        )
        conexion.commit()
        
        cursor.close()
        conexion.close()
        return {"mensaje": "Avatar actualizado en la base de datos"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/usuario/sumar-puntos")
def sumar_puntos(datos: NuevoPuntaje):
    try:
        conexion = obtener_conexion()
        cursor = conexion.cursor()
        
        monedas_ganadas = max(0, datos.puntos_ganados // 20) 
        
        cursor.execute(
            """
            update usuarios 
            set experiencia = coalesce(experiencia, 0) + ?,
                monedas = coalesce(monedas, 0) + ?
            where correo_institucional = ? 
            returning experiencia, monedas;
            """,
            (datos.puntos_ganados, monedas_ganadas, datos.correo)
        )
        
        resultado = cursor.fetchone()
        conexion.commit()
        cursor.close()
        conexion.close()
        
        if not resultado:
            raise HTTPException(status_code=404, detail="Usuario no encontrado")
            
        puntos_totales = resultado[0]
        monedas_totales = resultado[1]
        nuevo_rango = calcular_rango(puntos_totales)
        
        return {
            "puntos_totales": puntos_totales, 
            "monedas_totales": monedas_totales,
            "rango": nuevo_rango
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/juegos")
def obtener_juegos():
    try:
        conexion = obtener_conexion()
        cursor = conexion.cursor()
        
        cursor.execute("select id_juego, nombre, categoria, estado from juegos;")
        juegos = [dict(row) for row in cursor.fetchall()]
        
        cursor.close()
        conexion.close()
        
        return {"juegos": juegos}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error al obtener los juegos: {str(e)}")


@app.get("/api/banner")
def obtener_banner():
    try:
        conexion = obtener_conexion()
        cursor = conexion.cursor()
        
        cursor.execute("select * from configuracion_banner where id = 1;")
        banner = cursor.fetchone()
        
        cursor.close()
        conexion.close()
        
        return dict(banner) if banner else None
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.put("/api/banner")
def actualizar_banner(config: BannerConfig):
    try:
        conexion = obtener_conexion()
        cursor = conexion.cursor()
        
        cursor.execute(
            """
            update configuracion_banner 
            set visible = ?, etiqueta = ?, titulo = ?, descripcion = ?, color_fondo = ?
            where id = 1;
            """,
            (config.visible, config.etiqueta, config.titulo, config.descripcion, config.color_fondo)
        )
        conexion.commit()
        
        cursor.close()
        conexion.close()
        
        return {"mensaje": "¡Banner actualizado en tiempo real!"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/tienda/comprar")
def comprar_articulo(compra: SolicitudCompra):
    try:
        conexion = obtener_conexion()
        cursor = conexion.cursor()
        
        cursor.execute("select id_usuario, monedas from usuarios where correo_institucional = ?;", (compra.correo,))
        usuario = cursor.fetchone()
        
        if not usuario:
            raise HTTPException(status_code=404, detail="Usuario no encontrado")
            
        if usuario['monedas'] < compra.costo:
            raise HTTPException(status_code=400, detail="No tienes suficientes monedas para este artículo.")
            
        nuevas_monedas = usuario['monedas'] - compra.costo
        cursor.execute(
            "update usuarios set monedas = ? where id_usuario = ?;",
            (nuevas_monedas, usuario['id_usuario'])
        )
        
        codigo_generado = f"UPPI-{uuid.uuid4().hex[:8].upper()}"
        
        cursor.execute(
            """
            insert into transacciones_tienda (id_usuario, item_canjeado, costo_monedas, codigo_qr)
            values (?, ?, ?, ?);
            """,
            (usuario['id_usuario'], compra.item_nombre, compra.costo, codigo_generado)
        )
        
        conexion.commit()
        cursor.close()
        conexion.close()
        
        return {
            "mensaje": "¡Compra exitosa!", 
            "monedas_restantes": nuevas_monedas,
            "codigo_qr": codigo_generado
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/clasificacion")
def obtener_clasificacion():
    try:
        conexion = obtener_conexion()
        cursor = conexion.cursor()
        
        cursor.execute("select nickname, coalesce(experiencia, 0) as experiencia from usuarios order by experiencia desc;")
        usuarios = cursor.fetchall()
        
        cursor.close()
        conexion.close()
        
        clasificacion = []
        for u in usuarios:
            xp = u['experiencia']
            rango = calcular_rango(xp)
            
            clasificacion.append({
                "nickname": u['nickname'],
                "rango": rango,
                "experiencia": xp
            })
            
        return {"clasificacion": clasificacion}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/favoritos")
def toggle_favorito(datos: Favorito):
    try:
        conexion = obtener_conexion()
        cursor = conexion.cursor()
        
        cursor.execute("select id_usuario from usuarios where correo_institucional = ?;", (datos.correo,))
        usuario = cursor.fetchone()
        
        if not usuario:
            raise HTTPException(status_code=404, detail="Usuario no encontrado")
            
        cursor.execute("select * from usuarios_favoritos where id_usuario = ? and id_juego = ?;", (usuario['id_usuario'], datos.id_juego))
        existe = cursor.fetchone()
        
        if existe:
            cursor.execute("delete from usuarios_favoritos where id_usuario = ? and id_juego = ?;", (usuario['id_usuario'], datos.id_juego))
            accion = "eliminado"
        else:
            cursor.execute("insert into usuarios_favoritos (id_usuario, id_juego) values (?, ?);", (usuario['id_usuario'], datos.id_juego))
            accion = "agregado"
            
        conexion.commit()
        cursor.close()
        conexion.close()
        
        return {"mensaje": f"Juego {accion} de favoritos", "accion": accion}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/favoritos/{correo}")
def obtener_favoritos(correo: str):
    try:
        conexion = obtener_conexion()
        cursor = conexion.cursor()
        
        cursor.execute("""
            select uf.id_juego 
            from usuarios_favoritos uf
            join usuarios u on u.id_usuario = uf.id_usuario
            where u.correo_institucional = ?;
        """, (correo,))
        
        favoritos = [row['id_juego'] for row in cursor.fetchall()]
        
        cursor.close()
        conexion.close()
        
        return {"favoritos": favoritos}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))