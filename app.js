const API_KEY = "293cf439";
const API_URL = "https://www.omdbapi.com/";
const PLACEHOLDER_POSTER = "https://via.placeholder.com/210x310?text=No+Poster";

const searchForm = document.getElementById("search-form");
const titleInput = document.getElementById("title-input");
const typeSelect = document.getElementById("type-select");
const resultsSection = document.getElementById("results-section");
const moviesList = document.getElementById("movies-list");
const paginationEl = document.getElementById("pagination");
const statusMessage = document.getElementById("status-message");
const detailsSection = document.getElementById("details-section");
const movieDetails = document.getElementById("movie-details");

let currentQuery = "";
let currentType = "movie";
let currentPage = 1;
let totalPages = 1;

function showStatus(message) {
    if (!(statusMessage instanceof HTMLElement)) {
        return;
    }
    statusMessage.textContent = message;
    statusMessage.hidden = false;
}

function hideStatus() {
    if (statusMessage instanceof HTMLElement) {
        statusMessage.hidden = true;
        statusMessage.textContent = "";
    }
}

function getPosterUrl(poster) {
    if (!poster || poster === "N/A") {
        return PLACEHOLDER_POSTER;
    }
    return poster;
}

function renderMovies(movies) {
    if (!(moviesList instanceof HTMLElement) || !(resultsSection instanceof HTMLElement)) {
        return;
    }

    moviesList.innerHTML = "";

    movies.forEach((movie) => {
        const card = document.createElement("article");
        card.className = "movie-card";

        const poster = document.createElement("img");
        poster.className = "movie-poster";
        poster.src = getPosterUrl(movie.Poster);
        poster.alt = movie.Title || "Poster";

        const info = document.createElement("div");
        info.className = "movie-info";

        const topBlock = document.createElement("div");

        const typeEl = document.createElement("div");
        typeEl.className = "movie-type";
        typeEl.textContent = movie.Type || "";

        const titleEl = document.createElement("h3");
        titleEl.className = "movie-title";
        titleEl.textContent = movie.Title || "";

        const yearEl = document.createElement("div");
        yearEl.className = "movie-year";
        yearEl.textContent = movie.Year || "";

        topBlock.appendChild(typeEl);
        topBlock.appendChild(titleEl);
        topBlock.appendChild(yearEl);

        const detailsBtn = document.createElement("button");
        detailsBtn.type = "button";
        detailsBtn.className = "details-btn";
        detailsBtn.textContent = "Details";
        detailsBtn.dataset.imdbId = movie.imdbID || "";

        info.appendChild(topBlock);
        info.appendChild(detailsBtn);

        card.appendChild(poster);
        card.appendChild(info);
        moviesList.appendChild(card);
    });

    resultsSection.hidden = false;
}

function createPageButton(label, targetPage, isActive = false, isDisabled = false) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = isActive ? "page-btn active" : "page-btn";
    btn.textContent = label;
    btn.disabled = isDisabled;
    btn.dataset.page = String(targetPage);
    return btn;
}

function renderPagination(totalResults, activePage) {
    if (!(paginationEl instanceof HTMLElement)) {
        return;
    }

    paginationEl.innerHTML = "";
    const count = Number(totalResults);
    if (!Number.isFinite(count) || count <= 10) {
        return;
    }

    totalPages = Math.ceil(count / 10);

    paginationEl.appendChild(
        createPageButton("<<", Math.max(1, activePage - 1), false, activePage <= 1)
    );

    const maxVisible = 6;
    let startPage = Math.max(1, activePage - Math.floor(maxVisible / 2));
    let endPage = Math.min(totalPages, startPage + maxVisible - 1);
    if (endPage - startPage + 1 < maxVisible) {
        startPage = Math.max(1, endPage - maxVisible + 1);
    }

    for (let page = startPage; page <= endPage; page++) {
        paginationEl.appendChild(
            createPageButton(String(page), page, page === activePage, false)
        );
    }

    paginationEl.appendChild(
        createPageButton(">>", Math.min(totalPages, activePage + 1), false, activePage >= totalPages)
    );
}

function renderMovieDetails(data) {
    if (!(movieDetails instanceof HTMLElement) || !(detailsSection instanceof HTMLElement)) {
        return;
    }

    movieDetails.innerHTML = "";

    const poster = document.createElement("img");
    poster.className = "details-poster";
    poster.src = getPosterUrl(data.Poster);
    poster.alt = data.Title || "Movie poster";

    const grid = document.createElement("div");
    grid.className = "details-grid";

    const fields = [
        ["Title:", data.Title],
        ["Released:", data.Released],
        ["Genre:", data.Genre],
        ["Country:", data.Country],
        ["Director:", data.Director],
        ["Writer:", data.Writer],
        ["Actors:", data.Actors],
        ["Awards:", data.Awards],
    ];

    fields.forEach(([label, value]) => {
        const labelEl = document.createElement("div");
        labelEl.className = "details-label";
        labelEl.textContent = label;

        const valueEl = document.createElement("div");
        valueEl.textContent = value || "N/A";

        grid.appendChild(labelEl);
        grid.appendChild(valueEl);
    });

    movieDetails.appendChild(poster);
    movieDetails.appendChild(grid);
    detailsSection.hidden = false;
    detailsSection.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

async function fetchMovies(query, type, page) {
    hideStatus();
    if (detailsSection instanceof HTMLElement) {
        detailsSection.hidden = true;
    }

    const url = `${API_URL}?apikey=${encodeURIComponent(API_KEY)}&s=${encodeURIComponent(query)}&type=${encodeURIComponent(type)}&page=${encodeURIComponent(String(page))}`;

    try {
        const response = await fetch(url);
        if (!response.ok) {
            showStatus("Failed to load movies.");
            return;
        }

        const data = await response.json();
        if (data.Response === "False" || !Array.isArray(data.Search)) {
            if (resultsSection instanceof HTMLElement) {
                resultsSection.hidden = true;
            }
            showStatus("Movie not found!");
            return;
        }

        currentQuery = query;
        currentType = type;
        currentPage = page;

        renderMovies(data.Search);
        renderPagination(data.totalResults, page);
    } catch (err) {
        if (resultsSection instanceof HTMLElement) {
            resultsSection.hidden = true;
        }
        showStatus("Network error while fetching movies.");
    }
}

async function fetchMovieDetails(imdbId) {
    if (!imdbId) {
        return;
    }

    const url = `${API_URL}?apikey=${encodeURIComponent(API_KEY)}&i=${encodeURIComponent(imdbId)}&plot=full`;

    try {
        const response = await fetch(url);
        if (!response.ok) {
            showStatus("Failed to load movie details.");
            return;
        }

        const data = await response.json();
        if (data.Response === "False") {
            showStatus("Details not found.");
            return;
        }

        renderMovieDetails(data);
    } catch (err) {
        showStatus("Network error while fetching movie details.");
    }
}

if (searchForm instanceof HTMLFormElement) {
    searchForm.addEventListener("submit", (event) => {
        event.preventDefault();
        const query = titleInput instanceof HTMLInputElement ? titleInput.value.trim() : "";
        const type = typeSelect instanceof HTMLSelectElement ? typeSelect.value : "movie";

        if (!query) {
            return;
        }

        fetchMovies(query, type, 1);
    });
}

if (paginationEl instanceof HTMLElement) {
    paginationEl.addEventListener("click", (event) => {
        const target = event.target;
        if (!(target instanceof Element)) {
            return;
        }
        const btn = target.closest(".page-btn");
        if (!(btn instanceof HTMLButtonElement) || btn.disabled) {
            return;
        }

        const targetPage = Number(btn.dataset.page);
        if (Number.isInteger(targetPage) && targetPage >= 1 && targetPage <= totalPages && targetPage !== currentPage) {
            fetchMovies(currentQuery, currentType, targetPage);
        }
    });
}

if (moviesList instanceof HTMLElement) {
    moviesList.addEventListener("click", (event) => {
        const target = event.target;
        if (!(target instanceof Element)) {
            return;
        }
        const btn = target.closest(".details-btn");
        if (!(btn instanceof HTMLButtonElement)) {
            return;
        }

        fetchMovieDetails(btn.dataset.imdbId || "");
    });
}