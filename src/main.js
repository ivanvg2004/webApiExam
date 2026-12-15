import "./style.css";

const API_KEY = import.meta.env.VITE_API_KEY;
const app = document.querySelector("#app");
const params = new URLSearchParams(location.search);

const state = {
  page: Math.max(1, Number(params.get("page") || 1)),
  limit: Math.min(100, Math.max(1, Number(params.get("limit") || 10))),
  search: params.get("search") || "",
  order: params.get("order") === "DESC" ? "DESC" : "ASC",
  breeds: [],
  total: 0,
};

app.innerHTML = `
  <h1>Razas de perros</h1>

  <div class="controls">
    <input id="search" type="search" placeholder="Buscar raza" value="${escapeHtml(state.search)}">
    <label>
      Mostrar
      <input id="limit" type="number" min="1" max="100" value="${state.limit}">
    </label>
    <label>
      Orden
      <select id="order">
        <option value="ASC" ${state.order === "ASC" ? "selected" : ""}>A-Z</option>
        <option value="DESC" ${state.order === "DESC" ? "selected" : ""}>Z-A</option>
      </select>
    </label>
  </div>

  <p id="result-count"></p>
  <div id="breed-grid"></div>
  <nav id="pagination" class="pagination"></nav>
`;

const searchInput = document.querySelector("#search");
const limitInput = document.querySelector("#limit");
const orderSelect = document.querySelector("#order");
const breedGrid = document.querySelector("#breed-grid");
const resultCount = document.querySelector("#result-count");
const pagination = document.querySelector("#pagination");

function saveUrl(push = false) {
  const url = new URL(location.href);
  url.searchParams.set("page", state.page);
  url.searchParams.set("limit", state.limit);
  url.searchParams.set("order", state.order);
  state.search ? url.searchParams.set("search", state.search) : url.searchParams.delete("search");
  history[push ? "pushState" : "replaceState"]({}, "", url);
}

async function apiRequest(path) {
  const response = await fetch(`https://api.thedogapi.com/v1${path}`, {
    headers: { "x-api-key": API_KEY },
  });

  if (!response.ok) {
    throw new Error(`Error ${response.status}`);
  }

  return response;
}

async function loadBreeds() {
  saveUrl();
  breedGrid.textContent = "Cargando...";

  try {
    let razasRecibidas;

    if (state.search) {
      const query = new URLSearchParams({
        limit: "100",
        page: "0",
        order: state.order,
        q: state.search,
      });

      const response = await apiRequest(`/breeds/search?${query}`);
      razasRecibidas = await response.json();
    } else {
      const query = new URLSearchParams({
        limit: state.limit,
        page: state.page - 1,
        order: state.order,
      });

      const response = await apiRequest(`/breeds?${query}`);
      razasRecibidas = await response.json();
      state.total = Number(response.headers.get("pagination-count") || razasRecibidas.length);
    }

    razasRecibidas.sort((a, b) =>
      state.order === "ASC" ? a.name.localeCompare(b.name) : b.name.localeCompare(a.name),
    );

    if (state.search) {
      state.total = razasRecibidas.length;
    }

    const totalPages = Math.max(1, Math.ceil(state.total / state.limit));
    if (state.page > totalPages) {
      state.page = totalPages;
      saveUrl();
    }

    if (state.search) {
      const inicio = (state.page - 1) * state.limit;
      state.breeds = razasRecibidas.slice(inicio, inicio + state.limit);
    } else {
      state.breeds = razasRecibidas;
    }

    const first = state.total ? (state.page - 1) * state.limit + 1 : 0;
    const last = Math.min(state.page * state.limit, state.total);
    resultCount.textContent = state.total ? `${first}-${last} de ${state.total} razas` : "0 razas";

    renderBreeds();
  } catch (error) {
    breedGrid.textContent = error.message;
  }
}

function renderBreeds() {
  breedGrid.innerHTML = state.breeds.length
    ? state.breeds
        .map(
          (breed) => `
      <article class="breed-card">
        <button type="button" data-breed-id="${breed.id}">
          ${breed.image?.url ? `<img src="${breed.image.url}" alt="${escapeHtml(breed.name)}" loading="lazy">` : ""}
          <h3>${escapeHtml(breed.name)}</h3>
        </button>
      </article>
    `,
        )
        .join("")
    : "No se encontraron razas";

  breedGrid.querySelectorAll("[data-breed-id]").forEach((button) => {
    button.addEventListener("click", () => showBreed(button.dataset.breedId, button));
  });

  renderPagination();
}

function renderPagination() {
  const totalPages = Math.max(1, Math.ceil(state.total / state.limit));
  const paginas = [];

  if (totalPages <= 7) {
    for (let pagina = 1; pagina <= totalPages; pagina += 1) {
      paginas.push(
        `<button type="button" data-page="${pagina}" ${pagina === state.page ? 'aria-current="page"' : ""}>${pagina}</button>`,
      );
    }
  } else {
    paginas.push(
      `<button type="button" data-page="1" ${state.page === 1 ? 'aria-current="page"' : ""}>1</button>`,
    );

    const primera = Math.max(2, state.page - 1);
    const ultima = Math.min(totalPages - 1, state.page + 1);

    if (primera > 2) paginas.push("<span>...</span>");

    for (let pagina = primera; pagina <= ultima; pagina += 1) {
      paginas.push(
        `<button type="button" data-page="${pagina}" ${pagina === state.page ? 'aria-current="page"' : ""}>${pagina}</button>`,
      );
    }

    if (ultima < totalPages - 1) paginas.push("<span>...</span>");

    paginas.push(
      `<button type="button" data-page="${totalPages}" ${state.page === totalPages ? 'aria-current="page"' : ""}>${totalPages}</button>`,
    );
  }

  pagination.innerHTML = `
    <button type="button" data-page="${state.page - 1}" ${state.page <= 1 ? "disabled" : ""}>Anterior</button>
    ${paginas.join("")}
    <button type="button" data-page="${state.page + 1}" ${state.page >= totalPages ? "disabled" : ""}>Siguiente</button>
  `;

  pagination.querySelectorAll("[data-page]").forEach((button) => {
    button.addEventListener("click", () => {
      const pagina = Number(button.dataset.page);
      if (pagina < 1 || pagina > totalPages) return;
      state.page = pagina;
      saveUrl(true);
      loadBreeds();
    });
  });
}

async function showBreed(id, button) {
  try {
    const query = new URLSearchParams({
      limit: "1",
      breed_ids: id,
      has_breeds: "1",
      order: "RAND",
    });
    const response = await apiRequest(`/images/search?${query}`);
    const images = await response.json();

    if (images[0]?.url) {
      let image = button.querySelector("img");
      if (!image) {
        image = document.createElement("img");
        button.prepend(image);
      }
      image.src = images[0].url;
    }
  } catch (error) {
    console.error(error);
  }
}

let searchTimer;
searchInput.addEventListener("input", () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    state.search = searchInput.value.trim();
    state.page = 1;
    saveUrl();
    loadBreeds();
  }, 350);
});

limitInput.addEventListener("change", () => {
  state.limit = Math.min(100, Math.max(1, Number(limitInput.value) || 10));
  limitInput.value = state.limit;
  state.page = 1;
  saveUrl();
  loadBreeds();
});

orderSelect.addEventListener("change", () => {
  state.order = orderSelect.value;
  state.page = 1;
  saveUrl();
  loadBreeds();
});

window.addEventListener("popstate", () => {
  const current = new URLSearchParams(location.search);
  state.page = Math.max(1, Number(current.get("page") || 1));
  state.limit = Math.min(100, Math.max(1, Number(current.get("limit") || 10)));
  state.search = current.get("search") || "";
  state.order = current.get("order") === "DESC" ? "DESC" : "ASC";

  searchInput.value = state.search;
  limitInput.value = state.limit;
  orderSelect.value = state.order;
  loadBreeds();
});

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

loadBreeds();
