const cardAssets = {
    animals: [
        'animal-1.png', 
        'animal-2.png', 
        'animal-3.png', 
        'animal-4.png', 
        'animal-5.png', 
        'animal-6.png', 
        'animal-7.png', 
        'animal-8.png',
        'animal-9.png',
        'animal-10.png',
        'animal-11.png',
        'animal-12.png',
        'animal-13.png',
        'animal-14.png',
        'animal-15.png',
        'animal-16.png',
        'animal-17.png',
        'animal-18.png', 
    ],

    cars: [
        'car-1.png', 
        'car-2.png', 
        'car-3.png', 
        'car-4.png', 
        'car-5.png', 
        'car-6.png', 
        'car-7.png', 
        'car-8.png',
        'car-9.png',
        'car-10.png',
        'car-11.png',
        'car-12.png',
        'car-13.png',
        'car-14.png',
        'car-15.png',
        'car-16.png',
        'car-17.png',
        'car-18.png', 
    ],

    flags: [
        'flag-1.png', 
        'flag-2.png', 
        'flag-3.png', 
        'flag-4.png', 
        'flag-5.png', 
        'flag-6.png', 
        'flag-7.png', 
        'flag-8.png',
        'flag-9.png',
        'flag-10.png',
        'flag-11.png',
        'flag-12.png',
        'flag-13.png',
        'flag-14.png',
        'flag-15.png',
        'flag-16.png',
        'flag-17.png',
        'flag-18.png', 
    ],
};

let cards = [];
let firstCard = null;
let secondCard = null;
let lockBoard = false;
let matchesFound = 0;
let totalPairs = 0;
let moves = 0;
let timer = null;
let seconds = 0;
let boardSize = 4;

const gameBoard = document.getElementById('game-board');
const movesCounter = document.getElementById('moves-counter');
const timeCounter = document.getElementById('time-counter');

const configScreen = document.getElementById('config-screen');
const gameScreen = document.getElementById('game-screen');
const scoreScreen = document.getElementById('score-screen');

const startGameBtn = document.getElementById('start-game-btn');
const saveScoreBtn = document.getElementById('save-score-btn');

function initializeCards(size, type) {
    const totalCards = size * size;
    totalPairs = totalCards / 2;
    
    const availableAssets = cardAssets[type];
    if (availableAssets.length < totalPairs) {
        alert(`Brak wystarczającej liczby unikalnych obrazków! Potrzeba: ${totalPairs}. Dostępne: ${availableAssets.length}.`);
        return;
    }

    const assets = availableAssets.slice(0, totalPairs);

    cards = [...assets, ...assets];

    for (let i = cards.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [cards[i], cards[j]] = [cards[j], cards[i]];
    }
}

function createCardElement(content, index) {
    const card = document.createElement('div');
    card.classList.add('card');
    card.dataset.cardIndex = index;
    card.dataset.imageContent = content; 

    const cardInner = document.createElement('div');
    cardInner.classList.add('card-inner');

    const cardFace = document.createElement('div');
    cardFace.classList.add('card-face');
    
    const img = document.createElement('img');
    img.src = `images/${content}`;
    img.alt = 'Karta do gry';
    cardFace.appendChild(img);

    const cardBack = document.createElement('div');
    cardBack.classList.add('card-back');
    cardBack.innerHTML = '?';

    cardInner.appendChild(cardFace);
    cardInner.appendChild(cardBack);
    card.appendChild(cardInner);

    card.addEventListener('click', handleCardClick);
    gameBoard.appendChild(card);
}

function startTimer() {
    if (timer) clearInterval(timer);
    seconds = 0;
    const updateTime = () => {
        seconds++;
        const minutes = String(Math.floor(seconds / 60)).padStart(2, '0');
        const secs = String(seconds % 60).padStart(2, '0');
        timeCounter.textContent = `${minutes}:${secs}`;
    };
    timer = setInterval(updateTime, 1000);
}

function handleCardClick(event) {
    if (lockBoard) return;
    const targetCard = event.currentTarget;
    if (targetCard === firstCard || targetCard.classList.contains('flipped') || targetCard.classList.contains('matched')) return;

    targetCard.classList.add('flipped');

    if (!firstCard) {
        firstCard = targetCard;
        return;
    }

    secondCard = targetCard;
    moves++;
    movesCounter.textContent = moves;

    const firstCardContent = firstCard.dataset.imageContent;
    const secondCardContent = secondCard.dataset.imageContent;

    if (firstCardContent === secondCardContent) {
        matchCards();
    } else {
        unflipCards();
    }
}

function matchCards() {
    firstCard.classList.add('matched');
    secondCard.classList.add('matched');
    resetBoard();
    
    matchesFound++;
    if (matchesFound === totalPairs) {
        endGame();
    }
}

function unflipCards() {
    lockBoard = true;

    setTimeout(() => {
        if (firstCard && secondCard) {
            firstCard.classList.remove('flipped');
            secondCard.classList.remove('flipped');
        }
        resetBoard();
    }, 1000);
}

function resetBoard() {
    [firstCard, secondCard, lockBoard] = [null, null, false];
}

function endGame() {
    clearInterval(timer);
    
    gameScreen.classList.remove('active');
    scoreScreen.classList.add('active');

    document.getElementById('final-moves').textContent = moves;
    document.getElementById('final-time').textContent = timeCounter.textContent;
    
    displayHighscores();
    
    const nickInputContainer = document.getElementById('nickname-input-container');
    if (nickInputContainer.dataset.reset) {
         nickInputContainer.innerHTML = `<label for="nickname">Twój Nick:</label>
            <input type="text" id="nickname" maxlength="10" placeholder="Wprowadź swój nick">
            <button id="save-score-btn">Zapisz Wynik</button>`;
        document.getElementById('save-score-btn').addEventListener('click', handleSaveScore);
    }
}


function getHighscores() {
    const scores = localStorage.getItem('memoryHighscores');
    return scores ? JSON.parse(scores) : [];
}

function saveHighscore(nick, finalMoves, finalTimeSeconds, size) {
    const newScore = {
        nick,
        moves: finalMoves,
        timeSeconds: finalTimeSeconds,
        timeFormatted: document.getElementById('final-time').textContent,
        boardSize: `${size}x${size}`,
        timestamp: Date.now()
    };

    let highscores = getHighscores();
    highscores.push(newScore);
    
    highscores.sort((a, b) => {
        if (a.moves !== b.moves) {
            return a.moves - b.moves;
        }
        return a.timeSeconds - b.timeSeconds;
    });

    const top10 = highscores.slice(0, 10);
    localStorage.setItem('memoryHighscores', JSON.stringify(top10));
    
    displayHighscores(top10);
}

function displayHighscores(scores = getHighscores()) {
    const tableBody = document.querySelector('#highscore-table tbody');
    tableBody.innerHTML = '';
    
    scores.forEach((score, index) => {
        const row = tableBody.insertRow();
        row.insertCell().textContent = index + 1;
        row.insertCell().textContent = score.nick;
        row.insertCell().textContent = score.moves;
        row.insertCell().textContent = score.timeFormatted;
    });
}


function handleSaveScore() {
    const nicknameInput = document.getElementById('nickname');
    const nick = nicknameInput.value.trim() || 'Anonim';
    const finalMoves = moves;
    const finalTimeSeconds = seconds;

    if (nick) {
        saveHighscore(nick, finalMoves, finalTimeSeconds, boardSize);
        document.getElementById('nickname-input-container').innerHTML = 'Wynik zapisany!';
        document.getElementById('nickname-input-container').dataset.reset = 'true';
    }
}

startGameBtn.addEventListener('click', () => {
    const sizeSelect = document.getElementById('board-size');
    const typeSelect = document.getElementById('card-type');

    boardSize = parseInt(sizeSelect.value);
    const cardType = typeSelect.value;
    
    gameBoard.innerHTML = '';
    gameBoard.dataset.size = boardSize;
    
    initializeCards(boardSize, cardType);
    if (cards.length === 0) return;

    cards.forEach((content, index) => {
        createCardElement(content, index);
    });

    moves = 0;
    matchesFound = 0;
    movesCounter.textContent = 0;
    timeCounter.textContent = '00:00';
    resetBoard();
    startTimer();

    configScreen.classList.remove('active');
    gameScreen.classList.add('active');
});

document.addEventListener('click', (e) => {
    if (e.target.id === 'save-score-btn') {
        handleSaveScore();
    }
});

document.addEventListener('DOMContentLoaded', displayHighscores);
