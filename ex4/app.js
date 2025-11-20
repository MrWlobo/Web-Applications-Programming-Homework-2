const UNSPLASH_ACCESS_KEY = "qv8wQjDHKU9tesU56Mqm19NNoqi4rI4wlaPz8Lb57Fc";
const RESULTS_PER_PAGE = 30;
const VISIBLE_ITEMS = 8;
const SCROLL_AMOUNT = 1;
const BASE_URL = `https://api.unsplash.com/search/photos?client_id=${UNSPLASH_ACCESS_KEY}`;

const searchInput = document.getElementById('search-input');
const searchButton = document.getElementById('search-button');
const resultsContainer = document.getElementById('results-container');
const carouselViewport = document.getElementById('carousel-viewport');
const prevButton = document.getElementById('prev-button');
const nextButton = document.getElementById('next-button');
const lightboxModal = document.getElementById('lightbox-modal');
const lightboxImage = document.getElementById('lightbox-image');
const closeButton = document.querySelector('.close-button');

let currentQuery = '';
let currentApiPage = 1;
let currentScrollIndex = 0;
let totalPhotosLoaded = 0;

async function fetchAndAppendPhotos(query, page, isNewSearch = false) {
    if (!query) return;

    if (isNewSearch) {
        resultsContainer.innerHTML = '';
        totalPhotosLoaded = 0;
        currentScrollIndex = 0;
        resultsContainer.style.transform = `translateX(0px)`;
        nextButton.disabled = true;
        prevButton.disabled = true;
    }

    const loadingMessage = document.createElement('p');
    loadingMessage.classList.add('loading-message');
    loadingMessage.textContent = 'Ładowanie kolejnych zdjęć...';
    resultsContainer.appendChild(loadingMessage);

    try {
        const url = `${BASE_URL}&query=${encodeURIComponent(query)}&page=${page}&per_page=${RESULTS_PER_PAGE}`;
        const response = await fetch(url);
        
        if (!response.ok) {
            throw new Error(`Błąd HTTP: ${response.status}`);
        }

        const data = await response.json();
        
        resultsContainer.removeChild(loadingMessage);

        if (data.results.length === 0 && isNewSearch) {
            resultsContainer.innerHTML = '<p class="initial-message">Brak wyników dla podanego zapytania.</p>';
            return;
        }

        appendPhotos(data.results);
        currentApiPage++;
        updateCarouselButtons();

    } catch (error) {
        console.error('Błąd podczas pobierania zdjęć:', error);
        if (resultsContainer.contains(loadingMessage)) {
             resultsContainer.removeChild(loadingMessage);
        }
        resultsContainer.innerHTML = `<p class="initial-message">Wystąpił błąd podczas ładowania zdjęć: ${error.message}</p>`;
    }
}

function appendPhotos(photos) {
    photos.forEach(photo => {
        const photoItem = document.createElement('div');
        photoItem.classList.add('photo-item');
        
        const imageUrl = photo.urls.small || photo.urls.regular; 
        const largeImageUrl = photo.urls.regular || photo.urls.full;

        photoItem.innerHTML = `<img src="${imageUrl}" alt="${photo.alt_description || 'Zdjęcie'}">`;
        
        photoItem.addEventListener('dblclick', () => openLightbox(largeImageUrl));

        resultsContainer.appendChild(photoItem);
        totalPhotosLoaded++;
    });
}

async function scrollCarousel(direction) {
    let newScrollIndex = currentScrollIndex + (direction * SCROLL_AMOUNT);

    if (newScrollIndex < 0) {
        newScrollIndex = 0;
    }
    
    const maxScrollIndex = totalPhotosLoaded - VISIBLE_ITEMS;
    if (totalPhotosLoaded > VISIBLE_ITEMS) {
        currentScrollIndex = Math.min(newScrollIndex, maxScrollIndex);
    } else {
        currentScrollIndex = 0;
    }
    
    const itemWidth = carouselViewport.offsetWidth / VISIBLE_ITEMS;
    const offset = -currentScrollIndex * itemWidth;

    resultsContainer.style.transform = `translateX(${offset}px)`;

    const remainingPhotos = totalPhotosLoaded - (currentScrollIndex + VISIBLE_ITEMS);
    
    if (direction === 1 && remainingPhotos <= VISIBLE_ITEMS && totalPhotosLoaded > 0) {
        await fetchAndAppendPhotos(currentQuery, currentApiPage);
    }

    updateCarouselButtons();
}

function updateCarouselButtons() {
    prevButton.disabled = currentScrollIndex === 0;
    
    const isMoreContentRight = currentScrollIndex < (totalPhotosLoaded - VISIBLE_ITEMS);
    
    nextButton.disabled = !isMoreContentRight;
}

function openLightbox(fullImageUrl) {
    lightboxImage.src = fullImageUrl;
    lightboxModal.style.display = 'block';
}

function closeLightbox() {
    lightboxModal.style.display = 'none';
    lightboxImage.src = '';
}

searchButton.addEventListener('click', () => {
    const query = searchInput.value.trim();
    if (query) {
        currentQuery = query;
        currentApiPage = 1; 
        fetchAndAppendPhotos(query, 1, true); 
    }
});

searchInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        searchButton.click();
    }
});

prevButton.addEventListener('click', () => {
    scrollCarousel(-1);
});

nextButton.addEventListener('click', () => {
    scrollCarousel(1);
});

closeButton.addEventListener('click', closeLightbox);

lightboxModal.addEventListener('click', (e) => {
    if (e.target === lightboxModal) {
        closeLightbox();
    }
});

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && lightboxModal.style.display === 'block') {
        closeLightbox();
    }
});