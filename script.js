const groupStageElement = document.getElementById('group-stage');
const players = JSON.parse(localStorage.getItem('players')) || [];
const playerForm = document.getElementById('player-form');
const playerNameInput = document.getElementById('player-name');
const playerListElement = document.getElementById('player-list');
const playerImageInput = document.getElementById('player-image');
const startGameButton = document.getElementById('start-game');
const tablesContainer = document.getElementById('tables-container');
const matchContainer = document.getElementById('match-container');

let selectedPlayers = [];
let currentMatchIndex = { A: 0, B: 0, C: 0, D: 0 };
let groups = { A: [], B: [], C: [], D: [] };
let matchSchedules = { A: [], B: [], C: [], D: [] };
let matchResults = {A: [], B: [], C: [], D: []};
let roundOf12Matches = [];
let quarterFinalMatches = [];
let semiFinalMatches = [];
let currentRound = 1;
let currentPlayoffRound = 'roundOf12';
let currentPlayoffMatchIndex = 0;
let roundOf12Winners = [];
let quarterFinalWinners = [];
let semiFinalWinners = [];
let thirdPlaceMatch = [];
let finalsMatch = [];
let semiFinalLosers = [];

playerForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const playerName = playerNameInput.value;
    const playerImage = playerImageInput.value;
    players.push({ name: playerName, image: playerImage, score: 0, wins: 0, losses: 0, roundsWon: 0, roundsLost: 0 });
    localStorage.setItem('players', JSON.stringify(players));
    playerNameInput.value = '';
    playerImageInput.value = '';
    updatePlayerList();
});

startGameButton.addEventListener('click', () => {
    selectedPlayers = players.filter(player => {
        const checkbox = document.getElementById(`select-${player.name}`);
        return checkbox && checkbox.checked;
    });
    //console.log('Selected players:', selectedPlayers); // 디버깅 코드 추가
    if (selectedPlayers.length === 24) {
        //console.log('Before shuffle:', selectedPlayers); // 디버깅 코드 추가
        shuffleArray(selectedPlayers); // 플레이어들을 무작위로 섞음
        //console.log('After shuffle:', selectedPlayers); // 디버깅 코드 추가
        createGroups(); // 그룹 테이블 생성
        updateGroupStage(); // 그룹 스테이지 업데이트
        simulateGroupStage(); // 그룹 스테이지 시뮬레이션 시작
    } else {
        alert('24명의 선수를 선택해주세요!');
    }
});

function updatePlayerList() {
    playerListElement.innerHTML = '';
    players.forEach(player => {
        const playerItem = document.createElement('div');
        playerItem.innerHTML = `
            <input type="checkbox" id="select-${player.name}">
            <label for="select-${player.name}">
                <img src="${player.image}" alt="${player.name}" width="50" height="50">
                ${player.name}
            </label>
        `;
        playerListElement.appendChild(playerItem);
    });
}

function shuffleArray(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
}

function createGroups() {
    const groupNames = ['A', 'B', 'C', 'D'];
    tablesContainer.innerHTML = ''; // 테이블 컨테이너 초기화
    groups = { A: [], B: [], C: [], D: [] }; // 그룹 초기화
    matchSchedules = { A: [], B: [], C: [], D: [] }; // 경기 일정 초기화
    groupNames.forEach((group, groupIndex) => {
        const table = document.createElement('table');
        table.id = `group-${group}`;
        table.innerHTML = `
            <thead>
                <tr>
                    <th>Rank</th>
                    <th>Name</th>
                    <th>W-L</th>
                    <th>Round W-L</th>
                    <th>Score</th>
                </tr>
            </thead>
            <tbody></tbody>
        `;
        tablesContainer.appendChild(table);

        // 그룹에 플레이어 배정
        groups[group] = selectedPlayers.slice(groupIndex * 6, groupIndex * 6 + 6);
        // 경기 일정 생성
        matchSchedules[group] = generateMatchSchedule(groups[group]);
    });
}

function generateMatchSchedule(groupPlayers) {
    const matches = [];
    const playerCount = groupPlayers.length;

    // 라운드별 순서쌍
    const rounds = [
        [[0, 1], [2, 3], [4, 5]], // Round 1
        [[0, 2], [1, 4], [3, 5]], // Round 2
        [[0, 3], [2, 4], [1, 5]], // Round 3
        [[0, 4], [2, 5], [1, 3]], // Round 4
        [[0, 5], [1, 2], [3, 4]]  // Round 5
    ];

    // 라운드별로 순서쌍을 추가
    rounds.forEach((round, roundIndex) => {
        round.forEach(match => {
            matches.push({ match, round: roundIndex + 1 });
        });
    });

    return matches;
}






function updateGroupStage() {
    groupStageElement.innerHTML = ''; // 한 번만 초기화
    selectedPlayers.forEach(player => {
        const playerElement = document.createElement('div');
        playerElement.className = 'player';
        playerElement.innerHTML = `
            <img src="${player.image}" alt="${player.name}" width="50" height="50">
            <div>${player.name}</div>
        `;
        groupStageElement.appendChild(playerElement);
    });
    updatePlayerTables();
}






function updatePlayerTables() {
    const groupNames = ['A', 'B', 'C', 'D'];
    groupNames.forEach(group => {
        const tableBody = document.querySelector(`#group-${group} tbody`);
        tableBody.innerHTML = '';
        const groupPlayers = groups[group];
        const sortedGroupPlayers = [...groupPlayers].sort((a, b) => {
            if (b.score !== a.score) {
                return b.score - a.score; // 첫 번째 기준: 점수
            } else if ((b.wins - b.losses) !== (a.wins - a.losses)) {
                return (b.wins - b.losses) - (a.wins - a.losses); // 두 번째 기준: 승-패
            } else if ((b.roundsWon - b.roundsLost) !== (a.roundsWon - a.roundsLost)) {
                return (b.roundsWon - b.roundsLost) - (a.roundsWon - a.roundsLost); // 세 번째 기준: 라운드 승-패
            } else {
                // 네 번째 기준: 두 플레이어가 만났을 때 이긴 사람
                const matchResult = getHeadToHeadResult(a, b, group);
                return matchResult;
            }
        });
        sortedGroupPlayers.forEach((player, index) => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td class="rank ${player.qualified ? 'qualified' : ''} ${player.eliminated ? 'eliminated' : ''}">${index + 1}</td>
                <td>${player.name}</td>
                <td>${player.wins}-${player.losses}</td>
                <td>${player.roundsWon}-${player.roundsLost}</td>
                <td>${player.score}</td>
            `;
            tableBody.appendChild(row);
        });
    });
}








function getHeadToHeadResult(playerA, playerB, group) {
    const results = matchResults[group];
    for (const result of results) {
        if ((result.player1 === playerA.name && result.player2 === playerB.name) ||
            (result.player1 === playerB.name && result.player2 === playerA.name)) {
            return result.winner === playerA.name ? -1 : 1;
        }
    }
    return 0; // 두 플레이어가 만난 적이 없는 경우
}






function applyQualificationStatus() {
    const groupNames = ['A', 'B', 'C', 'D'];
    groupNames.forEach(group => {
        const groupPlayers = groups[group];
        const sortedGroupPlayers = [...groupPlayers].sort((a, b) => b.score - a.score); // 점수에 따라 정렬된 배열 복사
        const tableBody = document.querySelector(`#group-${group} tbody`);
        const rows = Array.from(tableBody.rows);

        sortedGroupPlayers.forEach((player, index) => {
            const playerRow = rows[index];
            if (index < 3) { // 1~3등
                player.qualified = true;
                player.eliminated = false;
                Array.from(playerRow.cells).forEach(cell => {
                    cell.classList.add('qualified');
                    cell.classList.remove('eliminated');
                });
            } else { // 4~6등
                player.qualified = false;
                player.eliminated = true;
                Array.from(playerRow.cells).forEach(cell => {
                    cell.classList.add('eliminated');
                    cell.classList.remove('qualified');
                });
            }
        });
    });
    updatePlayerTables();
}







function determineResults() {
    console.log('Determining results...');
    updatePlayerTables();
    matchContainer.style.display = 'none';
    roundOf12Matches = []; // 12강 매치 정보를 저장하는 배열
    roundOf12Winners = []; // 12강 승자 정보를 저장하는 배열 초기화
    quarterFinalMatches = Array.from({ length: 8 }, () => ({ name: 'Unknown', image: '', score: 0, wins: 0, losses: 0 }));
semiFinalMatches = Array.from({ length: 4 }, () => ({ name: 'Unknown', image: '', score: 0, wins: 0, losses: 0 }));
thirdPlaceMatch = Array.from({ length: 2 }, () => ({ name: 'Unknown', image: '', score: 0, wins: 0, losses: 0 }));
finalsMatch = Array.from({ length: 2 }, () => ({ name: 'Unknown', image: '', score: 0, wins: 0, losses: 0 }));

    const groupNames = ['A', 'B', 'C', 'D'];
    groupNames.forEach((group, index) => {
        const groupPlayers = groups[group];
        const sortedGroupPlayers = [...groupPlayers].sort((a, b) => b.score - a.score);

        // 1등은 8강에 바로 진출
        quarterFinalMatches[index] = sortedGroupPlayers[0];

        // 2등과 3등은 12강에 진출
        roundOf12Matches.push(sortedGroupPlayers[1]);
        roundOf12Matches.push(sortedGroupPlayers[2]);
    });

    console.log('Quarter Final Matches:', quarterFinalMatches); // 디버깅 코드 추가

    // 12강 매칭 설정 (2등과 다른 조의 3등이 만나도록)
    const possibleMatches = [
        [
            [roundOf12Matches[0], roundOf12Matches[7]], // A조 2등 vs D조 3등
            [roundOf12Matches[1], roundOf12Matches[6]], // A조 3등 vs D조 2등
            [roundOf12Matches[2], roundOf12Matches[5]], // B조 2등 vs C조 3등
            [roundOf12Matches[3], roundOf12Matches[4]]  // B조 3등 vs C조 2등
        ],
        [
            [roundOf12Matches[0], roundOf12Matches[5]], // A조 2등 vs C조 3등
            [roundOf12Matches[1], roundOf12Matches[4]], // A조 3등 vs C조 2등
            [roundOf12Matches[2], roundOf12Matches[7]], // B조 2등 vs D조 3등
            [roundOf12Matches[3], roundOf12Matches[6]]  // B조 3등 vs D조 2등
        ],
        [
            [roundOf12Matches[0], roundOf12Matches[3]], // A조 2등 vs B조 3등
            [roundOf12Matches[1], roundOf12Matches[2]], // A조 3등 vs B조 2등
            [roundOf12Matches[4], roundOf12Matches[7]], // C조 2등 vs D조 3등
            [roundOf12Matches[5], roundOf12Matches[6]]  // C조 3등 vs D조 2등
        ]
    ];

    // 랜덤으로 하나의 매칭 선택
    const randomIndex = Math.floor(Math.random() * possibleMatches.length);
    roundOf12Matches = possibleMatches[randomIndex];

    // 플레이오프 컨테이너 표시
    const playoffsContainer = document.getElementById('playoffs-container');
    playoffsContainer.style.display = 'block';

    // 플레이오프 매치 업데이트
    updatePlayoffs();

    // 첫 번째 매치 표시
    showNextPlayoffMatch();
}









function updatePlayoffs() {
    const playoffsResultsContainer = document.getElementById('playoffs-results-container');
    playoffsResultsContainer.style.display = 'block'; // display 속성을 block으로 설정
    playoffsResultsContainer.innerHTML = '';

    // 12강 매치 생성
    const roundOf12Element = document.createElement('div');
    roundOf12Element.className = 'brkts-round-body';
    roundOf12Matches.forEach((match, index) => {
        console.log(`Round of 12 Match ${index}:`, match); // 디버깅 코드 추가
        const matchElement = document.createElement('div');
        matchElement.className = 'brkts-match';
        matchElement.innerHTML = `
            <div class="brkts-match-header">Round of 12 - Match ${index + 1}</div>
            <div class="brkts-match-body">
                <div class="brkts-player">
                    <span class="brkts-player-name">${match[0].name || 'Unknown'}</span>
                </div>
                <div class="brkts-player">
                    <span class="brkts-player-name">${match[1].name || 'Unknown'}</span>
                </div>
            </div>
        `;
        roundOf12Element.appendChild(matchElement);
    });
    playoffsResultsContainer.appendChild(roundOf12Element);

    // 8강 매치 생성
    const quarterFinalsElement = document.createElement('div');
    quarterFinalsElement.className = 'brkts-round-body';
    for (let i = 0; i < 4; i++) {
        const match = [quarterFinalMatches[i], quarterFinalMatches[i + 4]];
        console.log(`Quarter Final Match ${i}:`, match); // 디버깅 코드 추가
        if (!match[0].name || !match[1].name) {
            console.error(`Quarter Final Match ${i} is not properly defined:`, match);
            continue;
        }
        const matchElement = document.createElement('div');
        matchElement.className = 'brkts-match';
        matchElement.innerHTML = `
            <div class="brkts-match-header">Quarter Finals - Match ${i + 1}</div>
            <div class="brkts-match-body">
                <div class="brkts-player">
                    <span class="brkts-player-name">${match[0].name || 'Unknown'}</span>
                </div>
                <div class="brkts-player">
                    <span class="brkts-player-name">${match[1].name || 'Unknown'}</span>
                </div>
            </div>
        `;
        quarterFinalsElement.appendChild(matchElement);
    }
    playoffsResultsContainer.appendChild(quarterFinalsElement);

    // 4강 매치 생성
    const semiFinalsElement = document.createElement('div');
    semiFinalsElement.className = 'brkts-round-body';
    for (let i = 0; i < 2; i++) {
        const match = [semiFinalMatches[i * 2], semiFinalMatches[i * 2 + 1]];
        console.log(`Semi Final Match ${i}:`, match); // 디버깅 코드 추가
        if (!match[0].name || !match[1].name) {
            console.error(`Semi Final Match ${i} is not properly defined:`, match);
            continue;
        }
        const matchElement = document.createElement('div');
        matchElement.className = 'brkts-match';
        matchElement.innerHTML = `
            <div class="brkts-match-header">Semi Finals - Match ${i + 1}</div>
            <div class="brkts-match-body">
                <div class="brkts-player">
                    <span class="brkts-player-name">${match[0].name || 'Unknown'}</span>
                </div>
                <div class="brkts-player">
                    <span class="brkts-player-name">${match[1].name || 'Unknown'}</span>
                </div>
            </div>
        `;
        semiFinalsElement.appendChild(matchElement);
    }
    playoffsResultsContainer.appendChild(semiFinalsElement);

    // 3, 4위전 매치 생성
    const thirdPlaceElement = document.createElement('div');
    thirdPlaceElement.className = 'brkts-round-body';
    console.log(`Third Place Match:`, thirdPlaceMatch); // 디버깅 코드 추가
    if (!thirdPlaceMatch[0].name || !thirdPlaceMatch[1].name) {
        console.error(`Third Place Match is not properly defined:`, thirdPlaceMatch);
    } else {
        const matchElement = document.createElement('div');
        matchElement.className = 'brkts-match';
        matchElement.innerHTML = `
            <div class="brkts-match-header">3rd Place Match</div>
            <div class="brkts-match-body">
                <div class="brkts-player">
                    <span class="brkts-player-name">${thirdPlaceMatch[0].name || 'Unknown'}</span>
                </div>
                <div class="brkts-player">
                    <span class="brkts-player-name">${thirdPlaceMatch[1].name || 'Unknown'}</span>
                </div>
            </div>
        `;
        thirdPlaceElement.appendChild(matchElement);
    }
    playoffsResultsContainer.appendChild(thirdPlaceElement);

    // 결승 매치 생성
    const finalsElement = document.createElement('div');
    finalsElement.className = 'brkts-round-body';
    console.log(`Final Match:`, finalsMatch); // 디버깅 코드 추가
    if (!finalsMatch[0].name || !finalsMatch[1].name) {
        console.error(`Final Match is not properly defined:`, finalsMatch);
    } else {
        const matchElement = document.createElement('div');
        matchElement.className = 'brkts-match';
        matchElement.innerHTML = `
            <div class="brkts-match-header">Finals</div>
            <div class="brkts-match-body">
                <div class="brkts-player">
                    <span class="brkts-player-name">${finalsMatch[0].name || 'Unknown'}</span>
                </div>
                <div class="brkts-player">
                    <span class="brkts-player-name">${finalsMatch[1].name || 'Unknown'}</span>
                </div>
            </div>
        `;
        finalsElement.appendChild(matchElement);
    }
    playoffsResultsContainer.appendChild(finalsElement);
}






function showNextMatch() {
    // matchSchedules와 currentMatchIndex의 초기 상태 확인
    //console.log('matchSchedules:', matchSchedules);
    //console.log('currentMatchIndex:', currentMatchIndex);

    const groupNames = ['A', 'B', 'C', 'D'];
    let allMatchesCompleted = true;

    for (const group of groupNames) {
        const groupPlayers = groups[group];
        const matches = matchSchedules[group];
        
        if (currentMatchIndex[group] < matches.length) {
            allMatchesCompleted = false;

            const matchObject = matches[currentMatchIndex[group]];
            //console.log(`Current match for group ${group}:`, matchObject); // match의 구조 확인

            // matchObject가 정의되지 않았거나 matchObject.match가 배열이 아닌 경우를 처리
            if (!matchObject || !Array.isArray(matchObject.match)) {
                console.error(`Match is not iterable or not defined: match=${matchObject}`);
                continue;
            }

            const round = matchObject.round;
            const match = matchObject.match; // match 객체에서 배열을 추출

            const player1Index = match[0];
            const player2Index = match[1];

            const player1 = groupPlayers[player1Index];
            const player2 = groupPlayers[player2Index];

            // 플레이어가 정의되어 있는지 확인
            if (!player1 || !player2) {
                console.error(`Undefined player: player1=${player1}, player2=${player2}`);
                continue;
            }

            matchContainer.innerHTML = `
                <div class="player-card">
                    <div class="player-side" style="background-image: url('${player1.image}');">
                        <div>${player1.name}</div>
                        <button onclick="recordMatchResult('${group}', ${player1Index}, ${player2Index}, 2, 0)">❤️❤️</button>
                        <button onclick="recordMatchResult('${group}', ${player1Index}, ${player2Index}, 2, 1)">❤️</button>
                    </div>
                    <div class="player-side" style="background-image: url('${player2.image}');">
                        <div>${player2.name}</div>
                        <button onclick="recordMatchResult('${group}', ${player2Index}, ${player1Index}, 2, 0)">❤️❤️</button>
                        <button onclick="recordMatchResult('${group}', ${player2Index}, ${player1Index}, 2, 1)">❤️</button>
                    </div>
                </div>
            `;
            currentRound = round;
            currentMatchIndex[group]++;
            break;
        }
    }

    // 모든 그룹의 매치가 완료되었는지 확인
    allMatchesCompleted = groupNames.every(group => currentMatchIndex[group] >= matchSchedules[group].length);
    
    if (allMatchesCompleted) {
        console.log('All matches completed. Determining results...');
        determineResults();
        showNextPlayoffMatch();
    }
}







function recordMatchResult(group, winnerIndex, loserIndex, winnerRounds, loserRounds) {
    const groupPlayers = groups[group];
    const winner = groupPlayers[winnerIndex]; // 그룹 내의 승자
    const loser = groupPlayers[loserIndex]; // 그룹 내의 패자

    // 승자의 점수와 통계 업데이트
    winner.score += (2 - (loserRounds === 0 ? 0 : 1)); 
    winner.wins += 1; // 승리 횟수 업데이트
    winner.roundsWon += winnerRounds;
    winner.roundsLost += loserRounds;

    // 패자의 통계 업데이트
    loser.score -= (2 - (loserRounds === 0 ? 0 : 1 ));
    loser.losses += 1;
    loser.roundsWon += loserRounds;
    loser.roundsLost += winnerRounds;
    
    matchResults[group].push({ player1: winner.name, player2: loser.name, winner: winner.name });


    // 경기 하나가 끝날 때마다 checkDefiniteResults 함수 실행
    checkDefiniteResults(group);

    // 모든 경기가 끝났는지 확인
    const groupNames = ['A', 'B', 'C', 'D'];
    const allMatchesCompleted = groupNames.every(group => currentMatchIndex[group] >= matchSchedules[group].length);

    // 모든 경기가 끝났다면 다음 라운드로 넘어감
    if (allMatchesCompleted) {
        //console.log('All matches completed. Determining results...');
        determineResults();
    } else {
        showNextMatch();
    }
}



function checkDefiniteResults(group) {
    const maxRemainingPoints = 4 * (5 - currentRound); // 남은 라운드에서 얻을 수 있는 최대 점수

    const groupPlayers = groups[group];
    const sortedGroupPlayers = [...groupPlayers].sort((a, b) => b.score - a.score); // 점수에 따라 정렬된 배열 복사
    const tableBody = document.querySelector(`#group-${group} tbody`);
    const rows = Array.from(tableBody.rows);

    sortedGroupPlayers.forEach((player, index) => {
        const playerRow = rows[index];
        const lowestScoreInTop3 = sortedGroupPlayers[2].score;
        const highestScoreInBottom3 = sortedGroupPlayers[3].score;

        if (index <= 2) { // 플레이어가 3등 이내일 때
            if (Math.abs(player.score - highestScoreInBottom3) >= maxRemainingPoints) {
                player.qualified = true;
                player.eliminated = false;
                Array.from(playerRow.cells).forEach(cell => {
                    cell.classList.add('qualified');
                    cell.classList.remove('eliminated');
                });
            } else {
                player.qualified = false;
                player.eliminated = false;
                Array.from(playerRow.cells).forEach(cell => {
                    cell.classList.remove('qualified', 'eliminated');
                });
            }
        } else { // 플레이어가 4등 이하일 때
            if (Math.abs(lowestScoreInTop3 - player.score) >= maxRemainingPoints) {
                player.qualified = false;
                player.eliminated = true;
                Array.from(playerRow.cells).forEach(cell => {
                    cell.classList.add('eliminated');
                    cell.classList.remove('qualified');
                });
            } else {
                player.qualified = false;
                player.eliminated = false;
                Array.from(playerRow.cells).forEach(cell => {
                    cell.classList.remove('qualified', 'eliminated');
                });
            }
        }
    });

    // 모든 경기가 끝났는지 확인
    if (currentMatchIndex[group] < matchSchedules[group].length) {
        allGroupsCompleted = false;
    }

    updatePlayerTables();
}

function selectWinner(matchIndex, playerIndex, round) {
    let winner, loser;
    if(round === 'roundOf12Matches') {
        winner = roundOf12Matches[matchIndex][playerIndex].player;
        quarterFinalMatches.push([winner]);
        if (quarterFinalMatches.length === 4) {
            setupNextRound('quarterFinalMAtches');
        }
    }
    
    else if(round === 'quarterFinalMatches') {
        winner = quarterFinalMatches[matchIndex][playerIndex];
        semiFinalMatches.push([winner]);
        if (semiFinalMatches.length === 2) {
            setupNextRound('semiFinalMatches');
        }
    }

    else if(round === 'semiFinalMatches') {
        winner = semiFinalMatches[matchIndex];
        loser = semiFinalMatches[1- matchIndex];
        finalsMatch.push(winner);
        thirdPlaceMatch.push(loser);
        if(finalsMatch.length === 2) {
            setupNextRound('finalsMatch');
        }
    }

    else if(round === 'thirdPlaceMatch') {
        winner = thirdPlaceMatch[matchIndex];
        thirdPlaceMatch.push(winner);
        if (thirdPlaceMatch.length === 2) {
            setupNextRound('finalsMatch');
        }
    }

    else if(round === 'finalsMatch') {
        winner = finalsMatch[matchIndex];
        displayFinalResults(winner);
    }

}

function setupNextRound(round) {
    const container = document.getElementById(round.replace('Matches', ''));
    container.innerHTML = '';
    const matches = eval(round);
    matches.forEach((match, index) => {
        const matchElement = document.createElement('div');
        matchElement.className = 'match';
        matchElement.innerHTML = `
        <div class="player" onclick="selectWinner(${index}, 0, '${round}')">
            <div class="player-side" style="background-image: url('${match[0].image}');">
                <div>${match[0].name}</div>
            </div>
        </div>
        <div>vs</div>
        <div class="player" onclick="selectWinner(${index}, 1, '${round}')">
            <div class="player-side" style="background-image: url('${match[1] ? match[1].image : ''}');">
                <div>${match[1] ? match[1].name : ''}</div>
            </div>
        </div>
    `;
    container.appendChild(matchElement);
    })
}



function getPlayerByName(name) {
    for (const group of Object.values(groups)) {
        for (const player of group) {
            if (player.name === name) {
                return player;
            }
        }
    }
    return null;
}




function recordPlayoffMatchResult(encodedWinnerName, encodedLoserName) {
    const winnerName = decodeURIComponent(encodedWinnerName);
    const loserName = decodeURIComponent(encodedLoserName);
    const winner = players.filter(player => player.name === winnerName)[0];
    const loser = players.filter(player => player.name === loserName)[0];

    if (!winner || !loser) {
        console.error('플레이어를 찾을 수 없습니다:', winnerName, loserName);
        return;
    }

    if (currentPlayoffRound === 'roundOf12') {
        roundOf12Winners.push(winner);
    } else if (currentPlayoffRound === 'quarterFinals') {
        quarterFinalWinners.push(winner);
    } else if (currentPlayoffRound === 'semiFinals') {
        semiFinalWinners.push(winner);
        semiFinalLosers.push(loser); // 패자는 3, 4위전에 진출
    } else if (currentPlayoffRound === 'thirdPlace') {
        thirdPlaceMatch.push(winner);
    } else if (currentPlayoffRound === 'finals') {
        finalsMatch.push(winner);
    }

    // 현재 라운드의 경기를 업데이트
    currentPlayoffMatchIndex++;

    // 결과 업데이트
    updatePlayoffResults(winner, loser);

    // 다음 매치를 표시
    if (currentPlayoffRound === 'roundOf12' && currentPlayoffMatchIndex >= roundOf12Matches.length) {
        // 12강이 끝난 후 8강 매칭 설정
        roundOf12Winners.forEach((winner, index) => {
            for (let i = 4; i < 8; i++) {
                if (quarterFinalMatches[i].name === 'Unknown') {
                    quarterFinalMatches[i] = winner;
                    break;
                }
            }
        });
        currentPlayoffRound = 'quarterFinals';
        currentPlayoffMatchIndex = 0;
    } else if (currentPlayoffRound === 'quarterFinals' && currentPlayoffMatchIndex >= quarterFinalMatches.length / 2) {
        // 8강이 끝난 후 4강 매칭 설정
        semiFinalMatches = Array.from({ length: 4 }, () => ({ name: 'Unknown', image: '', score: 0, wins: 0, losses: 0 }));
        quarterFinalWinners.forEach((winner, index) => {
            for (let i = 0; i < 4; i++) {
                if (semiFinalMatches[i].name === 'Unknown') {
                    semiFinalMatches[i] = winner;
                    break;
                }
            }
        });
        currentPlayoffRound = 'semiFinals';
        currentPlayoffMatchIndex = 0;
    } else if (currentPlayoffRound === 'semiFinals' && currentPlayoffMatchIndex >= semiFinalMatches.length / 2) {
        // 4강이 끝난 후 3, 4위전 및 결승 매칭 설정
        thirdPlaceMatch = semiFinalLosers; // 4강 패자는 3, 4위전에 진출
        finalsMatch = Array.from({ length: 2 }, () => ({ name: 'Unknown', image: '', score: 0, wins: 0, losses: 0 }));
        semiFinalWinners.forEach((winner, index) => {
            finalsMatch[index] = winner;
        });
        currentPlayoffRound = 'thirdPlace';
        currentPlayoffMatchIndex = 0;
    } else if (currentPlayoffRound === 'thirdPlace' && currentPlayoffMatchIndex >= thirdPlaceMatch.length) {
        currentPlayoffRound = 'finals';
        currentPlayoffMatchIndex = 0;
    } else if (currentPlayoffRound === 'finals' && currentPlayoffMatchIndex >= finalsMatch.length) {
        alert('🎉토너먼트 종료🎉');
        return;
    }

    updatePlayoffs(); // updatePlayoffs 함수 호출
    showNextPlayoffMatch();
}



function updatePlayoffResults(winner, loser) {
    // 승자의 통계 업데이트
    winner.wins += 1;
    winner.score += 2; // 승리 시 2점 추가

    // 패자의 통계 업데이트
    loser.losses += 1;

    // 플레이오프 결과를 콘솔에 출력 (디버깅용)
    console.log(`Winner: ${winner.name}, Loser: ${loser.name}`);
}







function showNextPlayoffMatch() {
    const playoffsMatchContainer = document.getElementById('playoffs-match-container');
    playoffsMatchContainer.innerHTML = '';

    let matches;
    if (currentPlayoffRound === 'roundOf12') {
        matches = roundOf12Matches;
    } else if (currentPlayoffRound === 'quarterFinals') {
        matches = quarterFinalMatches.map((player, index) => [player, quarterFinalMatches[index + 4]]).slice(0, 4);
    } else if (currentPlayoffRound === 'semiFinals') {
        matches = semiFinalMatches.map((player, index) => [player, semiFinalMatches[index + 2]]).slice(0, 2);
    } else if (currentPlayoffRound === 'thirdPlace') {
        matches = [thirdPlaceMatch];
    } else if (currentPlayoffRound === 'finals') {
        matches = [finalsMatch];
    }

    if (currentPlayoffMatchIndex < matches.length) {
        const match = matches[currentPlayoffMatchIndex];
        if (!match || !match[0] || !match[1]) {
            console.error(`Match ${currentPlayoffMatchIndex} is not properly defined:`, match);
            return;
        }

        const player1 = match[0];
        const player2 = match[1];

        if (!player1 || !player2) {
            console.error(`Players in match ${currentPlayoffMatchIndex} are not properly defined:`, match);
            return;
        }

        const player1Image = player1.image || 'default-image.png'; // 기본 이미지 설정
        const player2Image = player2.image || 'default-image.png'; // 기본 이미지 설정

        const matchElement = document.createElement('div');
        matchElement.className = 'brkts-match';
        matchElement.innerHTML = `
            <div class="brkts-match-header">${currentPlayoffRound} - Match ${currentPlayoffMatchIndex + 1}</div>
            <div class="brkts-match-body">
                <div class="brkts-player" style="flex: 1; text-align: center; position: relative;">
                    <img src="${player1Image}" alt="${player1.name}" style="width: 100%; height: 100%; object-fit: cover; position: absolute; top: 0; left: 0;">
                    <span class="brkts-player-name" style="position: relative; z-index: 2;">${player1.name}</span>
                    <button onclick="recordPlayoffMatchResult('${encodeURIComponent(player1.name)}', '${encodeURIComponent(player2.name)}')" style="position: relative; z-index: 2;">Win</button>
                </div>
                <div class="brkts-player" style="flex: 1; text-align: center; position: relative;">
                    <img src="${player2Image}" alt="${player2.name}" style="width: 100%; height: 100%; object-fit: cover; position: absolute; top: 0; left: 0;">
                    <span class="brkts-player-name" style="position: relative; z-index: 2;">${player2.name}</span>
                    <button onclick="recordPlayoffMatchResult('${encodeURIComponent(player2.name)}', '${encodeURIComponent(player1.name)}')" style="position: relative; z-index: 2;">Win</button>
                </div>
            </div>
        `;
playoffsMatchContainer.appendChild(matchElement);
    } else {
        if (currentPlayoffRound === 'roundOf12') {
            currentPlayoffRound = 'quarterFinals';
            quarterFinalMatches = createNextRoundMatches(roundOf12Winners.concat(quarterFinalMatches));
        } else if (currentPlayoffRound === 'quarterFinals') {
            currentPlayoffRound = 'semiFinals';
            semiFinalMatches = createNextRoundMatches(quarterFinalWinners);
        } else if (currentPlayoffRound === 'semiFinals') {
            currentPlayoffRound = 'thirdPlace';
            thirdPlaceMatch = [semiFinalWinners[2], semiFinalWinners[3]];
            currentPlayoffMatchIndex = 0;
            showNextPlayoffMatch();
            return;
        } else if (currentPlayoffRound === 'thirdPlace') {
            currentPlayoffRound = 'finals';
            finalsMatch = [semiFinalWinners[0], semiFinalWinners[1]];
        } else if (currentPlayoffRound === 'finals') {
            alert('🎉토너먼트 종료🎉');
            return;
        }
        currentPlayoffMatchIndex = 0;
        updatePlayoffs(); // updatePlayoffs 함수 호출
        showNextPlayoffMatch();
    }
}








function createNextRoundMatches(winners) {
    const matches = [];
    for (let i=0; i<winners.length; i+=2) {
        matches.push([winners[i], winners[i+1]]);
    }
    return matches;
}








function simulateGroupStage() {
    currentMatchIndex = {A: 0, B: 0, C: 0, D: 0}; // 초기 경기 인덱스를 0으로 설정
    showNextMatch(); // 첫 번째 경기를 화면에 표시
}

function initializeMatchSchedules() {
    const groupNames = ['A', 'B', 'C', 'D'];
    matchSchedules = {};

    for (const group of groupNames) {
        matchSchedules[group] = [];

        // 예시로 각 그룹에 15개의 매치를 추가
        for (let i = 0; i < 15; i++) {
            if (groups[group].length === 0) {
                
                continue;
            }

            const player1Index = Math.floor(Math.random() * groups[group].length);
            let player2Index;

            // groups[group].length가 1인 경우를 처리
            if (groups[group].length === 1) {
                player2Index = player1Index;
            } else {
                do {
                    player2Index = Math.floor(Math.random() * groups[group].length);
                } while (player2Index === player1Index);
            }

            matchSchedules[group].push([player1Index, player2Index]);
        }
    }
    console.log('Initialized matchSchedules:', matchSchedules);
}


function createMatchElement(player1, player2) {
    const player1Image = player1.image || 'default-image.png';
    const player2Image = player2.image || 'default-image.png';

    const matchElement = document.createElement('div');
    matchElement.className = 'match';
    matchElement.innerHTML = `
        <div class="player">
            <img src="${player1Image}" alt="${player1.name}">
            <span>${player1.name}</span>
        </div>
        <div class="player">
            <img src="${player2Image}" alt="${player2.name}">
            <span>${player2.name}</span>
        </div>
    `;
    return matchElement;
}



function updatePlayoffBracket() {
    const rounds = [
        { id: 'roundOf12', matches: roundOf12Matches },
        { id: 'quarterFinals', matches: quarterFinalMatches },
        { id: 'semiFinals', matches: semiFinalMatches },
        { id: 'thirdPlace', matches: thirdPlaceMatch },
        { id: 'finals', matches: finalsMatch }
    ];

    rounds.forEach(round => {
        const roundElement = document.getElementById(round.id);
        const matchesContainer = roundElement.querySelector('.matches');
        matchesContainer.innerHTML = ''; // 기존 매치 요소들을 제거

        round.matches.forEach(match => {
            const matchElement = createMatchElement(match.player1, match.player2);
            matchesContainer.appendChild(matchElement);
        });
    });
}

// 초기화 함수 호출
initializeMatchSchedules();


// 초기 플레이어 목록 업데이트
updatePlayerList();