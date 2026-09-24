// 1. INICIALIZAR MEMORIA: Buscamos gastos previos o creamos una lista vacía
let movimientos = JSON.parse(localStorage.getItem("misMovimientos")) || [];

// 2. IDENTIFICAR ELEMENTOS: Conectamos JavaScript con el HTML
const formulario = document.getElementById("form-movimiento");
const listaUI = document.getElementById("lista-movimientos");

// 3. ALGORITMO DE GUARDADO: Qué pasa al pulsar "Guardar Movimiento"
// Pega aquí la URL larga que te dio Google Apps Script
const URL_NUBE = "https://script.google.com/macros/s/AKfycbzZVzxbEfjZVPkVVc0GGsu00lf4oxHJxRllcv9KzowD03USgq7bMWIUqduZIk3JzPlaMw/exec";

// 3. ALGORITMO DE GUARDADO EN LA NUBE Y LOCAL (CON PRORRATEO)
formulario.addEventListener("submit", async function(evento) {
    evento.preventDefault();
    
    const botonGuardar = formulario.querySelector("button");
    botonGuardar.textContent = "Enviando a la nube...";

    // 1. Extraemos los datos matemáticos y calculamos la cuota
    const meses = parseInt(document.getElementById("meses").value);
    const cantidadTotal = parseFloat(document.getElementById("cantidad").value);
    const cantidadCuota = (cantidadTotal / meses).toFixed(2);
    const fechaInicial = new Date(document.getElementById("fecha").value);
    
    let movimientosGenerados = [];

    // 2. Bucle generador de cuotas
    for (let i = 0; i < meses; i++) {
        let fechaCuota = new Date(fechaInicial);
        fechaCuota.setMonth(fechaInicial.getMonth() + i); 
        
        movimientosGenerados.push({
            id: Date.now() + i, 
            tipo: document.getElementById("tipo").value,
            cantidad: parseFloat(cantidadCuota),
            descripcion: document.getElementById("descripcion").value + (meses > 1 ? ` (${i+1}/${meses})` : ""),
            fecha: fechaCuota.toLocaleDateString('es-ES'), 
            categoria: document.getElementById("categoria").value,
            subcategoria: document.getElementById("subcategoria").value,
            metodoPago: document.getElementById("metodo-pago").value
        });
    }

    // 3. Guardado local de todas las cuotas generadas
    movimientos.push(...movimientosGenerados);
    localStorage.setItem("misMovimientos", JSON.stringify(movimientos));

    // 4. Envío múltiple a la nube
    try {
        for (let mov of movimientosGenerados) {
            await fetch(URL_NUBE, { 
                method: "POST", 
                body: JSON.stringify(mov) 
            });
        }
        formulario.reset();
        document.getElementById("meses").value = 1; // Reseteamos el campo a 1 mes por defecto
        mostrarMovimientos();
    } catch (error) {
        console.error("Error de conexión:", error);
        alert("No se pudo conectar con la base de datos.");
    } finally {
        botonGuardar.textContent = "Guardar Movimiento";
    }
});

// 4. ALGORITMO DE VISUALIZACIÓN: Dibujar los datos en la pantalla
function mostrarMovimientos() {
    // Primero borramos la lista visual para no duplicar datos
    listaUI.innerHTML = "";

    // Recorremos nuestra lista de datos y creamos un elemento HTML por cada uno
    movimientos.forEach(function(mov) {
        const elementoLista = document.createElement("li");
        
        // Formateamos el texto dependiendo de si es ingreso (+) o gasto (-)
        const signo = mov.tipo === "gasto" ? "-" : "+";
        elementoLista.textContent = `${signo}${mov.cantidad}€ | ${mov.categoria} (${mov.metodoPago})`;
        
        // Añadimos el elemento a la pantalla
        listaUI.appendChild(elementoLista);
    });
}

// 5. ARRANQUE: Mostrar los movimientos almacenados al abrir la app
mostrarMovimientos();


// 6. CONFIGURACIÓN DINÁMICA (REQ-04 y REQ-05)
let misAjustes = JSON.parse(localStorage.getItem("ajustesApp")) || {
    categoriasGasto: {
        "Alimentación": ["Supermercado", "Restaurantes", "Cafetería"],
        "Ocio": ["Copas", "Cervezas", "Entrada", "Taxi", "Refrescos"],
        "Vivienda": ["Alquiler", "Luz", "Agua"],
        "Deporte": ["Gimnasio", "Suplementos", "PadelTenis", "Ropa/Zapatillas"],
        "Transporte": ["Gasolina", "Metro", "Renfe", "Alsa", "Avion", "Otros"],
        "Utilidades": ["Muebles", "Decoracion", "Tecnología", "Ropa", "Zapatillas"],
        "Regalos": ["Regalos", "Invitar copas", "Invitar cerveza", "Invitar comida"],
        "Otros": ["Otros", "Apuestas"]
    },
    categoriasIngreso: {
        "Salario": ["Nómina mensual", "Paga extra"],
        "Propina": ["Abuela", "Padres"]
    },
    metodosPago: ["Tarjeta Cajamar", "EdenRed", "Tarjeta padres", "Cuenta Cajamar", "Efectivo","//INGRESO//"]
};

// 7. ALGORITMO DE POBLACIÓN Y DEPENDENCIA DE MENÚS
function cargarMenus() {
    const selectTipo = document.getElementById("tipo");
    const selectCategoria = document.getElementById("categoria");
    const selectSubcategoria = document.getElementById("subcategoria");
    const selectMetodo = document.getElementById("metodo-pago");

    selectMetodo.innerHTML = "";
    misAjustes.metodosPago.forEach(m => selectMetodo.appendChild(new Option(m, m)));

    function actualizarCategorias() {
        selectCategoria.innerHTML = "";
        const diccionario = selectTipo.value === "gasto" ? misAjustes.categoriasGasto : misAjustes.categoriasIngreso;
        
        Object.keys(diccionario).forEach(cat => selectCategoria.appendChild(new Option(cat, cat)));
        actualizarSubcategorias();
    }

    function actualizarSubcategorias() {
        selectSubcategoria.innerHTML = "";
        const diccionario = selectTipo.value === "gasto" ? misAjustes.categoriasGasto : misAjustes.categoriasIngreso;
        const subcategorias = diccionario[selectCategoria.value] || [];
        
        subcategorias.forEach(sub => selectSubcategoria.appendChild(new Option(sub, sub)));
    }

    selectTipo.addEventListener("change", actualizarCategorias);
    selectCategoria.addEventListener("change", actualizarSubcategorias);
    
    actualizarCategorias();
}

cargarMenus();

const botonSincronizar = document.getElementById("btn-sincronizar");

botonSincronizar.addEventListener("click", async function() {
    botonSincronizar.textContent = "Cargando...";

    try {
        // Ejecutamos una petición de lectura (GET) a tu URL secreta
        const respuesta = await fetch(URL_NUBE);
        const datosNube = await respuesta.json();

        // Actualizamos la variable principal y el localStorage
        movimientos = datosNube;
        localStorage.setItem("misMovimientos", JSON.stringify(movimientos));

        // Refrescamos la pantalla para mostrar los datos recién bajados
        mostrarMovimientos();

    } catch (error) {
        console.error("Error al descargar:", error);
        alert("Fallo de conexión con la nube.");
    } finally {
        botonSincronizar.textContent = "🔄 Cargar desde Excel";
    }
});
