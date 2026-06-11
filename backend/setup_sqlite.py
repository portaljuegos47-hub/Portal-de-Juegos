import sqlite3

DB_NAME = "uppi_games_portable.db"

SQL_CREAR_TABLAS = """
create table if not exists usuarios (
    id_usuario integer primary key autoincrement,
    correo_institucional text unique not null,
    contrasena_hash text not null,
    nickname text not null,
    monedas integer default 0,
    experiencia integer default 0,
    rol text default 'estudiante',
    fecha_registro timestamp default current_timestamp,
    avatar text
);

create table if not exists juegos (
    id_juego integer primary key autoincrement,
    nombre text not null,
    categoria text,
    estado text default 'activo'
);

insert into juegos (nombre, categoria)
select 'UPPI PacMan', 'Arcade Clásico'
where not exists (select 1 from juegos where nombre = 'UPPI PacMan');

insert into juegos (nombre, categoria)
select 'Snake Coffee', 'Estrategia'
where not exists (select 1 from juegos where nombre = 'Snake Coffee');

create table if not exists puntajes (
    id_puntaje integer primary key autoincrement,
    id_usuario integer,
    id_juego integer,
    puntaje_maximo integer default 0,
    tiempo_jugado_minutos integer default 0,
    ultima_partida timestamp default current_timestamp,
    foreign key(id_usuario) references usuarios(id_usuario) on delete cascade,
    foreign key(id_juego) references juegos(id_juego) on delete cascade,
    unique(id_usuario, id_juego)
);

create table if not exists configuracion_banner (
    id integer primary key autoincrement,
    visible boolean default 1,
    etiqueta text,
    titulo text,
    descripcion text,
    color_fondo text default '#10b981'
);

create table if not exists transacciones_tienda (
    id_transaccion integer primary key autoincrement,
    id_usuario integer,
    item_canjeado text not null,
    costo_monedas integer not null,
    fecha_canje timestamp default current_timestamp,
    codigo_qr text unique not null,
    foreign key(id_usuario) references usuarios(id_usuario) on delete cascade
);

create table if not exists usuarios_favoritos (
    id_usuario integer,
    id_juego integer,
    agregado_el timestamp default current_timestamp,
    primary key(id_usuario, id_juego),
    foreign key(id_usuario) references usuarios(id_usuario) on delete cascade,
    foreign key(id_juego) references juegos(id_juego) on delete cascade
);

insert into configuracion_banner (visible, etiqueta, titulo, descripcion, color_fondo)
select 1, 'EVENTO ESPECIAL', 'TORNEO UPPI 2025', 'Demuestra que eres el mejor en PacMan y gana premios reales.', '#10b981'
where not exists (select 1 from configuracion_banner);
"""


def inicializar_sqlite():
    try:
        conexion = sqlite3.connect(DB_NAME)
        cursor = conexion.cursor()
        
        cursor.executescript(SQL_CREAR_TABLAS)
        conexion.commit()
        
        print("Base de datos creada")
        
        cursor.close()
        conexion.close()
    except Exception as e:
        print(f"Error al crear la base de datos: {e}")

if __name__ == "__main__":
    inicializar_sqlite()