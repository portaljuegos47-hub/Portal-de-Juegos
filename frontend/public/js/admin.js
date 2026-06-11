// 1. Cargar datos del banner al iniciar la página
window.addEventListener('DOMContentLoaded', async () => {
    try {
        const respuesta = await fetch('http://127.0.0.1:8000/api/banner');
        const config = await respuesta.json();
        
        if (config) {
            document.getElementById('admin-visible').checked = config.visible;
            document.getElementById('admin-etiqueta').value = config.etiqueta;
            document.getElementById('admin-titulo').value = config.titulo;
            document.getElementById('admin-desc').value = config.descripcion;
            document.getElementById('admin-color').value = config.color_fondo || '#10b981';
        }
    } catch (error) {
        console.error("Error al cargar los datos del banner:", error);
    }
});

// 2. Enviar cambios al servidor (PostgreSQL)
async function guardarCambiosAPI() {
    const boton = document.querySelector('.btn-submit');
    boton.textContent = "GUARDANDO...";

    const nuevaConfig = {
        visible: document.getElementById('admin-visible').checked,
        etiqueta: document.getElementById('admin-etiqueta').value,
        titulo: document.getElementById('admin-titulo').value,
        descripcion: document.getElementById('admin-desc').value,
        color_fondo: document.getElementById('admin-color').value
    };

    try {
        const respuesta = await fetch('http://127.0.0.1:8000/api/banner', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(nuevaConfig)
        });

        if(respuesta.ok) {
            boton.textContent = "¡CAMBIOS PUBLICADOS!";
            boton.style.background = "#8b5cf6"; // Cambia a morado al tener éxito
            
            setTimeout(() => {
                boton.textContent = "PUBLICAR CAMBIOS EN LA BASE DE DATOS";
                boton.style.background = "#10b981"; // Vuelve al verde original
            }, 2000);
        }
    } catch (error) {
        console.error("Error al guardar:", error);
        boton.textContent = "ERROR AL GUARDAR";
        boton.style.background = "#ef4444"; // Rojo de error
    }
}