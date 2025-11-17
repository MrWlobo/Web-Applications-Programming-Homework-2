const START_YEAR = 2025;
const TARGET_YEAR = 2050;
const YEAR_2035 = 2035;
const DELTA_T = TARGET_YEAR - START_YEAR;
const DELTA_T_2035 = YEAR_2035 - START_YEAR;

const WOJ_PRIORYTETOWE = ["małopolskie", "pomorskie", "mazowieckie", "dolnośląskie", "wielkopolskie"];
const SCIANA_WSCHODNIA = ["podlaskie", "lubelskie", "podkarpackie", "warmińsko-mazurskie", "świętokrzyskie"];

function getRandomInt(min, max) {
    min = Math.ceil(min);
    max = Math.floor(max);
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

function projectPopulation(city, years) {
    const P0 = city.people;
    const province = city.province;

    if (P0 >= 100000) {
        const r = WOJ_PRIORYTETOWE.includes(province) ? 0.02 : 0.01;
        return P0 * Math.pow(1 + r, years);
    } 
   
    else if (P0 > 10000 && P0 < 100000) {
        return Math.max(0, P0 - (650 * years));
    } 
   
    else { 
        if (SCIANA_WSCHODNIA.includes(province)) {
            const cycles = Math.floor(years / 7);
            return P0 * Math.pow(1 - 0.05, cycles);
        } else {
            let randomChange = 0;
            for (let i = 0; i < years; i++) {
                randomChange += getRandomInt(-30, 30);
            }
            return Math.max(0, P0 + randomChange);
        }
    }
}

function processCityData(data) {
    const processedData = data.map(city => {
        const P_2035 = projectPopulation(city, DELTA_T_2035);
        const P_2050 = projectPopulation(city, DELTA_T);

        const G_2035 = P_2035 / city.area;

        const A_2050 = (G_2035 > 1000) ? city.area * 1.10 : city.area;

        return {
            ...city,
            populacja_2035: Math.round(P_2035),
            populacja_2050: Math.round(P_2050),
            powierzchnia_2050: A_2050,
            gestosc_2035: G_2035,
            gestosc_2050: P_2050 / A_2050
        };
    });

    displayResults(processedData);
}

function formatNumber(num) {
    return Math.round(num).toLocaleString('pl-PL');
}

function displayResults(processedData) {
    const totalPopulation2050 = processedData.reduce((sum, city) => sum + city.populacja_2050, 0);
    document.getElementById('total-population-2050').innerHTML = `
        Łączna populacja miast w 2050 roku: 
        <strong>${formatNumber(totalPopulation2050)}</strong> mieszkańców.
    `;

    const provinceTotals = processedData.reduce((acc, city) => {
        acc[city.province] = (acc[city.province] || 0) + city.populacja_2050;
        return acc;
    }, {});

    const sortedProvinces = Object.entries(provinceTotals)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 5);

    const top5List = document.getElementById('top-5-provinces-list');
    top5List.innerHTML = ''; 

    sortedProvinces.forEach(([provinceName, totalPop], index) => {
        const provinceCities = processedData.filter(city => city.province === provinceName)
            .sort((a, b) => b.populacja_2050 - a.populacja_2050);

        let citiesTable = `
            <table>
                <thead>
                    <tr><th>Miasto</th><th>Pop. 2050</th><th>Pop. Akt.</th><th>Zmiana (+/-)</th></tr>
                </thead>
                <tbody>
        `;
        provinceCities.forEach(city => {
            const change = city.populacja_2050 - city.people;
            const changeStyle = `style="color: ${change > 0 ? 'green' : (change < 0 ? 'red' : 'inherit')}"`;
            citiesTable += `
                <tr>
                    <td>${city.name}</td>
                    <td>${formatNumber(city.populacja_2050)}</td>
                    <td>${formatNumber(city.people)}</td>
                    <td ${changeStyle}>${formatNumber(change)}</td>
                </tr>
            `;
        });
        citiesTable += '</tbody></table>';

        top5List.innerHTML += `
            <details>
                <summary>
                    ${index + 1}. ${provinceName.toUpperCase()} 
                    (${formatNumber(totalPop)} mieszkańców)
                </summary>
                ${citiesTable}
            </details>
        `;
    });

    const smallerSmallCities = processedData.filter(city => 
        city.people <= 10000 && city.populacja_2050 < city.people
    ).sort((a, b) => a.name.localeCompare(b.name));

    const smallerSmallCitiesList = document.getElementById('smaller-small-cities-list');
    if (smallerSmallCities.length === 0) {
        smallerSmallCitiesList.innerHTML = '<li>Brak miast spełniających kryterium w załadowanych danych.</li>';
    } else {
        smallerSmallCitiesList.innerHTML = smallerSmallCities
            .map(city => `<li>${city.name} (Pop. 2050: ${formatNumber(city.populacja_2050)} / Pop. Akt.: ${formatNumber(city.people)})</li>`)
            .join('');
    }

    const largeCities = processedData.filter(city => city.people >= 100000);

    const totalPopAkt = largeCities.reduce((sum, city) => sum + city.people, 0);
    const totalAreaAkt = largeCities.reduce((sum, city) => sum + city.area, 0);
    const avgDensityAkt = totalPopAkt / totalAreaAkt;

    const totalPop2050_f = largeCities.reduce((sum, city) => sum + city.populacja_2050, 0);
    const totalArea2050_f = largeCities.reduce((sum, city) => sum + city.powierzchnia_2050, 0);
    const avgDensity2050 = totalPop2050_f / totalArea2050_f;

    const densityChange = avgDensity2050 - avgDensityAkt;
    const densityChangePercent = (densityChange / avgDensityAkt) * 100;

    const tableBody = document.querySelector('#density-comparison-table tbody');
    tableBody.innerHTML = `
        <tr>
            <td>Aktualna</td>
            <td>${formatNumber(totalPopAkt)}</td>
            <td>${totalAreaAkt.toFixed(2)}</td>
            <td><strong>${avgDensityAkt.toFixed(2)}</strong></td>
        </tr>
        <tr>
            <td>Rok 2050</td>
            <td>${formatNumber(totalPop2050_f)}</td>
            <td>${totalArea2050_f.toFixed(2)}</td>
            <td><strong>${avgDensity2050.toFixed(2)}</strong></td>
        </tr>
    `;

    document.getElementById('wynik-f').innerHTML += `
        <p style="margin-top: 15px;">
            Różnica w średniej gęstości: 
            <strong>${densityChange.toFixed(2)}</strong> os./km² 
            (zmiana o <strong>${densityChangePercent.toFixed(2)}%</strong>).
        </p>
    `;
}

document.addEventListener('DOMContentLoaded', () => {
    fetch('city.json')
        .then(response => {
            if (!response.ok) {
                throw new Error(`Nie udało się załadować pliku city.json. Upewnij się, że plik jest w tym samym katalogu i serwer go udostępnia. Status: ${response.status}`);
            }
            return response.json();
        })
        .then(processCityData)
        .catch(error => {
            console.error('Błąd ładowania lub przetwarzania danych:', error);
            document.getElementById('total-population-2050').innerHTML = `Błąd ładowania danych: ${error.message}`;
            document.getElementById('top-5-provinces-list').innerHTML = '';
            document.getElementById('smaller-small-cities-list').innerHTML = '';
            document.getElementById('density-comparison-table').innerHTML = '';
        });
});