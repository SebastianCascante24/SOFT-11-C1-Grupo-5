// HU-44 · Comportamiento y validación de registro de cursos.
// Los datos se guardan y consultan mediante la API (js/nucleo/api.js).
(() => {
  const form = document.getElementById("courseForm");
  const message = document.getElementById("globalMessage");
  const courseCode = document.getElementById("code");
  const courseName = document.getElementById("name");

  const get = (id) => document.getElementById(id);
  const value = (id) => get(id).value.trim();

// ==========================================
// CARGA DE ESCUELAS, CARRERAS Y CATÁLOGOS DESDE LA API
// ==========================================

const schoolSelect = get("school");
const careerSelect = get("career");

// Datos traídos de la API
let carrerasDisponibles = [];
let cursosExistentes = [];
let escuelasRegistradas = [];
let carrerasRegistradas = [];

// Pide una lista a la API. Si falla, avisa y devuelve una lista vacía.
async function cargarLista(ruta) {
    try {
        const datos = await Api.obtener(ruta);
        return Array.isArray(datos) ? datos : [];
    } catch (error) {
        console.error("Error cargando " + ruta, error);
        showMessage(`No se pudo cargar ${ruta}: ${error.message}`, "error");
        return [];
    }
}

function llenarSelect(select, registros, placeholder, vacio) {
    select.innerHTML = "";

    const opcionInicial = document.createElement("option");
    opcionInicial.value = "";
    opcionInicial.textContent = registros.length === 0 ? vacio : placeholder;
    select.appendChild(opcionInicial);

    registros.forEach(registro => {
        const option = document.createElement("option");
        option.value = registro.codigo;
        option.textContent = registro.nombre;
        select.appendChild(option);
    });
}

async function loadCatalogSelect(selectId, catalogId, placeholder) {
    const select = get(selectId);
    if (!select) return;

    const registros = await cargarLista(`/${catalogId}`);
    llenarSelect(
        select,
        registros.filter(registro => registro.activo !== false),
        placeholder,
        "No hay opciones registradas"
    );
}

async function loadSchools() {
    escuelasRegistradas = await cargarLista("/escuelas");
    llenarSelect(
        schoolSelect,
        escuelasRegistradas.filter(escuela => escuela.activo !== false),
        "Seleccione una escuela",
        "No hay escuelas registradas"
    );

    carrerasRegistradas = await cargarLista("/carreras");
    carrerasDisponibles = carrerasRegistradas.filter(carrera => carrera.activo !== false);

    loadCareers();
}

// Cargar carreras relacionadas con la escuela seleccionada
function loadCareers() {
    const selectedSchool = schoolSelect.value;

    careerSelect.innerHTML =
        '<option value="">Seleccione una carrera</option>';

    const filteredCareers = carrerasDisponibles.filter(career =>
        String(career.escuelaCodigo) === selectedSchool
    );

    filteredCareers.forEach(career => {
        const option = document.createElement("option");

        option.value = career.codigo;
        option.textContent = career.nombre;

        careerSelect.appendChild(option);
    });

    careerSelect.disabled = !selectedSchool || filteredCareers.length === 0;

    if (!selectedSchool) {
        careerSelect.innerHTML =
            '<option value="">Primero seleccione una escuela</option>';
    } else if (filteredCareers.length === 0) {
        careerSelect.innerHTML =
            '<option value="">No hay carreras para esta escuela</option>';
    }
}

// Actualizar las carreras cuando cambia la escuela
schoolSelect.addEventListener("change", () => {
    schoolSelect.querySelector("[data-historica]")?.remove();
    loadCareers();

    setError("school", "");
    setError("career", "");

    updateProgress();
});

function restaurarAsociacion(select, registros, codigo) {
    if (!codigo) return;
    if (!Array.from(select.options).some(opcion => opcion.value === codigo)) {
        const registro = registros.find(item => item.codigo === codigo);
        const opcion = new Option(`${registro?.nombre || codigo} (asociación actual)`, codigo);
        opcion.dataset.historica = "";
        select.add(opcion);
    }
    select.value = codigo;
}

  function showMessage(text, type = "info") {
    const clase = { error: "alert-danger", success: "alert-success", info: "alert-info" }[type] || "alert-info";
    message.textContent = text;
    message.className = `alert ${clase}`;
    message.hidden = false;
    message.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function clearMessage() {
    message.textContent = "";
    message.className = "alert";
    message.hidden = true;
  }

  function setError(id, text) {
    const element = get(id);
    const field = element.closest(".field");
    if (!field) return;
    element.classList.toggle("is-invalid", Boolean(text));
    const error = field.querySelector(".error-text");
    if (error) {
      error.textContent = text || "";
      error.classList.toggle("d-block", Boolean(text));
    }
    element.setAttribute("aria-invalid", text ? "true" : "false");
  }

  function clearErrors() {
    form.querySelectorAll(".field").forEach(field => {
      const error = field.querySelector(".error-text");
      if (error) {
        error.textContent = "";
        error.classList.remove("d-block");
      }
      const control = field.querySelector("input, select, textarea");
      if (control) {
        control.classList.remove("is-invalid");
        control.setAttribute("aria-invalid", "false");
      }
    });
  }

  function validateField(id, mode) {
    const el = get(id);
    const v = el.value.trim();
    let error = "";
    const required = mode === "submit" ||
      (mode === "draft" && ["school", "code", "name"].includes(id));
      if (mode === "draft" && !["school", "code", "name"].includes(id)) {
  setError(id, "");
  return true;
}

    if (required && !v) {
      const labels = {
        school: "Seleccione la escuela.", career: "Seleccione una carrera de la escuela.",
        code: "Ingrese el código del curso.", name: "Ingrese el nombre del curso.",
        powerName: "Ingrese el nombre en Power Accounts.", ecommerce: "Seleccione una opción.",
        currency: "Seleccione la moneda.", sfia: "Seleccione un área SFIA.", topic: "Seleccione una temática.",
        credits: "Ingrese un número de créditos válido.", classHours: "Ingrese un número de horas válido.",
        extraHours: "Ingrese un número de horas válido.", modality: "Seleccione la modalidad.",
        complexity: "Seleccione el nivel de complejidad.", requirements: "Ingrese los requisitos o indique «Ninguno».",
        shortDescription: "Ingrese la descripción corta del curso.", metaDescription: "Ingrese la meta descripción del curso.",
        longDescription: "Ingrese la descripción larga del curso.", capabilities: "Complete las capacidades específicas.",
        keywords: "Ingrese mínimo una palabra clave válida.", metadata: "Ingrese la metadata del curso."
      };
      error = labels[id] || "Complete este campo.";
    }

    if (!error && id === "code" && v) {
      if (!/^[A-Za-z0-9][A-Za-z0-9._-]{1,29}$/.test(v)) {
        error = "Use entre 2 y 30 caracteres: letras, números, punto, guion o guion bajo.";
      } else {
        const exists = cursosExistentes.some(course =>
          String(course.code).toLowerCase() === v.toLowerCase() &&
          String(course.code).toLowerCase() !== (get("editingCode")?.value || "").toLowerCase()
        );
        if (exists) error = "El código ya existe en los registros.";
      }
    }
    if (!error && id === "name" && v.length > 0 && (v.length < 3 || v.length > 150)) {
      error = "El nombre del curso debe tener entre 3 y 150 caracteres.";
    }
    if (!error && id === "powerName" && v.length > 40) error = "Máximo 40 caracteres.";
    if (!error && ["credits", "classHours", "extraHours"].includes(id) && v) {
      const n = Number(v);
      if (!Number.isInteger(n) || n < (id === "credits" ? 1 : 0)) {
        error = id === "credits" ? "Los créditos deben ser un entero mayor o igual a 1." : "Ingrese un entero mayor o igual a 0.";
      }
    }
    if (!error && id === "program" && v.length > 100) error = "El programa no puede superar 100 caracteres.";
    if (!error && id === "shortDescription" && v.length > 250) error = "Máximo 250 caracteres.";
    if (!error && id === "metaDescription" && v.length > 150) error = "Máximo 150 caracteres.";
    if (!error && id === "openingDate" && get("ecommerce").value === "Sí" && mode === "submit" && !v) {
      error = "Ingrese la fecha de apertura.";
    }
    if (!error && id === "openingDate" && v && get("ecommerce").value === "Sí") {
      const selected = new Date(`${v}T00:00:00`);
      if (Number.isNaN(selected.getTime())) error = "Ingrese una fecha válida.";
    }
    if (!error && id === "certifier" && get("certification").value === "Sí" && mode === "submit" && !v) {
      error = "Seleccione la casa certificadora.";
    }
    if (!error && id === "keywords" && mode === "submit" && v) {
      const words = v.split(",").map(s => s.trim()).filter(Boolean);
      if (!words.length || words.some(word => word.length < 2 || word.length > 30)) {
        error = "Cada palabra clave debe tener entre 2 y 30 caracteres.";
      }
    }
    setError(id, error);
    return !error;
  }

  function validate(mode) {
    clearErrors();
    
if (mode === "draft") {
  const camposObligatorios = ["school", "code", "name"];
  let valido = true;

  camposObligatorios.forEach(id => {
    if (!validateField(id, "draft")) {
      valido = false;
    }
  });

  if (!valido) {
    showMessage(
      "Para guardar el borrador complete escuela, código y nombre.",
      "error"
    );
  }

  return valido;
}

    const ids = [
      "school", "career", "code", "name", "powerName", "ecommerce", "openingDate", "currency",
      "sfia", "topic", "credits", "classHours", "extraHours", "modality", "complexity",
      "requirements", "program", "shortDescription", "metaDescription", "longDescription",
      "capabilities", "keywords", "certifier", "metadata"
    ];
    let valid = true;
    ids.forEach(id => {
      const el = get(id);
      if (el) valid = validateField(id, mode) && valid;
    });
    if (!valid) {
      showMessage(mode === "draft"
        ? "Revise los datos señalados. Para guardar un borrador debe ingresar escuela, código y nombre válidos."
        : "Hay datos que necesitan revisión. Complete los campos indicados antes de enviar el curso.", "error");
      const first = form.querySelector(".is-invalid");
      if (first) first.focus({ preventScroll: false });
    }
    return valid;
  }

 
function collectCourse(status) {
  const data = Object.fromEntries(new FormData(form).entries());

  // Este campo solo identifica el curso que estamos editando.
  delete data.editingCode;

  data.code = data.code.trim();
  data.name = data.name.trim();
  data.totalHours =
    Number(data.classHours || 0) + Number(data.extraHours || 0);

  data.keywords = (data.keywords || "")
    .split(",")
    .map(s => s.trim())
    .filter(Boolean);

  data.status = status;
  data.updatedAt = new Date().toISOString();

  return data;
}

   
let guardando = false;

async function save(status) {
  if (guardando) return;

  const valid = validate(status === "Borrador" ? "draft" : "submit");
  if (!valid) return;

  const course = collectCourse(status);
  const originalCode = get("editingCode").value.trim();

  guardando = true;
  const botones = form.querySelectorAll("button");
  botones.forEach(boton => { boton.disabled = true; });

  try {
    const guardado = originalCode
      ? await Api.actualizar(`/cursos/${encodeURIComponent(originalCode)}`, course)
      : await Api.crear("/cursos", course);

    // Recordar el código (puede haber cambiado) y refrescar la lista usada para validar duplicados.
    get("editingCode").value = guardado.code;
    cursosExistentes = await cargarLista("/cursos");

    if (status === "Borrador") {
      showMessage(
        `Borrador del curso "${guardado.name}" guardado correctamente.`,
        "success"
      );
    } else {
      showMessage(
        `El curso "${guardado.name}" se guardó con estado "Pendiente de revisión".`,
        "success"
      );
    }
  } catch (error) {
    mostrarErrorApi(error);
  } finally {
    guardando = false;
    botones.forEach(boton => { boton.disabled = false; });
  }
}

// Muestra el error de la API, marcando los campos que indique.
function mostrarErrorApi(error) {
  const errores = error.errores || {};
  Object.entries(errores).forEach(([campo, texto]) => {
    if (get(campo)) setError(campo, texto);
  });
  showMessage(
    error.estado === 404
      ? "No se encontró el curso original. No se guardaron los cambios."
      : error.message,
    "error"
  );
}


  function updateTotal() {
    const classHours = Number(get("classHours").value || 0);
    const extraHours = Number(get("extraHours").value || 0);
    get("totalHours").value = classHours + extraHours;
  }

  function updateConditionalFields() {
    const ecommerce = get("ecommerce").value === "Sí";
    get("openingDateField").style.display = ecommerce ? "" : "none";
    if (!ecommerce) setError("openingDate", "");
    const certification = get("certification").value === "Sí";
    get("certifierField").style.display = certification ? "" : "none";
    if (!certification) setError("certifier", "");
  }

  function updateCounters() {
    get("shortCount").textContent = get("shortDescription").value.length;
    get("metaCount").textContent = get("metaDescription").value.length;
  }

  
function updateProgress() {
    // Obtener todos los campos editables del formulario
    const fields = [
        ...form.querySelectorAll(
            'input:not([readonly]):not([type="hidden"]), select, textarea'
        )
    ].filter(field => {
        // Ignorar campos que estén ocultos
        const container = field.closest(".field");

        return container && container.getClientRects().length > 0;
    });

    // Determinar cuántos campos están completos
    const completed = fields.filter(field => {
        if (field.tagName === "SELECT") {
            // No contar la opción inicial como respuesta
            return field.selectedIndex > 0 && field.value.trim() !== "";
        }

        return field.value.trim() !== "";
    }).length;

    // Calcular porcentaje entero
    const percent = fields.length > 0
        ? Math.round((completed / fields.length) * 100)
        : 0;

    // Actualizar barra y texto
    get("completionBar").style.width = `${percent}%`;
    get("completionBar").parentElement.setAttribute("aria-valuenow", percent);
    get("completionText").textContent =
        `${percent}% completado (${completed}/${fields.length} campos)`;
}


  form.addEventListener("submit", event => {
    event.preventDefault();
    save("Pendiente de revisión");
  });
  get("draftBtn").addEventListener("click", () => save("Borrador"));
  get("cancelBtn").addEventListener("click", () => {
    form.reset();
    clearErrors();
    clearMessage();
    updateTotal();
    updateConditionalFields();
    updateCounters();
    updateProgress();

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
});

  function formHasData() {
    return [...form.querySelectorAll("input:not([readonly]), select, textarea")]
      .some(el => el.value.trim() !== "" && !["classHours", "extraHours"].includes(el.id));
  }

  form.querySelectorAll("input, select, textarea").forEach(el => {
    el.addEventListener("blur", () => {
      if (el.id && el.id !== "totalHours" && el.id !== "desirable" && el.id !== "competencies" &&
          el.id !== "entryProfile" && el.id !== "exitProfile" && el.id !== "certification") {
        validateField(el.id, "blur");
      }
    });
    el.addEventListener("input", () => {
      clearMessage();
      if (el.id === "classHours" || el.id === "extraHours") updateTotal();
      if (el.id === "shortDescription" || el.id === "metaDescription") updateCounters();
      updateProgress();
    });
    el.addEventListener("change", () => {
      if (el.id === "ecommerce" || el.id === "certification") updateConditionalFields();
      updateProgress();
    });
  });

  
async function cargarCursoParaEditar() {
  const parametros = new URLSearchParams(window.location.search);
  const codigoBuscado = parametros.get("id");

  if (!codigoBuscado) return;

  let curso;
  try {
    curso = await Api.obtener(`/cursos/${encodeURIComponent(codigoBuscado)}`);
  } catch (error) {
    showMessage(
      error.estado === 404
        ? "No se encontró el curso que desea editar."
        : error.message,
      "error"
    );
    return;
  }

  get("editingCode").value = curso.code;

  Object.entries(curso).forEach(([campo, valor]) => {
    const elemento = form.elements.namedItem(campo);

    if (!elemento || campo === "editingCode") return;

    if (Array.isArray(valor)) {
      elemento.value = valor.join(", ");
    } else {
      elemento.value = valor ?? "";
    }
  });

  // Restaurar primero la escuela.
  restaurarAsociacion(schoolSelect, escuelasRegistradas, curso.school);

  // Actualizar las carreras disponibles para esa escuela.
  loadCareers();

  // Restaurar la carrera del curso.
  restaurarAsociacion(careerSelect, carrerasRegistradas, curso.career);
  if (curso.career) careerSelect.disabled = false;

  updateTotal();
  updateConditionalFields();
  updateCounters();
  updateProgress();
}

  // Inicialización: los selects y la lista de cursos vienen de la API.
  updateTotal();
  updateConditionalFields();
  updateCounters();
  updateProgress();

  (async () => {
    await Promise.all([
      loadSchools(),
      loadCatalogSelect("sfia", "areas-sfia", "Seleccione un área SFIA"),
      loadCatalogSelect("topic", "tematicas", "Seleccione una temática"),
      loadCatalogSelect("complexity", "niveles-complejidad", "Seleccione un nivel"),
      loadCatalogSelect("certifier", "casas-certificadoras", "Seleccione una casa certificadora"),
      cargarLista("/cursos").then(lista => { cursosExistentes = lista; })
    ]);

    // Los selects deben estar llenos antes de restaurar los valores del curso.
    await cargarCursoParaEditar();
    updateProgress();
  })();
})();
