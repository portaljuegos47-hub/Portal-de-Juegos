/* ESTADO GLOBAL Y CONFIGURACIÓN */
const dbResponse = {
    usuario: { nombre: "EstudianteUPPI", nivel: 15, rango: "Leyenda", monedas: 3500 }
};

const recursosJuegos = {
    1: { img: 'assets/PacMan.jpg', ruta: 'games/pacman/index.html' },
    2: { img: 'assets/snake.jpg', ruta: 'games/snake/index.html' },
    3: { img: 'assets/happy-chicken.jpg', ruta: 'games/happy-chicken/index.html' }
};

let avatarSeleccionadoTemporal = null; 

/* FUNCIONES DE INTERFAZ */
function cargarDatosUsuario() {
    const elementoNombre = document.querySelector('.user-name');
    if (elementoNombre) elementoNombre.textContent = dbResponse.usuario.nombre;

    const elementoMonedas = document.querySelector('.user-coins');
    if (elementoMonedas) elementoMonedas.textContent = dbResponse.usuario.monedas.toLocaleString() + " Monedas";
    
    const elementoNivel = document.querySelector('.level-card h2');
    if (elementoNivel) elementoNivel.textContent = "Nivel " + dbResponse.usuario.nivel;
    
    const elementoRango = document.querySelector('.level-card p');
    if (elementoRango) elementoRango.textContent = dbResponse.usuario.rango;
}

function configurarPestanas() {
    const botonesPestana = document.querySelectorAll('.tab-btn');
    botonesPestana.forEach(boton => {
        boton.addEventListener('click', (evento) => {
            botonesPestana.forEach(btn => btn.classList.remove('active'));
            evento.target.classList.add('active');
        });
    });
}

/* CARGA DE CONTENIDO DESDE API */
async function cargarJuegosDesdeAPI() {
    try {
        const respuesta = await fetch('http://127.0.0.1:8000/api/juegos');
        const data = await respuesta.json();
        const contenedor = document.querySelector('.games-grid');
        
        if (!contenedor) return;
        contenedor.innerHTML = ''; 
        
        data.juegos.forEach(juego => {
            const recursos = recursosJuegos[juego.id_juego]; 
            const tarjetaHTML = `
                <article class="game-card" data-id="${juego.id_juego}">
                    <i class="fa-regular fa-heart fav-icon" onclick="toggleFavorito(${juego.id_juego}, this)"></i>
                    <img src="${recursos.img}" alt="Portada de ${juego.nombre}" class="game-cover">
                    <div class="game-details">
                        <h3>${juego.nombre.toUpperCase()}</h3>
                        <p>${juego.categoria}</p>
                        <div class="card-actions">
                            <a href="${recursos.ruta}" class="btn-play">JUGAR</a>
                            <a href="#" class="btn-details">Ver Detalles</a>
                        </div>
                    </div>
                </article>
            `;
            contenedor.innerHTML += tarjetaHTML;
        });
    } catch (error) {
        console.error("Error al cargar juegos:", error);
    }
}

async function cargarBannerDesdeAPI() {
    try {
        const respuesta = await fetch('http://127.0.0.1:8000/api/banner');
        const config = await respuesta.json();
        const banner = document.getElementById('banner-promocional');
        
        if (!banner) return;
        
        if (config.visible) {
            banner.style.display = 'flex'; 
            document.getElementById('banner-etiqueta').textContent = config.etiqueta;
            document.getElementById('banner-titulo').textContent = config.titulo;
            document.getElementById('banner-desc').textContent = config.descripcion;
            banner.style.background = config.color_fondo || '#10b981';
        } else {
            banner.style.display = 'none';
        }
    } catch (error) {
        console.error("Error al cargar el banner:", error);
    }
}

/* AUTENTICACION Y SESION */
function inicializarRegistro() {
    const modalRegistro = document.getElementById('modal-registro');
    const btnAbrirRegistro = document.getElementById('btn-abrir-registro');
    const btnCerrarRegistro = document.getElementById('btn-cerrar-registro');
    const formRegistro = document.getElementById('form-registro');
    const msgErrorRegistro = document.getElementById('msg-error-registro');

    if (!modalRegistro || !btnAbrirRegistro) return;

    btnAbrirRegistro.addEventListener('click', () => modalRegistro.style.display = 'flex');
    btnCerrarRegistro.addEventListener('click', () => modalRegistro.style.display = 'none');
    window.addEventListener('click', (e) => {
        if (e.target === modalRegistro) modalRegistro.style.display = 'none';
    });

    formRegistro.addEventListener('submit', async (e) => {
        e.preventDefault(); 
        const btnSubmit = document.getElementById('btn-submit-registro');
        btnSubmit.textContent = 'CREANDO CUENTA...';
        msgErrorRegistro.textContent = ''; 
        
        const nuevoUsuario = {
            correo: document.getElementById('reg-correo').value,
            contrasena: document.getElementById('reg-password').value,
            nickname: document.getElementById('reg-nickname').value
        };
        
        try {
            const respuesta = await fetch('http://127.0.0.1:8000/api/registro', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(nuevoUsuario)
            });
            
            const data = await respuesta.json();
            
            if (respuesta.ok) {
                btnSubmit.textContent = '¡REGISTRO EXITOSO!';
                btnSubmit.style.background = '#8b5cf6'; 
                
                setTimeout(() => {
                    modalRegistro.style.display = 'none'; 
                    formRegistro.reset(); 
                    btnSubmit.textContent = 'REGISTRARME';
                    btnSubmit.style.background = 'var(--color-acento)';
                    alert("¡Cuenta creada con éxito! Ya puedes iniciar sesión.");
                }, 2000);
            } else {
                msgErrorRegistro.textContent = data.detail || "Error al registrarte.";
                btnSubmit.textContent = 'REGISTRARME';
            }
        } catch (error) {
            msgErrorRegistro.textContent = "Error de conexión con el servidor.";
            btnSubmit.textContent = 'REGISTRARME';
        }
    });
}

function inicializarLogin() {
    const modalLogin = document.getElementById('modal-login');
    const btnAbrirLogin = document.getElementById('btn-abrir-login');
    const btnCerrarLogin = document.getElementById('btn-cerrar-login');
    const formLogin = document.getElementById('form-login');
    const msgErrorLogin = document.getElementById('msg-error-login');

    if (!modalLogin || !btnAbrirLogin) return;

    btnAbrirLogin.addEventListener('click', () => modalLogin.style.display = 'flex');
    btnCerrarLogin.addEventListener('click', () => modalLogin.style.display = 'none');
    window.addEventListener('click', (e) => {
        if (e.target === modalLogin) modalLogin.style.display = 'none';
    });

    formLogin.addEventListener('submit', async (e) => {
        e.preventDefault();
        const btnSubmit = document.getElementById('btn-submit-login');
        btnSubmit.textContent = 'VERIFICANDO...';
        msgErrorLogin.textContent = '';

        const credenciales = {
            correo: document.getElementById('login-correo').value,
            contrasena: document.getElementById('login-password').value
        };

        try {
            const respuesta = await fetch('http://127.0.0.1:8000/api/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(credenciales)
            });

            const data = await respuesta.json();

            if (respuesta.ok) {
                btnSubmit.textContent = 'Sesion iniciada';
                btnSubmit.style.background = '#8b5cf6'; 
                
                localStorage.setItem('usuarioUPPI', JSON.stringify(data.usuario));

                setTimeout(() => {
                    modalLogin.style.display = 'none';
                    formLogin.reset();
                    btnSubmit.textContent = 'Iniciar Sesion';
                    btnSubmit.style.background = 'var(--color-acento)';
                    verificarSesion(); 
                }, 1500);
            } else {
                msgErrorLogin.textContent = data.detail || "Credenciales incorrectas.";
                btnSubmit.textContent = 'Credenciales incorrectas';
            }
        } catch (error) {
            msgErrorLogin.textContent = "Error al conectar con el servidor.";
            btnSubmit.textContent = 'Iniciar Sesion';
        }
    });
}

function verificarSesion() {
    const usuarioGuardado = localStorage.getItem('usuarioUPPI');
    
    const vistaInvitado = document.getElementById('vista-invitado');
    const vistaUsuario = document.getElementById('vista-usuario');
    const perfilNombre = document.getElementById('perfil-nombre');
    const sidebarPerfil = document.getElementById('sidebar-perfil');
    const sidebarNickname = document.getElementById('sidebar-nickname');
    const menuLogout = document.getElementById('menu-logout');
    const widgetsPrivados = document.getElementById('widgets-privados');
    const codigoInvitacion = document.getElementById('codigo-invitacion');

    if (usuarioGuardado) {
        const usuario = JSON.parse(usuarioGuardado);
        
        if (vistaUsuario) vistaUsuario.style.display = 'flex';
        if (sidebarPerfil) sidebarPerfil.style.display = 'block';
        if (menuLogout) menuLogout.style.display = 'block';
        if (widgetsPrivados) widgetsPrivados.style.display = 'block';
        if (vistaInvitado) vistaInvitado.style.display = 'none';
        
        if (perfilNombre) perfilNombre.textContent = usuario.nickname;
        if (sidebarNickname) sidebarNickname.textContent = usuario.nickname;
        if (codigoInvitacion) codigoInvitacion.textContent = `UPPI-${usuario.nickname.toUpperCase()}`;
        
        if (usuario.avatar) {
            const imgHeader = document.getElementById('avatar-header');
            const imgSidebar = document.getElementById('avatar-sidebar');
            if (imgHeader) imgHeader.src = usuario.avatar;
            if (imgSidebar) imgSidebar.src = usuario.avatar;
        }

        actualizarBarraXP(usuario.puntos);
        const elementoMonedas = document.getElementById('perfil-monedas');
        if (elementoMonedas) {
            elementoMonedas.textContent = (usuario.monedas || 0) + " Monedas";
        }
        
    } else {
        if (vistaInvitado) vistaInvitado.style.display = 'flex';
        if (vistaUsuario) vistaUsuario.style.display = 'none';
        if (sidebarPerfil) sidebarPerfil.style.display = 'none';
        if (menuLogout) menuLogout.style.display = 'none';
        if (widgetsPrivados) widgetsPrivados.style.display = 'none';
    }
}

function cerrarSesion() {
    localStorage.removeItem('usuarioUPPI');
    window.location.reload();
}

/* GESTION DE AVATARS */
function abrirModalAvatar() {
    document.getElementById('modal-avatar').style.display = 'flex';
}

function cerrarModalAvatar() {
    document.getElementById('modal-avatar').style.display = 'none';
}

function seleccionarAvatar(elementoImagen) {
    const opciones = document.querySelectorAll('.avatar-option');
    opciones.forEach(img => img.classList.remove('active'));
    
    elementoImagen.classList.add('active');
    avatarSeleccionadoTemporal = elementoImagen.src;
}

const inputFotoLocal = document.getElementById('input-foto-local');
if (inputFotoLocal) {
    inputFotoLocal.addEventListener('change', function(evento) {
        const archivo = evento.target.files[0];
        
        if (archivo) {
            const limiteEnBytes = 2 * 1024 * 1024;
            
            if (archivo.size > limiteEnBytes) {
                alert("Imagen demasiado grande. Elige una menor a 2 MB.");
                this.value = '';
                return;
            }
            const lector = new FileReader();
            lector.onload = function(e) {
                avatarSeleccionadoTemporal = e.target.result;
                document.querySelectorAll('.avatar-option').forEach(img => img.classList.remove('active'));
            }
            lector.readAsDataURL(archivo);
        }
    });
}

async function guardarAvatar() {
    if (!avatarSeleccionadoTemporal) {
        alert("Por favor, selecciona o sube una imagen primero.");
        return;
    }

    const usuarioGuardado = localStorage.getItem('usuarioUPPI');
    if (!usuarioGuardado) {
        alert("Debes iniciar sesión para guardar tu avatar.");
        return;
    }
    
    const usuario = JSON.parse(usuarioGuardado);
    const btnSubmit = document.querySelector('#modal-avatar .btn-submit');
    const textoOriginal = btnSubmit.textContent;
    btnSubmit.textContent = "GUARDANDO EN SERVIDOR...";

    try {
        const respuesta = await fetch('http://127.0.0.1:8000/api/usuario/avatar', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                correo: usuario.correo,
                avatar: avatarSeleccionadoTemporal
            })
        });

        if (respuesta.ok) {
            const imgHeader = document.getElementById('avatar-header');
            const imgSidebar = document.getElementById('avatar-sidebar');
            if (imgHeader) imgHeader.src = avatarSeleccionadoTemporal;
            if (imgSidebar) imgSidebar.src = avatarSeleccionadoTemporal;

            usuario.avatar = avatarSeleccionadoTemporal;
            localStorage.setItem('usuarioUPPI', JSON.stringify(usuario));

            btnSubmit.textContent = "¡GUARDADO!";
            btnSubmit.style.background = "#8b5cf6"; 
            
            setTimeout(() => {
                cerrarModalAvatar();
                btnSubmit.textContent = textoOriginal;
                btnSubmit.style.background = "var(--color-acento)";
            }, 1500);
        }
    } catch (error) {
        console.error("Error al guardar en BD:", error);
        alert("Error al conectar con el servidor.");
        btnSubmit.textContent = textoOriginal;
    }
}

/* SISTEMA DE PROGRESIÓN Y PUNTUACIÓN */
async function reportarPuntajeFinal(puntosDelJuego) {
    const usuarioGuardado = localStorage.getItem('usuarioUPPI');
    if (!usuarioGuardado) return; 

    const usuario = JSON.parse(usuarioGuardado);
    
    try {
        const respuesta = await fetch('http://127.0.0.1:8000/api/usuario/sumar-puntos', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                correo: usuario.correo,
                puntos_ganados: puntosDelJuego
            })
        });

        if (respuesta.ok) {
            const data = await respuesta.json();
            
            usuario.puntos = data.puntos_totales;
            usuario.rango = data.rango;
            usuario.monedas = data.monedas_totales; 
            localStorage.setItem('usuarioUPPI', JSON.stringify(usuario));

            actualizarBarraXP(data.puntos_totales);
            
            const elementoMonedas = document.getElementById('perfil-monedas');
            if (elementoMonedas) {
                elementoMonedas.textContent = data.monedas_totales + " Monedas";
            }
        }
    } catch (error) {
        console.error("Error al guardar el puntaje:", error);
    }
}

function actualizarBarraXP(puntosTotales) {
    puntosTotales = puntosTotales || 0;
    
    let xpBase = 0;
    let limiteSiguiente = 1000;
    let nombreRango = "NOVATO";

    if (puntosTotales < 1000) {
        nombreRango = "NOVATO";
        xpBase = 0;
        limiteSiguiente = 1000;
    } else if (puntosTotales < 5000) {
        nombreRango = "AFICIONADO";
        xpBase = 1000;
        limiteSiguiente = 5000;
    } else if (puntosTotales < 15000) {
        nombreRango = "RETADOR";
        xpBase = 5000;
        limiteSiguiente = 15000;
    } else if (puntosTotales < 50000) {
        nombreRango = "VETERANO";
        xpBase = 15000;
        limiteSiguiente = 50000;
    } else if (puntosTotales < 100000) {
        nombreRango = "EXPERTO";
        xpBase = 50000;
        limiteSiguiente = 100000;
    } else if (puntosTotales < 250000) {
        nombreRango = "MAESTRO";
        xpBase = 100000;
        limiteSiguiente = 250000;
    } else if (puntosTotales < 500000) {
        nombreRango = "GRAN MAESTRO";
        xpBase = 250000;
        limiteSiguiente = 500000;
    } else if (puntosTotales < 1000000) {
        nombreRango = "CAMPEÓN";
        xpBase = 500000;
        limiteSiguiente = 1000000;
    } else {
        nombreRango = "LEYENDA";
        xpBase = 1000000;
        limiteSiguiente = 1000000;
    }

    const badgeRango = document.getElementById('sidebar-rango');
    if (badgeRango) badgeRango.textContent = "RANGO " + nombreRango;

    const txtActual = document.getElementById('xp-actual');
    const txtSiguiente = document.getElementById('xp-siguiente');
    const barraProgreso = document.getElementById('xp-barra-progreso');

    if (txtActual) txtActual.textContent = puntosTotales.toLocaleString() + " XP";
    
    if (puntosTotales >= 1000000) {
        if (txtSiguiente) txtSiguiente.textContent = "¡NIVEL MÁXIMO!";
        if (barraProgreso) barraProgreso.style.width = '100%';
    } else {
        if (txtSiguiente) txtSiguiente.textContent = "/ " + limiteSiguiente.toLocaleString() + " XP";
        
        let puntosEnNivel = puntosTotales - xpBase;
        let puntosNecesarios = limiteSiguiente - xpBase;
        let porcentaje = (puntosEnNivel / puntosNecesarios) * 100;
        
        if (barraProgreso) barraProgreso.style.width = porcentaje + '%';
    }
}

function actualizarUI_Puntos(puntos, rango) {
    const elementoMonedas = document.getElementById('perfil-monedas');
    if (elementoMonedas) elementoMonedas.textContent = `${puntos} Pts`;
    actualizarBarraXP(puntos);
}

/* INICIALIZADOR PRINCIPAL */
document.addEventListener('DOMContentLoaded', async () => {
    cargarDatosUsuario();
    configurarPestanas();
    await cargarJuegosDesdeAPI();
    cargarBannerDesdeAPI();
    
    inicializarRegistro(); 
    inicializarLogin(); 
    verificarSesion();  
    
    inicializarConfiguracion();
    if(localStorage.getItem('usuarioUPPI')) {
        await cargarFavoritosAPI();
    }
});

/* SISTEMA DE TIENDA */
function abrirTienda() {
    document.getElementById('modal-tienda').style.display = 'flex';
    document.getElementById('msg-tienda').textContent = '';
}

function cerrarTienda() {
    document.getElementById('modal-tienda').style.display = 'none';
}

async function comprarArticulo(nombreItem, costo) {
    const usuarioGuardado = localStorage.getItem('usuarioUPPI');
    const msgTienda = document.getElementById('msg-tienda');
    
    if (!usuarioGuardado) {
        msgTienda.style.color = '#ef4444';
        msgTienda.textContent = "Debes iniciar sesión para comprar.";
        return;
    }
    
    const usuario = JSON.parse(usuarioGuardado);
    msgTienda.style.color = '#9ca3af';
    msgTienda.textContent = "Procesando compra...";

    try {
        const respuesta = await fetch('http://127.0.0.1:8000/api/tienda/comprar', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                correo: usuario.correo,
                item_nombre: nombreItem,
                costo: costo
            })
        });

        const data = await respuesta.json();

        if (respuesta.ok) {
            msgTienda.style.color = '#10b981'; 
            msgTienda.innerHTML = `¡Compraste <b>${nombreItem}</b>! Tu código es: <b>${data.codigo_qr}</b>`;
            
            usuario.monedas = data.monedas_restantes;
            localStorage.setItem('usuarioUPPI', JSON.stringify(usuario));
            
            const elementoMonedas = document.getElementById('perfil-monedas');
            if (elementoMonedas) elementoMonedas.textContent = data.monedas_restantes + " Monedas";
            
        } else {
            msgTienda.style.color = '#ef4444'; 
            msgTienda.textContent = data.detail;
        }
    } catch (error) {
        console.error("Error al comprar:", error);
        msgTienda.style.color = '#ef4444';
        msgTienda.textContent = "Error de conexión con el servidor.";
    }
}

/* SISTEMA DE CLASIFICACIÓN GLOBAL */
function abrirClasificacion() {
    document.getElementById('modal-clasificacion').style.display = 'flex';
    cargarClasificacion();
}

function cerrarClasificacion() {
    document.getElementById('modal-clasificacion').style.display = 'none';
}

async function cargarClasificacion() {
    const lista = document.getElementById('lista-clasificacion');
    lista.innerHTML = '<li style="text-align:center; color:#9ca3af; padding: 20px;">Cargando clasificación...</li>';
    
    try {
        const respuesta = await fetch('http://127.0.0.1:8000/api/clasificacion');
        const data = await respuesta.json();
        
        lista.innerHTML = '';
        
        data.clasificacion.forEach((jugador, index) => {
            const puesto = index + 1;
            let colorPuesto = '#9ca3af'; 
            
            if (puesto === 1) colorPuesto = '#fbbf24';
            else if (puesto === 2) colorPuesto = '#cbd5e1';
            else if (puesto === 3) colorPuesto = '#b45309';

            const li = document.createElement('li');
            li.className = 'leaderboard-item';
            
            li.innerHTML = `
                <div class="rank-info">
                    <span class="rank-number" style="color: ${colorPuesto};">#${puesto}</span>
                    <div>
                        <span class="player-name">${jugador.nickname}</span>
                        <span class="player-rank">${jugador.rango}</span>
                    </div>
                </div>
                <span class="player-xp">${jugador.experiencia} XP</span>
            `;
            
            lista.appendChild(li);
        });
        
    } catch (error) {
        lista.innerHTML = '<li style="text-align:center; color:#ef4444; padding: 20px;">Error de conexión.</li>';
    }
}

function sincronizarXPBaseDeDatos(puntosNuevos) {
    const modalClasificacion = document.getElementById('modal-clasificacion');
    if (modalClasificacion && modalClasificacion.style.display === 'flex') {
        cargarClasificacion(); 
    }
}

/* === FAVORITOS === */
window.juegosFavoritos = [];

async function cargarFavoritosAPI() {
    const usuarioGuardado = localStorage.getItem('usuarioUPPI');
    if (!usuarioGuardado) return;
    const usuario = JSON.parse(usuarioGuardado);
    
    try {
        const respuesta = await fetch(`http://127.0.0.1:8000/api/favoritos/${usuario.correo}`);
        const data = await respuesta.json();
        window.juegosFavoritos = data.favoritos || [];
        marcarFavoritosEnUI();
    } catch(err) { console.error("Error al cargar favoritos", err); }
}

function marcarFavoritosEnUI() {
    const cards = document.querySelectorAll('.game-card');
    cards.forEach(card => {
        const id_juego = parseInt(card.getAttribute('data-id'));
        const icon = card.querySelector('.fav-icon');
        if (window.juegosFavoritos.includes(id_juego)) {
            icon.classList.remove('fa-regular');
            icon.classList.add('fa-solid');
        } else {
            icon.classList.remove('fa-solid');
            icon.classList.add('fa-regular');
        }
    });
}

async function toggleFavorito(id_juego, elemento_icono) {
    const usuarioGuardado = localStorage.getItem('usuarioUPPI');
    if (!usuarioGuardado) {
        alert("¡Debes iniciar sesión para guardar favoritos!");
        return;
    }
    const usuario = JSON.parse(usuarioGuardado);
    
    try {
        const respuesta = await fetch('http://127.0.0.1:8000/api/favoritos', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ correo: usuario.correo, id_juego: id_juego })
        });
        const data = await respuesta.json();
        
        if (data.accion === "agregado") {
            window.juegosFavoritos.push(id_juego);
            elemento_icono.classList.remove('fa-regular');
            elemento_icono.classList.add('fa-solid');
        } else {
            window.juegosFavoritos = window.juegosFavoritos.filter(id => id !== id_juego);
            elemento_icono.classList.remove('fa-solid');
            elemento_icono.classList.add('fa-regular');
        }
        
    } catch (err) { alert("Error al conectar con el servidor."); }
}

function mostrarFavoritos() {
    const usuarioGuardado = localStorage.getItem('usuarioUPPI');
    if (!usuarioGuardado) {
        alert("¡Inicia sesión para ver tus Favoritos!");
        return;
    }
    
    document.getElementById('tab-todos').classList.remove('active');
    document.getElementById('tab-favoritos').classList.add('active');
    document.getElementById('tab-favoritos').style.display = 'inline-block';
    
    const cards = document.querySelectorAll('.game-card');
    cards.forEach(card => {
        const id = parseInt(card.getAttribute('data-id'));
        if (window.juegosFavoritos.includes(id)) {
            card.style.display = 'block';
        } else {
            card.style.display = 'none';
        }
    });
}

function mostrarTodosJuegos() {
    document.getElementById('tab-favoritos').style.display = 'none';
    document.getElementById('tab-favoritos').classList.remove('active');
    document.getElementById('tab-todos').classList.add('active');
    const cards = document.querySelectorAll('.game-card');
    cards.forEach(card => card.style.display = 'block');
}

/* === CONFIGURACION === */
function abrirConfiguracion() {
    document.getElementById('modal-configuracion').style.display = 'flex';
}

function inicializarConfiguracion() {
    const modalConf = document.getElementById('modal-configuracion');
    const btnCerrar = document.getElementById('btn-cerrar-config');
    const toggleOscuro = document.getElementById('toggle-oscuro');
    const toggleSonido = document.getElementById('toggle-sonido');
    
    if(!modalConf) return;

    btnCerrar.addEventListener('click', () => modalConf.style.display = 'none');
    window.addEventListener('click', (e) => {
        if(e.target === modalConf) modalConf.style.display = 'none';
    });

    const esOscuro = localStorage.getItem('uppi_darkmode') === 'true';
    if(esOscuro) {
        document.body.classList.add('dark-theme');
        toggleOscuro.checked = true;
    }
    
    toggleOscuro.addEventListener('change', (e) => {
        if(e.target.checked) {
            document.body.classList.add('dark-theme');
            localStorage.setItem('uppi_darkmode', 'true');
        } else {
            document.body.classList.remove('dark-theme');
            localStorage.setItem('uppi_darkmode', 'false');
        }
    });
}
