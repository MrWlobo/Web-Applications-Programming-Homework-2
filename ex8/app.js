let allCountries = [];
let state = {
    visibleColumns: ['Name', 'Capital', 'Population', 'Area', 'region', 'ccn3'],
    availableAttrs: ['region', 'ccn3', 'timezones', 'languages'], 
    sortBy: 'subregion', 
    sortDirection: 'asc',
    filters: {},
    currentPage: 1,
    itemsPerPage: 5,
    expandedSubregion: null 
};

async function fetchCountries() {
    try {
        const loadingMessage = document.getElementById('loading-message');
        
        const FIELDS = 'name,capital,population,area,subregion,region,ccn3,languages,timezones';
        const API_URL = `https://restcountries.com/v3.1/all?fields=${FIELDS}`;

        const response = await fetch(API_URL);
        
        if (!response.ok) {
            const errorText = await response.text();
            console.error("Szczegóły błędu serwera:", errorText);
            throw new Error(`Błąd sieci lub serwera (Status: ${response.status})`);
        }
        
        const data = await response.json();

        const normalizedData = data.map(country => {
            const safeFirst = (arr) => Array.isArray(arr) && arr.length > 0 ? arr[0] : 'N/A';
            const safeLang = (langs) => langs ? Object.values(langs).join(', ') : 'N/A';

            return {
                name: country.name?.common || 'N/A',
                capital: safeFirst(country.capital),
                population: country.population || 0,
                area: country.area || 0,
                subregion: country.subregion || 'N/A',
                region: country.region || 'N/A',
                ccn3: country.ccn3 || 'N/A',
                languages: safeLang(country.languages),
                timezones: safeFirst(country.timezones)
            };
        });
        
        allCountries = normalizedData;
        loadingMessage.style.display = 'none';
        renderApp();

    } catch (error) {
        console.error("Błąd ładowania danych:", error);
        document.getElementById('loading-message').innerHTML = 'Nie udało się załadować danych: ' + error.message;
    }
}

function getCountryValue(item, path) {
    const key = path.toLowerCase();
    return item[key] !== undefined ? item[key] : 'N/A';
}

function groupDataBySubregion(data) {
    const groups = {};
    data.forEach(country => {
        const subregion = country.subregion || 'N/A';
        if (!groups[subregion]) {
            groups[subregion] = {
                subregion: subregion,
                countries: [],
                totalPopulation: 0,
                totalArea: 0,
                count: 0
            };
        }
        groups[subregion].countries.push(country);
        groups[subregion].totalPopulation += country.population;
        groups[subregion].totalArea += country.area;
        groups[subregion].count++;
    });
    return Object.values(groups);
}

function getProcessedData() {
    let processedData = [...allCountries];

    Object.keys(state.filters).forEach(column => {
        const filterValue = state.filters[column]?.toLowerCase().trim();
        if (filterValue) {
            processedData = processedData.filter(country => {
                const value = getCountryValue(country, column).toString().toLowerCase();
                return value.includes(filterValue);
            });
        }
    });

    const groupedData = groupDataBySubregion(processedData);

    groupedData.sort((a, b) => {
        const sortKey = state.sortBy.toLowerCase();
        let aValue, bValue;

        if (sortKey === 'subregion' || sortKey === 'name') {
            aValue = a.subregion;
            bValue = b.subregion;
        } else if (sortKey === 'population') {
            aValue = a.totalPopulation;
            bValue = b.totalPopulation;
        } else if (sortKey === 'area') {
            aValue = a.totalArea;
            bValue = b.totalArea;
        } else {
            aValue = getCountryValue(a.countries[0], sortKey);
            bValue = getCountryValue(b.countries[0], sortKey);
        }

        let comparison = 0;
        if (typeof aValue === 'number' && typeof bValue === 'number') {
            comparison = aValue - bValue;
        } else {
            comparison = aValue.toString().localeCompare(bValue.toString());
        }

        return state.sortDirection === 'asc' ? comparison : comparison * -1;
    });
    
    const start = (state.currentPage - 1) * state.itemsPerPage;
    const end = start + state.itemsPerPage;
    return groupedData.slice(start, end);
}

function handleSort(column) {
    const sortKey = column === 'Name' ? 'subregion' : column;

    if (state.sortBy === sortKey) {
        state.sortDirection = state.sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
        state.sortBy = sortKey;
        state.sortDirection = 'asc';
    }
    state.expandedSubregion = null;
    state.currentPage = 1;
    renderTable();
}

function handleFilterChange(column, value) {
    const filterKey = column === 'Name' ? 'subregion' : column;
    
    state.filters[filterKey] = value;
    state.currentPage = 1; 
    state.expandedSubregion = null;
    renderTable();
    renderPagination();
}

function handleToggleSubregion(subregion) {
    state.expandedSubregion = state.expandedSubregion === subregion ? null : subregion;
    renderTable();
}

function goToPage(page) {
    state.currentPage = page;
    state.expandedSubregion = null;
    renderTable();
    renderPagination();
}

function handleDoubleSelectChange() {
    const coreColumns = ['Name', 'Capital', 'Population', 'Area'];
    const select1 = document.getElementById('attr-select-1');
    const select2 = document.getElementById('attr-select-2');
    
    let selected1 = select1.value;
    let selected2 = select2.value;
    
    if (selected1 && selected1 === selected2) {
        select2.value = '';
        selected2 = '';
        alert("Nie możesz wybrać tego samego atrybutu dwa razy.");
    }
    
    let newVisible = [];
    if (selected1) newVisible.push(selected1);
    if (selected2) newVisible.push(selected2);
    
    state.visibleColumns = [...coreColumns, ...newVisible];

    state.currentPage = 1;
    state.expandedSubregion = null;
    renderApp();
}

function renderApp() {
    renderControls();
    renderTable();
    renderPagination();
}

function renderControls() {
    const container = document.getElementById('controls-container');
    
    const coreColumns = ['Name', 'Capital', 'Population', 'Area'];
    const selectedAttrs = state.visibleColumns.filter(col => !coreColumns.includes(col));
    
    let html = '<div class="columns-select">';
    html += '<strong>Wybierz maksymalnie 2 dodatkowe atrybuty:</strong><br>';
    
    const renderSelect = (id, currentSelection) => {
        let selectHtml = `<select id="${id}">`;
        selectHtml += '<option value="">--- Wybierz ---</option>';
        
        state.availableAttrs.forEach(attr => {
            const isSelected = attr === currentSelection;
            selectHtml += `
                <option value="${attr}" ${isSelected ? 'selected' : ''}>
                    ${attr.charAt(0).toUpperCase() + attr.slice(1)}
                </option>
            `;
        });
        selectHtml += '</select>';
        return selectHtml;
    };

    html += '<div style="display: flex; gap: 10px; margin-top: 5px;">';
    html += renderSelect('attr-select-1', selectedAttrs[0] || '');
    html += renderSelect('attr-select-2', selectedAttrs[1] || '');
    html += '</div>';
    html += '</div>';
    
    container.innerHTML = html;

    document.getElementById('attr-select-1').addEventListener('change', handleDoubleSelectChange);
    document.getElementById('attr-select-2').addEventListener('change', handleDoubleSelectChange);
}


function renderTable() {
    const container = document.getElementById('table-container');
    const processedData = getProcessedData();
    
    if (allCountries.length === 0) {
        return;
    }

    let tableHTML = '<table>';

    tableHTML += '<thead><tr>';
    state.visibleColumns.forEach(col => {
        const sortableColumns = ['Name', 'Population', 'Area'];
        const isSortable = sortableColumns.includes(col);
        const sortKey = (col === 'Name') ? 'subregion' : col;
        const isCurrentSort = state.sortBy.toLowerCase() === sortKey.toLowerCase();
        const indicator = isCurrentSort ? (state.sortDirection === 'asc' ? '▲' : '▼') : '';

        tableHTML += `<th class="${isSortable ? 'sortable' : ''}" data-column="${col}">
            ${col} ${indicator}
        </th>`;
    });
    tableHTML += '</tr></thead>';

    tableHTML += '<tr class="filter-row">';
    state.visibleColumns.forEach(col => {
        const isFilterable = !['Population', 'Area'].includes(col);
        const filterColKey = (col === 'Name') ? 'subregion' : col; 
        
        if (isFilterable) {
            const value = state.filters[filterColKey] || ''; 
            
            tableHTML += `<td>
                <input type="text" class="filter-input" placeholder="Filtruj ${col}" data-column="${filterColKey}" value="${value}">
            </td>`;
        } else {
            tableHTML += '<td></td>';
        }
    });
    tableHTML += '</tr>';

    tableHTML += '<tbody>';
    
    if (processedData.length === 0) {
        tableHTML += `<tr><td colspan="${state.visibleColumns.length}" style="text-align: center;">Brak danych spełniających kryteria filtrowania.</td></tr>`;
    } else {
        processedData.forEach(subregionGroup => {
            const isExpanded = state.expandedSubregion === subregionGroup.subregion;
            const toggle = isExpanded ? '▼' : '►';

            tableHTML += `<tr class="subregion-row" data-subregion="${subregionGroup.subregion}">
                ${state.visibleColumns.map(col => {
                    if (col === 'Name') return `<td><span class="toggle">${toggle}</span>${subregionGroup.subregion} (${subregionGroup.count})</td>`;
                    
                    if (col === 'Capital') return `<td></td>`; 
                    
                    if (col === 'Population') return `<td>${subregionGroup.totalPopulation.toLocaleString('pl')}</td>`;
                    if (col === 'Area') return `<td>${subregionGroup.totalArea.toLocaleString('pl')}</td>`;
                    
                    const coreColumns = ['Name', 'Capital', 'Population', 'Area'];
                    if (!coreColumns.includes(col) && subregionGroup.countries.length > 0) {
                         const value = getCountryValue(subregionGroup.countries[0], col);
                         return `<td>${value === 'N/A' ? '' : value}</td>`;
                    }
                    
                    return `<td></td>`; 
                }).join('')}
            </tr>`;

            if (isExpanded) {
                tableHTML += `<tr class="expanded-content"><td colspan="${state.visibleColumns.length}">`;
                tableHTML += renderExpandedTable(subregionGroup.countries);
                tableHTML += '</td></tr>';
            }
        });
    }

    tableHTML += '</tbody></table>';

    container.innerHTML = tableHTML;

    attachTableListeners();
}

function renderExpandedTable(countries) {
    const expandedColumns = state.visibleColumns; 

    let html = '<table class="expanded-table"><thead><tr>';
    expandedColumns.forEach(col => {
        html += `<th>${col}</th>`;
    });
    html += '</tr></thead><tbody>';

    countries.forEach(country => {
        html += '<tr>';
        expandedColumns.forEach(col => {
            const value = getCountryValue(country, col);
            const displayValue = (typeof value === 'number') ? value.toLocaleString('pl') : value;
            html += `<td>${displayValue}</td>`;
        });
        html += '</tr>';
    });
    html += '</tbody></table>';
    return html;
}

function renderPagination() {
    const container = document.getElementById('pagination-container');
    
    let filteredData = [...allCountries];
    Object.keys(state.filters).forEach(column => {
        const filterValue = state.filters[column]?.toLowerCase().trim();
        if (filterValue) {
            filteredData = filteredData.filter(country => {
                const value = getCountryValue(country, column).toString().toLowerCase();
                return value.includes(filterValue);
            });
        }
    });
    const groupedCount = groupDataBySubregion(filteredData).length;

    const totalPages = Math.ceil(groupedCount / state.itemsPerPage);

    if (totalPages <= 1) {
        container.innerHTML = '';
        return;
    }

    let html = '<div class="pagination-controls">';
    html += `<button id="prev-btn" ${state.currentPage === 1 ? 'disabled' : ''}>Poprzednia</button>`;
    html += `<span>Strona ${state.currentPage} z ${totalPages}</span>`;
    html += `<button id="next-btn" ${state.currentPage === totalPages ? 'disabled' : ''}>Następna</button>`;
    html += '</div>';

    container.innerHTML = html;

    document.getElementById('prev-btn').addEventListener('click', () => goToPage(state.currentPage - 1));
    document.getElementById('next-btn').addEventListener('click', () => goToPage(state.currentPage + 1));
}

function attachTableListeners() {
    const table = document.querySelector('#table-container table');
    if (!table) return;

    table.querySelectorAll('th.sortable').forEach(th => {
        if (th.listener) th.removeEventListener('click', th.listener);
        th.listener = (e) => handleSort(e.currentTarget.dataset.column);
        th.addEventListener('click', th.listener);
    });

    table.querySelectorAll('.filter-input').forEach(input => {
        if (input.listener) input.removeEventListener('change', input.listener); 
        
        input.listener = (e) => {
             handleFilterChange(e.target.dataset.column, e.target.value);
        };
        input.addEventListener('change', input.listener); 
    });

    table.querySelectorAll('.subregion-row').forEach(tr => {
        if (tr.listener) tr.removeEventListener('click', tr.listener);
        tr.listener = (e) => {
            if (e.target.closest('input')) return;
            handleToggleSubregion(e.currentTarget.dataset.subregion);
        };
        tr.addEventListener('click', tr.listener);
    });
}

fetchCountries();